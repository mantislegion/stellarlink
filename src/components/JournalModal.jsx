import { useState } from 'react';
import { fromLocalInputValue, toLocalInputValue } from '../domain.js';
import { useModalDialog } from './ConfirmDialog.jsx';
import { Icon } from './Icon.jsx';

export function JournalModal({
  members,
  selectedMemberId,
  frontingMemberIds = [],
  allTags = [],
  initialJournal,
  onClose,
  onSave,
}) {
  const activeMembers = members.filter((member) => !member.deletedAt);
  const initialAuthorIds = (() => {
    const existing = (initialJournal?.linkedMemberIds ?? []).filter((id) =>
      activeMembers.some((member) => member.id === id),
    );
    if (existing.length > 0) return existing;
    if (initialJournal?.memberId) return [initialJournal.memberId];
    if (
      selectedMemberId &&
      activeMembers.some((member) => member.id === selectedMemberId)
    ) {
      return [selectedMemberId];
    }
    const fronting = activeMembers.filter((member) =>
      frontingMemberIds.includes(member.id),
    );
    if (fronting.length === 1) return [fronting[0].id];
    return [];
  })();
  const [title, setTitle] = useState(initialJournal?.title ?? '');
  const [authorIds, setAuthorIds] = useState(initialAuthorIds);
  const [authorQuery, setAuthorQuery] = useState('');
  const [notes, setNotes] = useState(initialJournal?.notes ?? '');
  const [tags, setTags] = useState(initialJournal?.tags.join(', ') ?? '');
  const [when, setWhen] = useState(() =>
    toLocalInputValue(initialJournal?.timestamp),
  );
  const [error, setError] = useState('');
  const [baseline] = useState(() => ({
    title,
    notes,
    tags,
    when,
    authorIds: [...authorIds],
  }));
  const dirty =
    title !== baseline.title ||
    notes !== baseline.notes ||
    tags !== baseline.tags ||
    authorIds.join('|') !== baseline.authorIds.join('|') ||
    when !== baseline.when;
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);

  function submit(event) {
    event.preventDefault();
    try {
      if (authorIds.length === 0)
        throw new Error('Choose at least one member.');
      if (!title.trim() && !notes.trim())
        throw new Error('Add a title or some notes before saving.');
      onSave(
        authorIds,
        notes,
        tags.split(','),
        title,
        when ? fromLocalInputValue(when) : undefined,
      );
    } catch (caught) {
      setError(caught.message);
    }
  }

  function addAuthor(id) {
    setAuthorIds((current) =>
      current.includes(id) ? current : [...current, id],
    );
    setAuthorQuery('');
  }

  function removeAuthor(id) {
    setAuthorIds((current) => current.filter((authorId) => authorId !== id));
  }

  const authorCandidates = activeMembers.filter(
    (member) =>
      !authorIds.includes(member.id) &&
      member.name.toLowerCase().includes(authorQuery.trim().toLowerCase()),
  );
  const selectedAuthors = authorIds
    .map((id) => activeMembers.find((member) => member.id === id))
    .filter((member) => member);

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
        aria-labelledby="journal-dialog-title"
      >
        <div className="modal-heading">
          <div className="modal-title-group">
            <h2 id="journal-dialog-title">
              {initialJournal ? 'Edit journal entry' : 'Write a journal entry'}
            </h2>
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
        {activeMembers.length === 0 ? (
          <>
            <p>Add a member before writing a journal entry.</p>
            <div className="modal-footer">
              <button
                type="button"
                className="primary-button"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <label>
              <span>Title (optional)</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Give this entry a title"
                maxLength={120}
                data-autofocus="true"
              />
            </label>
            <fieldset className="linked-fieldset">
              <legend>Authors</legend>
              <p className="field-hint">Choose one or more members.</p>
              {selectedAuthors.length > 0 && (
                <div className="linked-alter-chips author-chips">
                  {selectedAuthors.map((member) => (
                    <span
                      key={member.id}
                      className="linked-chip active author-chip"
                      style={{ '--member-color': member.color }}
                    >
                      {member.name}
                      <button
                        type="button"
                        className="author-chip-remove"
                        onClick={() => removeAuthor(member.id)}
                        aria-label={`Remove ${member.name} as an author`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <input
                className="author-search"
                value={authorQuery}
                onChange={(event) => setAuthorQuery(event.target.value)}
                placeholder={
                  authorIds.length === 0
                    ? 'Search members to add as authors…'
                    : 'Add another author…'
                }
                aria-label="Search members to add as authors"
              />
              {authorQuery.trim() && (
                <div className="author-candidates">
                  {authorCandidates.length === 0 ? (
                    <p className="muted">No matching members.</p>
                  ) : (
                    authorCandidates.map((member) => (
                      <button
                        type="button"
                        key={member.id}
                        className="author-candidate"
                        onClick={() => addAuthor(member.id)}
                      >
                        <span
                          className="author-dot"
                          style={{ '--member-color': member.color }}
                          aria-hidden="true"
                        />
                        {member.name}
                        {frontingMemberIds.includes(member.id) && (
                          <small className="muted">(fronting)</small>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}
            </fieldset>
            <label>
              <span>Date and time</span>
              <input
                type="datetime-local"
                value={when}
                onChange={(event) => setWhen(event.target.value)}
                aria-label="Journal entry date and time"
              />
              {!initialJournal && (
                <small className="field-hint">
                  Leave empty to use the current date and time.
                </small>
              )}
            </label>
            <label>
              <span>Entry</span>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="What would you like to remember? Markdown works too: # headings, - lists, **bold**, *italic*, `code`, [links](https://…)"
                rows="4"
              />
            </label>
            <label>
              <span>Tags (comma separated)</span>
              <input
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="e.g. school, home"
                list="journal-tag-suggestions"
                aria-label="Journal tags"
              />
              <datalist id="journal-tag-suggestions">
                {allTags.map(({ tag }) => (
                  <option key={tag} value={tag} />
                ))}
              </datalist>
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="modal-footer">
              <button
                type="button"
                className="pill-button"
                onClick={requestClose}
              >
                Cancel
              </button>
              <button className="primary-button" type="submit">
                {initialJournal ? 'Save changes' : 'Save journal entry'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
