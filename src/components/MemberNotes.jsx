import { useState, useEffect, useRef } from 'react';

export function MemberNotes({ member, status, onEditing, onSaveNotes }) {
  const [value, setValue] = useState(member.notes ?? '');
  const timerRef = useRef(null);
  const valueRef = useRef(value);
  const flushedRef = useRef(member.notes ?? '');
  const saveRef = useRef(onSaveNotes);
  valueRef.current = value;
  saveRef.current = onSaveNotes;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (valueRef.current !== flushedRef.current) {
        flushedRef.current = valueRef.current;
        saveRef.current(member.id, valueRef.current);
      }
    };
  }, [member.id]);

  const statusClass =
    status === 'save failed'
      ? 'notes-status-failed'
      : status === 'saved'
        ? 'notes-status-saved'
        : 'notes-status-saving';
  const statusText =
    status === 'save failed'
      ? 'Save failed — keep typing to retry'
      : status === 'saving…'
        ? 'Saving…'
        : 'Saved on this device';

  return (
    <>
      <span className={`muted ${statusClass}`} role="status" aria-live="polite">
        {statusText}
      </span>
      <textarea
        className="member-notes"
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          setValue(next);
          onEditing();
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            flushedRef.current = next;
            onSaveNotes(member.id, next);
          }, 600);
        }}
        placeholder="A little about this person…"
        aria-label={`${member.name} notes`}
      />
    </>
  );
}
