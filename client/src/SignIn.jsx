import { useEffect, useRef, useState } from 'react';
import { GOOGLE_CLIENT_ID } from './config.js';

// Decodes the JWT credential Google hands back — no backend round trip
// needed just to read the user's name/email/picture off it.
function decodeJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export default function SignIn({ onSignedIn }) {
  const buttonRef = useRef(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [failedToLoad, setFailedToLoad] = useState(false);

  useEffect(() => {
    let attempts = 0;
    const check = setInterval(() => {
      attempts++;
      if (window.google?.accounts?.id) {
        clearInterval(check);
        setScriptReady(true);
      } else if (attempts > 40) {
        clearInterval(check);
        setFailedToLoad(true);
      }
    }, 100);
    return () => clearInterval(check);
  }, []);

  useEffect(() => {
    if (!scriptReady || !buttonRef.current) return;

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => {
        const payload = decodeJwt(response.credential);
        if (payload) {
          onSignedIn({
            name: payload.name,
            email: payload.email,
            picture: payload.picture,
          });
        }
      },
    });

    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: 'filled_black',
      size: 'large',
      shape: 'pill',
      width: 280,
      text: 'continue_with',
    });
  }, [scriptReady, onSignedIn]);

  return (
    <div className="signin-screen">
      <div className="signin-glow" aria-hidden="true" />
      <svg viewBox="0 0 200 120" className="book-svg signin-book" aria-hidden="true">
        <defs>
          <linearGradient id="sPageGradLeft" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#3a3024" />
            <stop offset="100%" stopColor="#2a2118" />
          </linearGradient>
          <linearGradient id="sPageGradRight" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2a2118" />
            <stop offset="100%" stopColor="#3a3024" />
          </linearGradient>
          <linearGradient id="sSpineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a1612" />
            <stop offset="100%" stopColor="#0e0c0a" />
          </linearGradient>
        </defs>
        <path d="M20,100 Q60,80 96,86 L96,20 Q60,26 20,12 Z" fill="url(#sPageGradLeft)" stroke="#c9952f" strokeWidth="0.6" strokeOpacity="0.45" />
        <path d="M180,100 Q140,80 104,86 L104,20 Q140,26 180,12 Z" fill="url(#sPageGradRight)" stroke="#c9952f" strokeWidth="0.6" strokeOpacity="0.45" />
        <path d="M96,20 Q100,17 104,20 L104,86 Q100,89 96,86 Z" fill="url(#sSpineGrad)" />
        <line x1="32" y1="38" x2="86" y2="33" className="page-line" />
        <line x1="32" y1="48" x2="84" y2="44" className="page-line" />
        <line x1="32" y1="58" x2="80" y2="55" className="page-line page-line-dim" />
        <line x1="114" y1="33" x2="168" y2="38" className="page-line" />
        <line x1="116" y1="44" x2="168" y2="48" className="page-line" />
        <line x1="120" y1="55" x2="168" y2="58" className="page-line page-line-dim" />
      </svg>

      <h1 className="signin-title">The Lecture Summarizer</h1>
      <p className="signin-subtitle">Sign in to distill your lectures into clear, structured notes.</p>

      <div className="signin-button-wrap">
        {!failedToLoad && <div ref={buttonRef} />}
        {!scriptReady && !failedToLoad && (
          <div className="signin-loading">Loading sign-in...</div>
        )}
        {failedToLoad && (
          <button className="signin-fallback-btn" onClick={() => onSignedIn({
            name: 'Guest',
            email: 'guest@example.com',
            picture: null,
          })}>
            Continue as Guest
          </button>
        )}
      </div>

      <p className="signin-footnote">Continue with your Google account to save and revisit your summaries.</p>
    </div>
  );
}
