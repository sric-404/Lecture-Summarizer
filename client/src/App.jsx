import { useState, useRef, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';
import {
  AlignLeft,
  FileAudio,
  FileText,
  Upload,
  Download,
  Copy,
  Check,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import SignIn from './SignIn.jsx';
import Sidebar from './Sidebar.jsx';

// A small, dependency-free renderer for the basic markdown-style formatting
// Gemini tends to use in its replies (## headings, - bullets, **bold**).
function renderSummary(text) {
  const lines = text.split('\n');
  const elements = [];
  let currentList = [];

  const flushList = () => {
    if (currentList.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`}>
          {currentList.map((item, i) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: boldify(item) }} />
          ))}
        </ul>
      );
      currentList = [];
    }
  };

  const boldify = (str) =>
    str.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(<h2 key={idx}>{trimmed.replace(/^##\s*/, '')}</h2>);
    } else if (trimmed.startsWith('### ') || trimmed.startsWith('#### ')) {
      flushList();
      elements.push(<h3 key={idx}>{trimmed.replace(/^#+\s*/, '')}</h3>);
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      currentList.push(trimmed.replace(/^[-*]\s*/, ''));
    } else if (trimmed.length > 0) {
      flushList();
      elements.push(
        <p key={idx} dangerouslySetInnerHTML={{ __html: boldify(trimmed) }} />
      );
    }
  });
  flushList();

  return elements;
}

// Builds an actual downloadable PDF from the summary text.
function downloadSummaryAsPDF(summaryText) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const marginLeft = 56;
  const marginRight = 56;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxWidth = pageWidth - marginLeft - marginRight;
  let y = 64;

  const checkPageBreak = (neededSpace) => {
    if (y + neededSpace > pageHeight - 56) {
      doc.addPage();
      y = 64;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Lecture Summary', marginLeft, y);
  y += 30;

  const lines = summaryText.split('\n');

  lines.forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    if (line.startsWith('## ')) {
      checkPageBreak(30);
      y += 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      const text = line.replace(/^##\s*/, '').replace(/\*\*/g, '');
      doc.splitTextToSize(text, maxWidth).forEach((wLine) => {
        checkPageBreak(20);
        doc.text(wLine, marginLeft, y);
        y += 18;
      });
      y += 4;
    } else if (line.startsWith('### ') || line.startsWith('#### ')) {
      checkPageBreak(24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      const text = line.replace(/^#+\s*/, '').replace(/\*\*/g, '');
      doc.splitTextToSize(text, maxWidth).forEach((wLine) => {
        checkPageBreak(18);
        doc.text(wLine, marginLeft, y);
        y += 16;
      });
      y += 2;
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      const text = line.replace(/^[-*]\s*/, '').replace(/\*\*(.+?)\*\*/g, '$1');
      doc.splitTextToSize(text, maxWidth - 16).forEach((wLine, i) => {
        checkPageBreak(16);
        doc.text(i === 0 ? `\u2022  ${wLine}` : `    ${wLine}`, marginLeft, y);
        y += 15;
      });
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      const text = line.replace(/\*\*(.+?)\*\*/g, '$1');
      doc.splitTextToSize(text, maxWidth).forEach((wLine) => {
        checkPageBreak(16);
        doc.text(wLine, marginLeft, y);
        y += 15;
      });
      y += 4;
    }
  });

  doc.save('lecture-summary.pdf');
}

function BookHero() {
  return (
    <div className="hero">
      <div className="hero-glow" aria-hidden="true" />
      <svg viewBox="0 0 200 120" className="book-svg" aria-hidden="true">
        <defs>
          <linearGradient id="pageGradLeft" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#3a3024" />
            <stop offset="100%" stopColor="#2a2118" />
          </linearGradient>
          <linearGradient id="pageGradRight" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2a2118" />
            <stop offset="100%" stopColor="#3a3024" />
          </linearGradient>
          <linearGradient id="spineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a1612" />
            <stop offset="100%" stopColor="#0e0c0a" />
          </linearGradient>
        </defs>

        <path d="M20,100 Q60,80 96,86 L96,20 Q60,26 20,12 Z" fill="url(#pageGradLeft)" stroke="#c9952f" strokeWidth="0.6" strokeOpacity="0.45" />
        <path d="M180,100 Q140,80 104,86 L104,20 Q140,26 180,12 Z" fill="url(#pageGradRight)" stroke="#c9952f" strokeWidth="0.6" strokeOpacity="0.45" />
        <path d="M96,20 Q100,17 104,20 L104,86 Q100,89 96,86 Z" fill="url(#spineGrad)" />

        <line x1="32" y1="38" x2="86" y2="33" className="page-line" />
        <line x1="32" y1="48" x2="84" y2="44" className="page-line" />
        <line x1="32" y1="58" x2="80" y2="55" className="page-line page-line-dim" />
        <line x1="114" y1="33" x2="168" y2="38" className="page-line" />
        <line x1="116" y1="44" x2="168" y2="48" className="page-line" />
        <line x1="120" y1="55" x2="168" y2="58" className="page-line page-line-dim" />

        <circle className="ember ember-1" cx="92" cy="22" r="2" />
        <circle className="ember ember-2" cx="104" cy="18" r="1.6" />
        <circle className="ember ember-3" cx="100" cy="26" r="1.2" />
        <circle className="ember ember-4" cx="110" cy="24" r="1.8" />
      </svg>
    </div>
  );
}

const STORAGE_KEY = 'lecture-summarizer-chats';
const USER_KEY = 'lecture-summarizer-user';

function loadChats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveChats(chats) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  } catch {
    // ignore quota errors
  }
}

// ---------- The mode-picker + working area for a single chat ----------
function ChatWorkspace({ chat, onUpdateChat }) {
  const [mode, setMode] = useState(chat.mode || null); // null | 'text' | 'audio' | 'pdf'
  const [textInput, setTextInput] = useState(chat.textInput || '');
  const [audioFile, setAudioFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [status, setStatus] = useState(chat.status || 'idle');
  const [transcript, setTranscript] = useState(chat.transcript || '');
  const [summary, setSummary] = useState(chat.summary || '');
  const [error, setError] = useState('');
  const [showTranscript, setShowTranscript] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef(null);

  // Persist relevant state back up to the chat record whenever it changes.
  useEffect(() => {
    onUpdateChat({
      mode,
      textInput,
      status,
      transcript,
      summary,
      title:
        summary && chat.title === 'New summary'
          ? deriveTitle(summary)
          : chat.title,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, textInput, status, transcript, summary]);

  const reset = () => {
    setStatus('idle');
    setTranscript('');
    setSummary('');
    setError('');
    setShowTranscript(false);
    setCopied(false);
  };

  const handleAudioChange = (e) => {
    const file = e.target.files[0];
    if (file) setAudioFile(file);
  };

  const handlePdfChange = (e) => {
    const file = e.target.files[0];
    if (file) setPdfFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (mode === 'audio') setAudioFile(file);
    if (mode === 'pdf') setPdfFile(file);
  };

  const summarizeText = async (text) => {
    setStatus('summarizing');
    const res = await fetch('/api/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Summarization failed.');
    return data.summary;
  };

  const handleSubmit = async () => {
    reset();
    try {
      if (mode === 'text') {
        if (!textInput.trim()) {
          setError('Please paste in some lecture text first.');
          setStatus('error');
          return;
        }
        const result = await summarizeText(textInput);
        setSummary(result);
        setStatus('done');
      } else if (mode === 'audio') {
        if (!audioFile) {
          setError('Please choose an audio file first.');
          setStatus('error');
          return;
        }
        setStatus('transcribing');
        const formData = new FormData();
        formData.append('audio', audioFile);

        const transcribeRes = await fetch('/api/transcribe', {
          method: 'POST',
          body: formData,
        });
        const transcribeData = await transcribeRes.json();
        if (!transcribeRes.ok) throw new Error(transcribeData.error || 'Transcription failed.');

        setTranscript(transcribeData.transcript);

        const result = await summarizeText(transcribeData.transcript);
        setSummary(result);
        setStatus('done');
      } else if (mode === 'pdf') {
        if (!pdfFile) {
          setError('Please choose a PDF file first.');
          setStatus('error');
          return;
        }
        setStatus('extracting');
        const formData = new FormData();
        formData.append('pdf', pdfFile);

        const extractRes = await fetch('/api/extract-pdf', {
          method: 'POST',
          body: formData,
        });
        const extractData = await extractRes.json();
        if (!extractRes.ok) throw new Error(extractData.error || 'Could not read the PDF.');

        setTranscript(extractData.text);

        const result = await summarizeText(extractData.text);
        setSummary(result);
        setStatus('done');
      }
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isLoading = status === 'extracting' || status === 'transcribing' || status === 'summarizing';

  const statusMessage = {
    extracting: 'Reading the PDF...',
    transcribing: 'Transcribing your audio — this can take a minute or two for longer lectures...',
    summarizing: 'Reading through and writing up your notes...',
  }[status];

  const currentFile = mode === 'audio' ? audioFile : mode === 'pdf' ? pdfFile : null;

  // ---------- Landing: mode picker (before a mode is chosen) ----------
  if (!mode) {
    return (
      <div className="workspace">
        <BookHero />
        <div className="title-plate">
          <h1>The Lecture Summarizer</h1>
          <p>Paste your notes, or hand over the recording — let's distill it.</p>
        </div>
        <div className="divider">§</div>

        <div className="mode-picker-grid">
          <button className="mode-picker-card" onClick={() => setMode('text')}>
            <AlignLeft size={26} />
            <span className="mode-picker-title">Paste Text</span>
            <span className="mode-picker-desc">Drop in a transcript or your own notes</span>
          </button>
          <button className="mode-picker-card" onClick={() => setMode('pdf')}>
            <FileText size={26} />
            <span className="mode-picker-title">Upload PDF</span>
            <span className="mode-picker-desc">Slides or lecture notes as a PDF</span>
          </button>
          <button className="mode-picker-card" onClick={() => setMode('audio')}>
            <FileAudio size={26} />
            <span className="mode-picker-title">Upload Audio</span>
            <span className="mode-picker-desc">A recording of the lecture itself</span>
          </button>
        </div>
      </div>
    );
  }

  // ---------- Working area for the chosen mode ----------
  return (
    <div className="workspace">
      <div className="workspace-header">
        <button className="back-link" onClick={() => setMode(null)}>
          <ArrowLeft size={15} /> Change mode
        </button>
      </div>

      <div className="mode-toggle">
        <button className={mode === 'text' ? 'active' : ''} onClick={() => { setMode('text'); reset(); }}>
          <AlignLeft size={15} /> Paste Text
        </button>
        <button className={mode === 'audio' ? 'active' : ''} onClick={() => { setMode('audio'); reset(); }}>
          <FileAudio size={15} /> Upload Audio
        </button>
        <button className={mode === 'pdf' ? 'active' : ''} onClick={() => { setMode('pdf'); reset(); }}>
          <FileText size={15} /> Upload PDF
        </button>
      </div>

      <div className="card">
        {mode === 'text' && (
          <>
            <label>Lecture transcript or notes</label>
            <textarea
              placeholder="Paste your lecture text here..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
          </>
        )}

        {(mode === 'audio' || mode === 'pdf') && (
          <>
            <label>{mode === 'audio' ? 'Lecture audio file' : 'Lecture slides or notes (PDF)'}</label>
            <div
              className={`file-drop ${isDragging ? 'dragging' : ''}`}
              onClick={() => fileInputRef.current.click()}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <input
                type="file"
                accept={mode === 'audio' ? 'audio/*' : 'application/pdf'}
                ref={fileInputRef}
                onChange={mode === 'audio' ? handleAudioChange : handlePdfChange}
              />
              <Upload size={22} className="upload-icon" />
              {currentFile ? (
                <div className="filename">{currentFile.name}</div>
              ) : (
                <div>
                  Drag & drop, or click to choose {mode === 'audio' ? 'an audio file' : 'a PDF'}
                </div>
              )}
            </div>
          </>
        )}

        <button className="submit-btn" onClick={handleSubmit} disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 size={16} className="spin" />
              {status === 'extracting' ? 'Reading PDF...' : status === 'transcribing' ? 'Transcribing...' : 'Summarizing...'}
            </>
          ) : (
            'Summarize Lecture'
          )}
        </button>
      </div>

      {isLoading && <div className="status-line">{statusMessage}</div>}

      {status === 'error' && <div className="error-line">{error}</div>}

      {status === 'done' && summary && (
        <div className="summary-card">
          <div className="summary-actions">
            <button className="action-btn" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button className="action-btn" onClick={() => downloadSummaryAsPDF(summary)}>
              <Download size={14} /> Download PDF
            </button>
          </div>

          {renderSummary(summary)}

          {transcript && (
            <div className="transcript-toggle">
              <button onClick={() => setShowTranscript(!showTranscript)}>
                {showTranscript
                  ? (mode === 'pdf' ? 'Hide extracted text' : 'Hide raw transcript')
                  : (mode === 'pdf' ? 'Show extracted text' : 'Show raw transcript')}
              </button>
              {showTranscript && <div className="transcript-box">{transcript}</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function deriveTitle(summaryText) {
  const firstLine = summaryText
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  if (!firstLine) return 'New summary';
  const cleaned = firstLine.replace(/^#+\s*/, '').replace(/\*\*/g, '');
  return cleaned.length > 42 ? cleaned.slice(0, 42) + '…' : cleaned;
}

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [chats, setChats] = useState(loadChats);
  const [activeChatId, setActiveChatId] = useState(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    saveChats(chats);
  }, [chats]);

  const handleSignedIn = (u) => {
    setUser(u);
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(u));
    } catch {
      // ignore
    }
  };

  const handleSignOut = () => {
    setUser(null);
    try {
      localStorage.removeItem(USER_KEY);
    } catch {
      // ignore
    }
  };

  const handleNewChat = useCallback(() => {
    const id = `chat-${Date.now()}`;
    const newChat = {
      id,
      title: 'New summary',
      mode: null,
      textInput: '',
      status: 'idle',
      transcript: '',
      summary: '',
      createdAt: Date.now(),
    };
    setChats((prev) => [newChat, ...prev]);
    setActiveChatId(id);
  }, []);

  const handleSelectChat = (id) => setActiveChatId(id);

  const handleDeleteChat = (id) => {
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (activeChatId === id) setActiveChatId(null);
  };

  const handleUpdateChat = useCallback((id, patch) => {
    setChats((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  if (!user) {
    return <SignIn onSignedIn={handleSignedIn} />;
  }

  const activeChat = chats.find((c) => c.id === activeChatId);

  return (
    <div className="app-shell">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        user={user}
        onSignOut={handleSignOut}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
      />

      <main className="main-area">
        {activeChat ? (
          <ChatWorkspace
            key={activeChat.id}
            chat={activeChat}
            onUpdateChat={(patch) => handleUpdateChat(activeChat.id, patch)}
          />
        ) : (
          <div className="empty-main">
            <BookHero />
            <div className="title-plate">
              <h1>The Lecture Summarizer</h1>
              <p>Start a new summary to paste text, or upload a PDF or audio recording.</p>
            </div>
            <button className="submit-btn empty-main-cta" onClick={handleNewChat}>
              Start a new summary
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
