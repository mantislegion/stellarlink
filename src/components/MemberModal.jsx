import { useState } from 'react';
import { useModalDialog } from './ConfirmDialog.jsx';
import { Icon } from './Icon.jsx';

export function MemberModal({ onClose, onSave, memberTerm = 'member' }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [frontNow, setFrontNow] = useState(false);
  const [error, setError] = useState('');
  const dirty = name.trim() !== '' || role.trim() !== '' || frontNow;
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);

  function submit(event) {
    event.preventDefault();
    try {
      onSave(name, role, { startFronting: frontNow });
    } catch (caught) {
      setError(caught.message);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <form
        className="modal-card"
        onSubmit={submit}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-dialog-title"
      >
        <div className="modal-heading">
          <div className="modal-title-group">
            <h2 id="member-dialog-title">Add a {memberTerm}</h2>
            {dirty && <span className="unsaved-note">Unsaved changes</span>}
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={requestClose}
            aria-label="Close"
            title="Close"
          >
            <Icon name="close" />
          </button>
        </div>
        <label>
          <span>Name</span>
          <input
            autoFocus
            data-autofocus="true"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={`${memberTerm} name`}
          />
        </label>
        <label>
          <span>Role (optional)</span>
          <input
            value={role}
            onChange={(event) => setRole(event.target.value)}
            placeholder="e.g. protector"
          />
        </label>
        <label className="filter-check">
          <input
            type="checkbox"
            checked={frontNow}
            onChange={(event) => setFrontNow(event.target.checked)}
          />
          Start fronting right away
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-footer">
          <button type="button" className="pill-button" onClick={requestClose}>
            Cancel
          </button>
          <button className="primary-button" type="submit">
            Add to system
          </button>
        </div>
      </form>
    </div>
  );
}
