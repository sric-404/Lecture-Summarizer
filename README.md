# Lecture Summarizer

Paste lecture text or upload a recorded lecture (audio file) and get back clean, structured notes.

## How it works

```
React frontend (dark academic UI)
        |
Express backend (Node.js)
   |-- /api/transcribe   -> AssemblyAI   (audio file -> text)
   |-- /api/extract-pdf  -> unpdf        (PDF file -> text, runs locally, no API needed)
   |-- /api/summarize    -> Groq API   (text -> structured notes)
        |
   Deployed as ONE app (frontend build is served by the backend)
```

- Paste text → skips straight to summarization.
- Upload audio → transcribed first, then the transcript is summarized.
- Upload PDF → text is extracted directly from the PDF (no external API call needed for this step), then summarized.

## Folder structure

```
lecture-summarizer/
  server/      <- Express backend + API routes
  client/      <- React frontend (built with Vite)
```

## 1. Get your API keys

Both of these are completely free — no credit card needed for either.

**Groq API key** (for summarization)
1. Go to https://console.groq.com
2. Sign in with your Google account
3. Click **Create API key** — instant, no billing setup needed

**AssemblyAI API key** (for audio transcription)
1. Go to https://www.assemblyai.com
2. Sign up (free tier, no card needed)
3. Copy your API key from the dashboard home page

## 2. Run it locally (to test before deploying)

```bash
# Backend
cd server
npm install
cp .env.example .env
# now open .env and paste in your real GROQ_API_KEY and ASSEMBLYAI_API_KEY

# Frontend (in a new terminal)
cd client
npm install
npm run build

# Back in the server terminal:
cd ../server
npm start
```

Open **http://localhost:3001** — you should see the app.

(If you want to edit the frontend with live-reload during development, run `npm run dev` inside `client/` instead — it proxies API calls to the server automatically. Just remember to run `npm run build` again before deploying.)

## 3. Deploy it online (Render — free tier)

1. Push this whole `lecture-summarizer` folder to a new GitHub repository
2. Go to https://render.com, sign up, and connect your GitHub account
3. Click **New** → **Web Service**, pick your repo
4. Configure:
   - **Build Command:**
     ```
     cd client && npm install && npm run build && cd ../server && npm install
     ```
   - **Start Command:**
     ```
     node server/index.js
     ```
   - **Root Directory:** leave blank (the build command already handles both folders)
5. Under **Environment**, add these variables:
   - `GROQ_API_KEY` → your real key
   - `ASSEMBLYAI_API_KEY` → your real key
6. Click **Create Web Service**. First deploy takes a few minutes.
7. Render gives you a live URL like `https://your-app.onrender.com` — that's what you submit / demo.

**Note:** Render's free tier "spins down" after inactivity, so the first request after a while can take 30-60 seconds to wake up. Just mention this if you're doing a live demo — give it a few seconds before showing it to your professor.
