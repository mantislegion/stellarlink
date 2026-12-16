import {
  formatDuration,
  getContrastRatio,
  getContrastWarning,
  getMonthlyFronting,
  getRelatedMembers,
} from '../domain.js';
import { formatDate, formatTime } from '../helpers.js';
import { Avatar } from './Avatar.jsx';
import { Icon } from './Icon.jsx';
import { MemberNotes } from './MemberNotes.jsx';

export function MemberProfile({
  member,
  data,
  stats,
  isFronting,
  openSession,
  timeline,
  frontingCount,
  notesStatus,
  now,
  isLight,
  highContrast,
  onNotesEditing,
  onSaveNotes,
  onEdit,
  onEditAppearance,
  onToggleFront,
  onEndAll,
  onPinned,
  onArchive,
  onDelete,
  onViewTimeline,
  onViewJournal,
  onOpenMember,
  onExportMember,
}) {
  const appearance = member.appearance ?? {
    backgroundColor: '#090812',
    surfaceColor: '#171524',
    textColor: '#eeeaff',
    mutedColor: '#918ba8',
    nameColor: '#eeeaff',
    roleColor: '#918ba8',
    avatarSize: 112,
    nameSize: 21,
    roleSize: 11,
    spacing: 16,
  };
  const memberFields = Array.isArray(member.fields) ? member.fields : [];
  const contrastWarning = highContrast
    ? null
    : getContrastWarning(
        appearance.backgroundColor,
        appearance.textColor,
        appearance.mutedColor,
        appearance.surfaceColor,
        appearance.nameColor,
        appearance.roleColor,
      );
  const fieldContrastWarnings = memberFields
    .map((field) => {
      const style = field?.style ?? {};
      const ratio = getContrastRatio(style.color, style.backgroundColor);
      return ratio !== null && ratio < 4.5
        ? `${field.label || 'Field'} text (${ratio.toFixed(1)}:1)`
        : null;
    })
    .filter(Boolean);
  const relatedById = new Map();
  for (const entry of getRelatedMembers(data, member.id)) {
    relatedById.set(entry.memberId, entry);
  }
  for (const item of getMonthlyFronting(data, now)) {
    const other = item.member;
    if (other.id !== member.id && !relatedById.has(other.id)) {
      relatedById.set(other.id, {
        member: other,
        memberId: other.id,
        journalCount: 0,
        frontingCount: 0,
        monthly: true,
      });
    }
  }
  const related = [...relatedById.values()];
  const recent = [...timeline].reverse().slice(0, 5);
  const frontingColor = isLight ? '#1d7a4c' : '#48c991';
  const statusColor = isFronting
    ? frontingColor
    : isLight
      ? '#675f80'
      : '#a8a2c0';
  return (
    <div
      className={`profile-space profile-layout-page-${member.layout}`}
      style={{
        '--profile-background': appearance.backgroundColor,
        '--profile-surface': appearance.surfaceColor,
        '--profile-text': appearance.textColor,
        '--profile-muted': appearance.mutedColor,
        '--profile-color': member.color,
        '--profile-name-color-value': appearance.nameColor,
        '--profile-role-color-value': appearance.roleColor,
        '--profile-gap': `${appearance.spacing}px`,
        '--profile-avatar-size': `${appearance.avatarSize}px`,
        '--profile-name-size': `${appearance.nameSize}px`,
        '--profile-role-size': `${appearance.roleSize}px`,
      }}
    >
      {contrastWarning && (
        <div
          className="contrast-warning profile-contrast-warning"
          role="status"
        >
          {contrastWarning}
        </div>
      )}
      {fieldContrastWarnings.length > 0 && (
        <div
          className="contrast-warning profile-contrast-warning"
          role="status"
        >
          {fieldContrastWarnings.join('; ')} may be hard to read.
        </div>
      )}
      <section className={`profile-hero profile-layout-${member.layout}`}>
        <Avatar member={member} size="large" />
        <div className="profile-identity">
          <h2>{member.name}</h2>
          {member.pronouns && (
            <div className="profile-pronouns">{member.pronouns}</div>
          )}
          <p>{member.role}</p>
          {member.birthday && (
            <div className="profile-birthday">{member.birthday}</div>
          )}
          {(member.status || member.mood || member.energy) && (
            <div className="profile-mood-status">
              {member.status && (
                <span className="profile-status-line">{member.status}</span>
              )}
              {member.mood && <span className="mood-badge">{member.mood}</span>}
              {member.energy && (
                <span className="mood-badge">Energy: {member.energy}</span>
              )}
            </div>
          )}
        </div>
      </section>
      <section className="status-card">
        <div>
          <small>Status</small>
          <span style={{ color: statusColor }}>
            <i
              className="status-dot"
              style={{ background: statusColor, boxShadow: 'none' }}
            />
            {isFronting ? 'Fronting' : 'Not fronting'}
            {openSession?.startedAt && (
              <small className="front-since">
                since {formatDate(openSession.startedAt)} ·{' '}
                {formatTime(openSession.startedAt)}
              </small>
            )}
          </span>
        </div>
        <div>
          <small>Last active</small>
          <span>
            {stats?.lastInteractionAt
              ? `${formatDate(stats.lastInteractionAt)} · ${formatTime(stats.lastInteractionAt)}`
              : 'No activity yet'}
          </span>
        </div>
      </section>
      {stats && (
        <section className="content-section">
          <h2>Activity</h2>
          <div className="stats-grid">
            <div>
              <small>Front entries</small>
              <strong>{stats.frontingSessionCount}</strong>
            </div>
            <div>
              <small>Time fronting</small>
              <strong>{formatDuration(stats.frontingTotalMs)}</strong>
            </div>
            <div>
              <small>Journal entries</small>
              <strong>{stats.journalCount}</strong>
            </div>
            <div>
              <small>First interaction</small>
              <span>
                {stats.firstInteractionAt
                  ? `${formatDate(stats.firstInteractionAt)} · ${formatTime(stats.firstInteractionAt)}`
                  : '—'}
              </span>
            </div>
          </div>
        </section>
      )}
      {recent.length > 0 && (
        <section className="content-section">
          <div className="section-heading">
            <h2>Front timeline</h2>
            <button
              type="button"
              className="inline-link"
              onClick={onViewTimeline}
            >
              View all
            </button>
          </div>
          <div className="front-timeline">
            <ol className="timeline-list">
              {recent.map((entry) => (
                <li
                  key={entry.id}
                  className={
                    entry.ongoing ? 'timeline-item ongoing' : 'timeline-item'
                  }
                  style={{ '--member-color': member.color }}
                >
                  <span className="timeline-rail" aria-hidden="true" />
                  <div className="timeline-body">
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
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      {memberFields.length > 0 && (
        <section className="content-section">
          <h2>Profile fields</h2>
          <div className="profile-fields">
            {memberFields.map((field) => {
              const style = field?.style ?? {};
              return (
              <div
                className={`profile-field profile-field-${style.width ?? 'full'}`}
                key={field.id}
                style={{
                  color: style.color,
                  backgroundColor: style.backgroundColor,
                  fontSize: `${style.fontSize ?? 14}px`,
                  minHeight: `${style.minHeight ?? 64}px`,
                }}
              >
                <small>{field.label}</small>
                <span>{field.value || '—'}</span>
              </div>
              );
            })}
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className="content-section">
          <h2>Frequently together</h2>
          <div className="pinned-chips">
            {related.map((entry) => {
              const parts = [];
              if (entry.journalCount > 0) {
                parts.push(
                  `${entry.journalCount} ${
                    entry.journalCount === 1 ? 'entry' : 'entries'
                  } together`,
                );
              }
              if (entry.frontingCount > 0) {
                parts.push(
                  `${entry.frontingCount} co-front${
                    entry.frontingCount === 1 ? '' : 's'
                  }`,
                );
              }
              if (entry.monthly && parts.length === 0) {
                parts.push('fronts together this month');
              }
              return (
                <button
                  key={entry.memberId}
                  type="button"
                  className="related-member"
                  onClick={() => onOpenMember(entry.memberId)}
                >
                  <span
                    className="author-dot"
                    style={{ '--member-color': entry.member.color }}
                    aria-hidden="true"
                  />
                  <span className="related-name">{entry.member.name}</span>
                  {parts.length > 0 && <small>{parts.join(' · ')}</small>}
                </button>
              );
            })}
          </div>
        </section>
      )}
      <section className="content-section notes-section">
        <h2>Notes</h2>
        <MemberNotes
          key={member.id}
          member={member}
          status={notesStatus}
          onEditing={onNotesEditing}
          onSaveNotes={onSaveNotes}
        />
      </section>
      <section className="content-section">
        <h2>Actions</h2>
        <div className="profile-actions">
          <button className="pill-button" onClick={onEdit}>
            <Icon name="pencil" size={16} /> Edit profile
          </button>
          {onEditAppearance && (
            <button className="pill-button" onClick={onEditAppearance}>
              <Icon name="settings" size={16} /> Appearance
            </button>
          )}
          <button className="pill-button" onClick={onViewJournal}>
            <Icon name="journal" size={16} /> View journal
          </button>
          <button
            className="pill-button"
            aria-pressed={member.pinned === true}
            onClick={onPinned}
          >
            <Icon name="pin" size={16} />
            {member.pinned ? 'Pinned' : 'Pin'}
          </button>
          {onExportMember && (
            <>
              <button
                className="pill-button"
                onClick={() => onExportMember(member, 'image')}
              >
                <Icon name="download" size={16} /> Member card (PNG)
              </button>
              <button
                className="pill-button"
                onClick={() => onExportMember(member, 'text')}
              >
                <Icon name="download" size={16} /> Member card (text)
              </button>
            </>
          )}
          {isFronting ? (
            <>
              <button className="pill-button" onClick={onToggleFront}>
                <Icon name="stop" size={16} /> Stop fronting
              </button>
              {frontingCount > 1 && (
                <button className="pill-button" onClick={onEndAll}>
                  End all fronting
                </button>
              )}
            </>
          ) : (
            <button className="pill-button" onClick={onToggleFront}>
              <Icon name="play" size={16} /> Start fronting
            </button>
          )}
        </div>
      </section>
      <section className="content-section danger-zone-section">
        <h2>Danger zone</h2>
        <div className="profile-actions">
          <button className="pill-button" onClick={onArchive}>
            Archive
          </button>
          <button className="pill-button danger-action" onClick={onDelete}>
            Delete
          </button>
        </div>
      </section>
    </div>
  );
}
