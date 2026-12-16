import { useCallback, useRef, useState } from 'react';
import { popUndo, pushUndo } from './domain.js';
import { logError } from './logger.js';

// Shared state + undo store for the desktop and mobile apps.
//
// `pushAndSet` is the single entry point for mutations: it snapshots the
// current data for undo BEFORE applying the change, so no call site can
// forget (or misorder) the undo push. `burstAndSet` collapses rapid
// repeats (typing, color drags) into one undo entry per burst window.
// Both accept a value or an updater function `(current) => next`, and
// plain `setData` (no undo push) is for loads/initialization only.
//
// Pass `cloneSnapshot: true` on mobile, where some edits mutate objects
// that are also referenced by the previous state.
//
// Pass `validateOnSet` (dev builds only) to run the state invariant
// checker on every mutation; violations are logged, never thrown, so
// the checker can catch bugs without breaking the running app.
export function useSystemStore(initialData, options = {}) {
  const cloneSnapshot = options.cloneSnapshot === true;
  const validateOnSet = options.validateOnSet;
  const [data, setDataState] = useState(initialData);
  const dataRef = useRef(initialData);
  const undoPastRef = useRef([]);
  const burstUndoRef = useRef({});
  const [undoCount, setUndoCount] = useState(0);
  const [undoDismissed, setUndoDismissed] = useState(false);

  dataRef.current = data;

  const setData = useCallback(
    (next) => {
      const resolved =
        typeof next === 'function' ? next(dataRef.current) : next;
      if (validateOnSet && resolved) {
        try {
          validateOnSet(resolved);
        } catch (error) {
          logError('invariant-violation', {
            errorName: error?.constructor?.name ?? 'Error',
          });
        }
      }
      dataRef.current = resolved;
      setDataState(resolved);
    },
    [validateOnSet],
  );

  const pushUndoSnapshot = useCallback(
    (snapshot) => {
      const current = dataRef.current;
      const value =
        snapshot !== undefined
          ? snapshot
          : cloneSnapshot && current
            ? JSON.parse(JSON.stringify(current))
            : current;
      undoPastRef.current = pushUndo(undoPastRef.current, value);
      setUndoCount(undoPastRef.current.length);
      setUndoDismissed(false);
    },
    [cloneSnapshot],
  );

  const pushAndSet = useCallback(
    (next) => {
      pushUndoSnapshot();
      setData(next);
    },
    [pushUndoSnapshot, setData],
  );

  const burstAndSet = useCallback(
    (key, next) => {
      const now = Date.now();
      if (now - (burstUndoRef.current[key] || 0) > 1500) {
        burstUndoRef.current[key] = now;
        pushUndoSnapshot();
      }
      setData(next);
    },
    [pushUndoSnapshot, setData],
  );

  const undoLast = useCallback(() => {
    const { snapshot, past } = popUndo(undoPastRef.current);
    if (!snapshot) return null;
    undoPastRef.current = past;
    setUndoCount(past.length);
    setData(snapshot);
    return snapshot;
  }, [setData]);

  return {
    data,
    setData,
    dataRef,
    pushAndSet,
    burstAndSet,
    pushUndoSnapshot,
    undoLast,
    undoCount,
    undoDismissed,
    setUndoDismissed,
  };
}
