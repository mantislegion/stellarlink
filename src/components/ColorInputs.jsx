import { useEffect, useState } from 'react';

export function HexColorInput({ label, value, onChange }) {
  const [hex, setHex] = useState(value);
  useEffect(() => {
    setHex(value);
  }, [value]);
  const valid = /^#[0-9a-f]{6}$/i.test(hex);
  return (
    <div className="hex-input-wrap">
      <input
        type="text"
        className="hex-color-input"
        value={hex}
        aria-label={`${label} hex value`}
        aria-invalid={!valid}
        aria-describedby={!valid ? `hex-error-${label}` : undefined}
        spellCheck={false}
        onChange={(event) => {
          const next = event.target.value;
          setHex(next);
          if (/^#[0-9a-f]{6}$/i.test(next)) onChange(next.toLowerCase());
        }}
        onBlur={() => {
          if (!valid) setHex(value);
        }}
      />
      {!valid && (
        <small className="hex-error" id={`hex-error-${label}`} role="alert">
          Not a valid hex color. Use the format #rrggbb — your last valid color
          is still applied.
        </small>
      )}
    </div>
  );
}

export function ColorField({ label, id, value, onChange }) {
  return (
    <div className="profile-editor-color color-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="color"
        value={value}
        aria-label={`Choose ${label.toLowerCase()} color`}
        onChange={(event) => onChange(event.target.value)}
      />
      <HexColorInput label={label} value={value} onChange={onChange} />
    </div>
  );
}
