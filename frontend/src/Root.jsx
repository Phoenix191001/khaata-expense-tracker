import { useEffect, useState } from 'react';
import App from './App.jsx';
import PhoneFrame, { FRAME_NAME } from './components/PhoneFrame.jsx';
import { applyTheme, readTheme } from './lib/theme.js';

const KEY = 'khaata-view';
const inFrame = window.name === FRAME_NAME && window.self !== window.top;

/** 'auto' fits the screen. The other two last until the tab is closed. */
function initialMode() {
  if (inFrame) return 'auto';
  try {
    const saved = sessionStorage.getItem(KEY);
    return saved === 'mobile' || saved === 'desktop' ? saved : 'auto';
  } catch {
    return 'auto'; // storage can be blocked
  }
}

export default function Root() {
  const [mode, setMode] = useState(initialMode);

  useEffect(() => {
    if (inFrame) return;
    try {
      sessionStorage.setItem(KEY, mode);
    } catch {
      /* not important if it cannot be saved */
    }
    // Phones and tablets lay the page out at this width, then scale it to fit.
    document.querySelector('meta[name="viewport"]').content =
      mode === 'desktop' ? 'width=1280' : 'width=device-width, initial-scale=1.0';
  }, [mode]);

  // Keep the colours around the phone in step with the theme chosen inside it.
  useEffect(() => {
    if (mode !== 'mobile') return undefined;
    const sync = () => applyTheme(readTheme());
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [mode]);

  if (mode === 'mobile') return <PhoneFrame onClose={() => setMode('auto')} />;
  return <App viewMode={mode} onViewMode={inFrame ? null : setMode} />;
}
