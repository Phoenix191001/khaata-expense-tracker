import { useState } from 'react';

/** A password box with a button to show what was typed. */
export default function PasswordInput({ label, value, onChange, autoComplete, error }) {
  const [visible, setVisible] = useState(false);
  const action = visible ? 'Hide' : 'Show';
  return (
    <div className="password">
      <label>
        {label}
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={72}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
        />
      </label>
      <button type="button" className="link-button" onClick={() => setVisible(!visible)} aria-label={`${action} ${label}`}>
        {action}
      </button>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
