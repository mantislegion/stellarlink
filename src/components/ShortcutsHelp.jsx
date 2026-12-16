import { Icon } from './Icon.jsx';
import { useModalDialog } from './ConfirmDialog.jsx';

export function ShortcutsHelp({ onClose }) {
  const { cardRef, requestClose } = useModalDialog(onClose, false);
  const items = [
    ['Ctrl / Cmd + K', 'Search or jump to anything'],
    ['Ctrl / Cmd + Z', 'Undo the last change'],
    ['N', 'Write a journal entry'],
    ['M', 'Add a member'],
    ['F', 'Start a fronting session'],
    ['1 – 5', 'Go to home, members, fronts, journal, settings'],
    ['Alt + ← / →', 'Back / forward in app history'],
    ['?', 'Show this list'],
    ['Esc', 'Close the current dialog'],
  ];
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <section
        className="modal-card shortcuts-card"
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
      >
        <div className="modal-heading">
          <h2 id="shortcuts-title">Keyboard shortcuts</h2>
          <button
            type="button"
            className="icon-button"
            onClick={requestClose}
            aria-label="Close"
          >
            <Icon name="close" />
          </button>
        </div>
        <p className="muted">
          Shortcuts work when you are not typing in a field.
        </p>
        <ul className="shortcut-list">
          {items.map(([keys, description]) => (
            <li key={keys}>
              <kbd>{keys}</kbd>
              <span>{description}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
