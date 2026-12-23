import { useState } from 'react';
import Modal from './Modal.jsx';

/** Asks before something that is hard to undo. The children explain what will happen. */
export default function ConfirmDialog({ title, confirmLabel, cancelLabel = 'Keep it', onConfirm, onClose, children }) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');

  async function confirm() {
    setBusy(true);
    setFailure('');
    try {
      await onConfirm();
    } catch (error) {
      setFailure(error.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p>{children}</p>
      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}
      <div className="actions">
        <button type="button" className="button danger" onClick={confirm} disabled={busy}>
          {busy ? 'Please wait…' : confirmLabel}
        </button>
        <button type="button" className="button" onClick={onClose} autoFocus>
          {cancelLabel}
        </button>
      </div>
    </Modal>
  );
}
