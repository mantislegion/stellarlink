import { createContext, useContext, useEffect, useRef } from 'react';

export const ConfirmContext = createContext(null);
const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

function trapFocus(event, card) {
  if (event.key !== 'Tab' || !card) return;
  const focusable = Array.from(card.querySelectorAll(FOCUSABLE)).filter(
    (node) => node.getClientRects().length > 0,
  );
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  } else if (!card.contains(document.activeElement)) {
    event.preventDefault();
    first.focus();
  }
}

export function useModalDialog(onClose, dirty = false) {
  const cardRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const dirtyRef = useRef(dirty);
  const askConfirm = useContext(ConfirmContext);
  onCloseRef.current = onClose;
  dirtyRef.current = dirty;

  async function requestClose() {
    if (dirtyRef.current) {
      const confirmed = askConfirm
        ? await askConfirm({
            title: 'Discard unsaved changes?',
            message:
              'Close this window and discard unsaved changes? Your edits will be lost.',
            confirmLabel: 'Discard changes',
            danger: true,
          })
        : false;
      if (!confirmed) return;
    }
    onCloseRef.current();
  }

  useEffect(() => {
    const previousFocus = document.activeElement;
    const card = cardRef.current;
    if (card && !card.hasAttribute('tabindex')) {
      card.setAttribute('tabindex', '-1');
    }
    const preferred =
      card?.querySelector('[data-autofocus]') ||
      card?.querySelector(
        'input:not([type="hidden"]):not([type="color"]):not([type="range"]):not([type="radio"]):not([type="checkbox"]):not([disabled]), textarea:not([disabled]), select:not([disabled])',
      );
    (preferred || card)?.focus?.();

    function handleKeyDown(event) {
      if (document.querySelector('[data-confirm-dialog="true"]')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        void requestClose();
        return;
      }
      trapFocus(event, card);
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (
        previousFocus instanceof HTMLElement &&
        document.contains(previousFocus)
      ) {
        previousFocus.focus();
      }
    };
  }, []);

  return { cardRef, requestClose };
}

export function ConfirmDialog({ request, onCancel, onConfirm }) {
  const cardRef = useRef(null);
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    (request.danger ? cancelRef.current : confirmRef.current)?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
        return;
      }
      trapFocus(event, cardRef.current);
    }

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      if (
        previousFocus instanceof HTMLElement &&
        document.contains(previousFocus)
      ) {
        previousFocus.focus();
      }
    };
  }, [request, onCancel, onConfirm]);

  return (
    <div
      className="modal-backdrop confirm-backdrop"
      data-confirm-dialog="true"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <section
        className="modal-card confirm-card"
        ref={cardRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        tabIndex={-1}
      >
        <h2 id="confirm-title">{request.title}</h2>
        <p id="confirm-message">{request.message}</p>
        <div className="confirm-actions">
          <button
            type="button"
            ref={cancelRef}
            className="pill-button"
            onClick={onCancel}
          >
            {request.cancelLabel}
          </button>
          <button
            type="button"
            ref={confirmRef}
            className={
              request.danger ? 'pill-button danger-action' : 'primary-button'
            }
            onClick={onConfirm}
          >
            {request.confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
