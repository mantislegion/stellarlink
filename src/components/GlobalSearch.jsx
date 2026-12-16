import { useState, useMemo } from 'react';
import { searchAll } from '../domain.js';
import { formatDate } from '../helpers.js';
import { Avatar } from './Avatar.jsx';
import { useModalDialog } from './ConfirmDialog.jsx';
import { Icon } from './Icon.jsx';

export const navigation = [
  ['home', 'home', 'Home'],
  ['members', 'members', 'Members'],
  ['fronting', 'fronts', 'Fronts'],
  ['journal', 'journal', 'Journal'],
  ['map', 'map', 'System map'],
  ['settings', 'settings', 'Settings'],
];

export function GlobalSearch({
  data,
  onOpenMember,
  onOpenJournal,
  onOpenTag,
  onNavigate,
  onClose,
}) {
  const [query, setQuery] = useState('');
  const results = useMemo(
    () =>
      data ? searchAll(data, query) : { members: [], journals: [], tags: [] },
    [data, query],
  );
  const { cardRef, requestClose } = useModalDialog(onClose, false);
  const trimmed = query.trim();
  const hasResults =
    results.members.length > 0 ||
    results.journals.length > 0 ||
    results.tags.length > 0;
  const resultCount =
    results.members.length + results.journals.length + results.tags.length;
  const memberById = useMemo(
    () => new Map((data?.members ?? []).map((member) => [member.id, member])),
    [data?.members],
  );
  const pick = (action) => {
    action();
    onClose();
  };
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <section
        className="modal-card search-palette"
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search or jump to"
      >
        <label className="search-field palette-field">
          <Icon name="search" size={18} />
          <input
            data-autofocus="true"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search or jump to: members, journal, tags, screens..."
            aria-label="Search or jump to"
          />
          <kbd>Esc</kbd>
        </label>
        <div className="palette-results">
          {trimmed && (
            <p className="sr-only" role="status">
              {resultCount} result{resultCount === 1 ? '' : 's'} for "{trimmed}"
            </p>
          )}
          {!trimmed && (
            <div className="palette-group">
              <span className="palette-group-label">Jump to</span>
              {navigation.map(([id, icon, label]) => (
                <button
                  key={id}
                  type="button"
                  className="palette-item"
                  onClick={() => pick(() => onNavigate(id))}
                >
                  <Icon name={icon} size={18} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
          {trimmed && !hasResults && (
            <p className="muted palette-empty">
              No members, journal entries, or tags match "{trimmed}".
            </p>
          )}
          {results.members.length > 0 && (
            <div className="palette-group">
              <span className="palette-group-label">Members</span>
              {results.members.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  className="palette-item"
                  onClick={() => pick(() => onOpenMember(member.id))}
                >
                  <Avatar member={member} />
                  <span>
                    <strong>{member.name}</strong>
                    <small>{member.role}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
          {results.journals.length > 0 && (
            <div className="palette-group">
              <span className="palette-group-label">Journal</span>
              {results.journals.map((journal) => (
                <button
                  key={journal.id}
                  type="button"
                  className="palette-item"
                  onClick={() => pick(() => onOpenJournal(journal.id))}
                >
                  <Icon name="journal" size={18} />
                  <span>
                    <strong>
                      {journal.title ||
                        (journal.linkedMemberIds ?? [])
                          .map((id) => memberById.get(id)?.name ?? 'Member')
                          .join(', ')}{' '}
                      · {formatDate(journal.timestamp)}
                    </strong>
                    <small>{journal.notes || '(no notes)'}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
          {results.tags.length > 0 && (
            <div className="palette-group">
              <span className="palette-group-label">Tags</span>
              {results.tags.map(({ tag, count }) => (
                <button
                  key={tag}
                  type="button"
                  className="palette-item"
                  onClick={() => pick(() => onOpenTag(tag))}
                >
                  <Icon name="journal" size={18} />
                  <span>
                    <strong>#{tag}</strong>
                    <small>{count} entries</small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
