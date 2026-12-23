export function Loading() {
  return (
    <div className="state" role="status">
      <span className="spinner" aria-hidden="true" />
      <p>Loading…</p>
    </div>
  );
}

export function ErrorMessage({ title = 'Your entries could not be loaded', message, onRetry }) {
  return (
    <div className="state" role="alert">
      <h2>{title}</h2>
      <p>{message}</p>
      <button type="button" className="button primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function Toast({ message }) {
  return (
    <div className="toast-area" role="status" aria-live="polite">
      {message && <p className="toast">{message}</p>}
    </div>
  );
}
