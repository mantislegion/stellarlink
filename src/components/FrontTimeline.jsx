import { formatDuration } from '../domain.js';
import { formatDate, formatTime, formatLocalDateKey } from '../helpers.js';
import { Avatar } from './Avatar.jsx';
import { EmptyState } from './EmptyState.jsx';
import { Icon } from './Icon.jsx';

export function FrontTimeline({
  groups,
  onOpenMember,
  onEdit,
  onDelete,
  onAddNew,
  mergeSelection,
  onToggleMerge,
  onMakePrimary,
}) {
  if (groups.length === 0) {
    return (
      <EmptyState
        variant="fronts"
        title="No fronting sessions yet"
        text="Sessions you start from the top bar, or add by hand, will appear here grouped by day."
        action="Add a past session"
        onClick={onAddNew}
      />
    );
  }
  const ongoingGroups = groups.filter((entry) => entry.ongoing);
  const dayGroups = new Map();
  for (const entry of groups) {
    if (entry.ongoing) continue;
    const key = formatLocalDateKey(entry.startedAt);
    if (!dayGroups.has(key)) dayGroups.set(key, []);
    dayGroups.get(key).push(entry);
  }
  const keys = [...dayGroups.keys()].sort((a, b) =>
    a === 'unknown' ? 1 : b === 'unknown' ? -1 : b.localeCompare(a),
  );
  function renderRow(entry) {
    const members = (entry.members ?? []).filter((m) => m.member);
    const names = members.map((m) => m.member.name);
    const first = members[0];
    return (
      <li
        key={entry.id}
        className={entry.ongoing ? 'timeline-item ongoing' : 'timeline-item'}
        style={{
          '--member-color': first?.member?.color ?? '#895bfa',
        }}
      >
        {onToggleMerge && (
          <label className="merge-check">
            <input
              type="checkbox"
              checked={Boolean(mergeSelection?.has(entry.id))}
              onChange={() => onToggleMerge(entry)}
              aria-label={`Select session for ${names.join(', ') || 'fronting'} to merge`}
            />
          </label>
        )}
        <span className="timeline-rail" aria-hidden="true" />
        <div className="timeline-avatars">
          {members.length > 0 ? (
            members
              .slice(0, 3)
              .map((item) => (
                <Avatar key={item.memberId} member={item.member} />
              ))
          ) : (
            <span className="avatar" aria-hidden="true">
              ✦
            </span>
          )}
        </div>
        <div className="timeline-body">
          <div className="timeline-names">
            {members.length > 0 ? (
              members.map((item) => (
                <span key={item.memberId} className="timeline-name-wrap">
                  <button
                    type="button"
                    className="timeline-name"
                    onClick={() => onOpenMember(item.memberId)}
                  >
                    {item.member.name}
                  </button>
                  {item.memberId === entry.primaryMemberId &&
                    members.length > 1 && (
                      <span className="primary-badge">primary</span>
                    )}
                  {item.memberId !== entry.primaryMemberId &&
                    members.length > 1 &&
                    onMakePrimary && (
                      <button
                        type="button"
                        className="make-primary"
                        onClick={() => onMakePrimary(entry, item.memberId)}
                        aria-label={`Make ${item.member.name} the primary fronter`}
                        title="Make primary"
                      >
                        Make primary
                      </button>
                    )}
                </span>
              ))
            ) : (
              <span className="timeline-name">(unknown member)</span>
            )}
          </div>
          <small>
            {entry.startedAt
              ? `${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)}`
              : 'start time unknown'}
            {entry.endedAt
              ? ` → ${formatDate(entry.endedAt)} · ${formatTime(entry.endedAt)}`
              : ''}
          </small>
          <span className="timeline-duration">
            {entry.ongoing
              ? `Ongoing · ${formatDuration(entry.durationMs)}`
              : formatDuration(entry.durationMs)}
          </span>
          {entry.note && <p className="timeline-note">{entry.note}</p>}
          {entry.approximate && (
            <span className="approx-badge">approximate times</span>
          )}
          {(entry.tags ?? []).length > 0 && (
            <span className="timeline-tags">
              {entry.tags.map((tag) => `#${tag}`).join('  ')}
            </span>
          )}
        </div>
        <div className="timeline-actions">
          <button
            type="button"
            className="icon-button"
            onClick={() => onEdit(entry)}
            aria-label={`Edit front entry for ${names.join(', ') || 'member'}`}
            title="Edit"
          >
            <Icon name="pencil" size={16} />
          </button>
          <button
            type="button"
            className="icon-button danger-action"
            onClick={() => onDelete(entry.id)}
            aria-label={`Delete front entry for ${names.join(', ') || 'member'}`}
            title="Delete"
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      </li>
    );
  }

  return (
    <div className="front-timeline">
      {ongoingGroups.length > 0 && (
        <section className="timeline-day">
          <h3>Ongoing now</h3>
          <ol className="timeline-list">{ongoingGroups.map(renderRow)}</ol>
        </section>
      )}
      {keys.map((key) => {
        const group = dayGroups.get(key);
        const dayLabel =
          key === 'unknown'
            ? 'Unknown date'
            : new Date(`${key}T12:00:00`).toLocaleDateString([], {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
        return (
          <section className="timeline-day" key={key}>
            <h3>{dayLabel}</h3>
            <ol className="timeline-list">{group.map(renderRow)}</ol>
          </section>
        );
      })}
    </div>
  );
}
