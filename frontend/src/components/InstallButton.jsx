import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import Modal from './Modal.jsx';
import { installSteps } from '../lib/device.js';

// Chrome and Edge send this event once, possibly before the button is on screen, so keep it.
let installEvent = null;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installEvent = event;
});

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

export default function InstallButton() {
  const [installed, setInstalled] = useState(isInstalled);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const done = () => setInstalled(true);
    window.addEventListener('appinstalled', done);
    return () => window.removeEventListener('appinstalled', done);
  }, []);

  async function install() {
    if (!installEvent) {
      setHelp(true);
      return;
    }
    const event = installEvent;
    installEvent = null; // the browser allows one use
    await event.prompt();
  }

  if (installed) return null;
  return (
    <>
      <button type="button" className="account install" onClick={install} title="Install app">
        <Icon name="income" />
        <span className="button-label">Install app</span>
      </button>
      {help && (
        <Modal title="Add Khaata to this device" onClose={() => setHelp(false)}>
          <ol className="steps">
            {installSteps(navigator.userAgent, navigator.maxTouchPoints).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div className="actions">
            <button type="button" className="button primary" onClick={() => setHelp(false)}>
              Got it
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
