import { useCallback, useRef, useState } from 'react';
import { ConfirmContext, ConfirmDialog } from './components/ConfirmDialog.jsx';

// Mirrors the askConfirm wiring in renderer.jsx: provides
// ConfirmContext and renders ConfirmDialog for the active request.
export function ConfirmHost({ children }) {
  const [request, setRequest] = useState(null);
  const resolveRef = useRef(null);

  const askConfirm = useCallback((options) => {
    return new Promise((resolve) => {
      if (resolveRef.current) resolveRef.current(false);
      resolveRef.current = resolve;
      setRequest({
        cancelLabel: 'Cancel',
        confirmLabel: 'Confirm',
        danger: false,
        ...options,
      });
    });
  }, []);

  function settle(confirmed) {
    resolveRef.current?.(confirmed);
    resolveRef.current = null;
    setRequest(null);
  }

  return (
    <ConfirmContext.Provider value={askConfirm}>
      {children}
      {request && (
        <ConfirmDialog
          request={request}
          onCancel={() => settle(false)}
          onConfirm={() => settle(true)}
        />
      )}
    </ConfirmContext.Provider>
  );
}
