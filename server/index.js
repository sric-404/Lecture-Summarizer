// index.js — Backend server for Lecture Summarizer
//
// Three main jobs:
// 1. /api/transcribe   -> takes an uploaded audio file, sends it to AssemblyAI, returns the transcript
// 2. /api/extract-pdf  -> takes an uploaded PDF, extracts its raw text
// 3. /api/summarize    -> takes text (pasted, transcribed, or extracted from PDF),
//                         sends it to Groq (Llama 3.3 70B), returns a structured summary

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const axios = require('axios');
const path = require('path');
const { extractText, getDocumentProxy } = require('unpdf');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Multer stores the uploaded audio in memory before we forward it to AssemblyAI
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * 1024 * 1024 } }); // 200MB max

const ASSEMBLYAI_API_KEY = process.env.ASSEMBLYAI_API_KEY;

// ---------- /api/transcribe ----------
app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file uploaded.' });
    }
    if (!ASSEMBLYAI_API_KEY) {
      return res.status(500).json({ error: 'Server is missing ASSEMBLYAI_API_KEY configuration.' });
    }

    // 1. Upload the raw audio bytes to AssemblyAI, get back a temporary URL for it
    const uploadResponse = await axios.post(
      'https://api.assemblyai.com/v2/upload',
      req.file.buffer,
      {
        headers: {
          authorization: ASSEMBLYAI_API_KEY,
          'content-type': 'application/octet-stream',
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      }
    );
    const audioUrl = uploadResponse.data.upload_url;

    // 2. Kick off transcription for that uploaded file
    const transcriptResponse = await axios.post(
      'https://api.assemblyai.com/v2/transcript',
      { audio_url: audioUrl },
      { headers: { authorization: ASSEMBLYAI_API_KEY } }
    );
    const transcriptId = transcriptResponse.data.id;

    // 3. Poll until the transcription is done (long lectures can take a couple of minutes)
    let transcriptText = null;
    let attempts = 0;
    const maxAttempts = 120; // up to ~10 minutes of polling (5s each)

    while (attempts < maxAttempts) {
      const pollResponse = await axios.get(
        `https://api.assemblyai.com/v2/transcript/${transcriptId}`,
        { headers: { authorization: ASSEMBLYAI_API_KEY } }
      );

      const status = pollResponse.data.status;

      if (status === 'completed') {
        transcriptText = pollResponse.data.text;
        break;
      } else if (status === 'error') {
        throw new Error(pollResponse.data.error || 'Transcription failed on AssemblyAI side.');
      }

      // still "queued" or "processing" — wait 5 seconds and check again
      await new Promise(resolve => setTimeout(resolve, 5000));
      attempts++;
    }

    if (!transcriptText) {
      return res.status(504).json({ error: 'Transcription took too long. Try a shorter audio file.' });
    }

    res.json({ transcript: transcriptText });
  } catch (err) {
    console.error('Transcription error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Transcription failed.', details: err.message });
  }
});

// ---------- /api/extract-pdf ----------
app.post('/api/extract-pdf', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded.' });
    }

    const pdfDoc = await getDocumentProxy(new Uint8Array(req.file.buffer));
    const { text } = await extractText(pdfDoc, { mergePages: true });
    const extractedText = text.trim();

    if (!extractedText) {
      return res.status(400).json({
        error: 'Could not find any readable text in this PDF. It may be a scanned/image-only PDF.',
      });
    }

    res.json({ text: extractedText });
  } catch (err) {
    console.error('PDF extraction error:', err.message);
    res.status(500).json({ error: 'Failed to read the PDF.', details: err.message });
  }
});

// Groq's free tier is fast and rarely overloaded, but we keep a small retry
// here anyway in case of a rare transient error or rate-limit hiccup.
async function callGroqWithRetry(prompt, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            'content-type': 'application/json',
          },
        }
      );
      return response.data.choices[0].message.content;
    } catch (err) {
      const status = err.response?.status;
      const isOverloaded = status === 503 || status === 429;
      const isLastAttempt = attempt === maxRetries;

      if (isOverloaded && !isLastAttempt) {
        console.log(`Groq overloaded/rate-limited (attempt ${attempt}/${maxRetries}), retrying in ${attempt * 2}s...`);
        await new Promise(resolve => setTimeout(resolve, attempt * 2000));
        continue;
      }
      throw err;
    }
  }
}

// ---------- /api/summarize ----------
// Uses Groq's API (OpenAI-compatible) running Llama 3.3 70B — genuinely free,
// no credit card, and fast since it runs on Groq's custom inference hardware.
app.post('/api/summarize', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'No text provided to summarize.' });
    }

    const prompt = `You are summarizing a college lecture transcript. Produce clear, structured notes with:
- A short overview (2-3 sentences)
- Key points as headed sections (use ## for headings)
- Bullet points under each section (use - for bullets)
- Any important definitions or terms called out clearly

Transcript:
${text}`;

    const summary = await callGroqWithRetry(prompt);
    res.json({ summary });
  } catch (err) {
    const isOverloaded = err.response?.status === 503 || err.response?.status === 429;
    console.error('Summarization error:', err.response?.data || err.message);
    res.status(500).json({
      error: isOverloaded
        ? "Groq's servers are busy right now even after retrying. Please wait a minute and try again."
        : 'Summarization failed.',
      details: err.message,
    });
  }
});

// ---------- Serve the React frontend ----------
const clientBuildPath = path.join(__dirname, '../client/dist');
app.use(express.static(clientBuildPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(clientBuildPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Lecture Summarizer server running on port ${PORT}`);
});
