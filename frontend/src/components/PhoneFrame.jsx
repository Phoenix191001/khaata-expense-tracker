import { useRef, useState } from 'react';
import Icon from './Icon.jsx';

export const FRAME_NAME = 'khaata-mobile-view';

/** The real app at phone width. A frame has its own screen size, so the phone layout applies by itself. */
export default function PhoneFrame({ onClose }) {
  const frame = useRef(null);
  const [address] = useState(() => `/${window.location.hash}`);

  function close() {
    // Stay on the page that was open in the phone.
    window.history.replaceState(null, '', frame.current.contentWindow.location.hash || '#overview');
    onClose();
  }

  return (
    <div className="phone-page">
      <button type="button" className="button primary" onClick={close}>
        <Icon name="desktop" />
        Desktop view
      </button>
      <iframe ref={frame} name={FRAME_NAME} src={address} title="Khaata in mobile view" />
    </div>
  );
}
