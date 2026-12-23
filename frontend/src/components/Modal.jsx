import { useEffect, useId, useRef } from 'react';

/** A native <dialog>: focus is trapped for us and Escape closes it. */
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id={headingId}>{title}</h2>
      {children}
    </dialog>
  );
}
