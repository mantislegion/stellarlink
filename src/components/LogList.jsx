import { formatDate, formatTime } from '../helpers.js';
import { Avatar } from './Avatar.jsx';
import { Icon } from './Icon.jsx';

export function LogList({
  logs,
  memberById,
  onSelectMember,
  onOpenDetail,
  onEdit,
  onDelete,
  selectMode = false,
  selectedIds,
  onToggleSelect,
  onTagClick,
  detailed = false,
}) {
  return (
    <div className="log-list">
      {logs.map((log) => {
        const authors = (log.linkedMemberIds ?? [])
          .map((id) => memberById.get(id))
          .filter((author) => author);
        const member = authors[0];
        if (!member) return null;
        const authorLabel = authors.map((author) => author.name).join(', ');
        const heading = log.title || authorLabel;
        const preview = log.notes
          ? log.notes
              .replace(/\*\*/g, '')
              .replace(/`/g, '')
              .replace(/^#{1,6}\s+/gm, '')
              .replace(/^[-*]\s+/gm, '')
              .trim()
          : '';
        return (
          <article
            className={`log-card ${detailed ? 'log-card-detailed' : ''}`}
            key={log.id}
          >
            {selectMode && (
              <input
                type="checkbox"
                checked={selectedIds?.has(log.id) ?? false}
                onChange={() => onToggleSelect?.(log.id)}
                aria-label={`Select entry by ${authorLabel}`}
                onClick={(event) => event.stopPropagation()}
              />
            )}
            <button
              type="button"
              className="log-card-main"
              onClick={() => {
                if (selectMode) {
                  onToggleSelect?.(log.id);
                  return;
                }
                if (onOpenDetail) onOpenDetail(log.id);
                else onSelectMember?.(member.id);
              }}
            >
              <Avatar member={member} />
              <span className="log-copy">
                {detailed && (
                  <small className="log-date">
                    {formatDate(log.timestamp)} · {formatTime(log.timestamp)}
                  </small>
                )}
                <strong>{heading}</strong>
                {log.title && (
                  <small className="log-authors">by {authorLabel}</small>
                )}
                <span className="log-preview">{preview || '(no notes)'}</span>
              </span>
              {!detailed && (
                <small className="log-time">{formatTime(log.timestamp)}</small>
              )}
              {!detailed && (
                <span className="chevron" aria-hidden="true">
                  <Icon name="chevronRight" size={18} />
                </span>
              )}
            </button>
            {detailed && log.tags.length > 0 && (
              <div className="log-tags-row">
                {log.tags.map((tag) => (
                  <button
                    type="button"
                    key={tag}
                    className="log-tag-button"
                    onClick={() => onTagClick?.(tag)}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
            {detailed && !selectMode && (
              <div className="log-card-actions">
                <button
                  type="button"
                  onClick={() => onEdit(log)}
                  aria-label={`Edit journal entry by ${authorLabel}`}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="danger-action"
                  onClick={() => onDelete(log.id)}
                  aria-label={`Delete journal entry by ${authorLabel}`}
                >
                  Delete
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
