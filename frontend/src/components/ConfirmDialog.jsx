import { useState } from 'react';
import Modal from './Modal.jsx';
import { money, shortDate } from '../lib/ledger.js';

export default function ConfirmDialog({ expense, onConfirm, onClose }) {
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
    <Modal title="Delete this entry?" onClose={onClose}>
      <p>
        <strong>{expense.title}</strong>, {money(expense.amount)} on {shortDate(expense.date)}. This cannot be undone.
      </p>
      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}
      <div className="actions">
        <button type="button" className="button danger" onClick={confirm} disabled={busy}>
          {busy ? 'Deleting…' : 'Delete entry'}
        </button>
        <button type="button" className="button" onClick={onClose} autoFocus>
          Keep it
        </button>
      </div>
    </Modal>
  );
}
