// Screen size, view switching and install help. The size limits match styles.css.
export const layoutFor = (width) => (width <= 640 ? 'phone' : width <= 1100 ? 'tablet' : 'computer');

/** What the view button should do next, or null when it would change nothing. */
export function nextView(mode, width, touch) {
  if (mode === 'desktop') return { mode: 'auto', label: 'Mobile view' };
  if (width > 880) return { mode: 'mobile', label: 'Mobile view' };
  return touch ? { mode: 'desktop', label: 'Desktop view' } : null;
}

/** Steps for browsers that do not let a page open the install window itself. */
export function installSteps(userAgent, touchPoints = 0) {
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);
  if (ios) return ['Tap the Share button in your browser.', 'Choose "Add to Home Screen".', 'Tap "Add".'];
  if (/Android/.test(userAgent)) {
    return ['Open the browser menu (three dots).', 'Choose "Install app" or "Add to Home screen".', 'Tap "Install" or "Add".'];
  }
  if (/Firefox/.test(userAgent)) {
    return ['Open this page in Chrome or Edge.', 'Press the "Install app" button there.'];
  }
  if (/Macintosh/.test(userAgent) && !/Chrome|Chromium|Edg/.test(userAgent)) {
    return ['Open the File menu in Safari.', 'Choose "Add to Dock".', 'Click "Add".'];
  }
  return ['Look for the install icon at the right of the address bar, or open the browser menu.', 'Choose "Install".'];
}
