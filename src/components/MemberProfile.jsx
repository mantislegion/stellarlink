import { useState } from "react";
import {
  formatDuration,
  getContrastRatio,
  getContrastWarning,
  getRelatedMembers,
} from "../domain.js";
import { formatDate, formatTime } from "../helpers.js";
import { Avatar } from "./Avatar.jsx";
import { Icon } from "./Icon.jsx";
import { MemberNotes } from "./MemberNotes.jsx";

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
  systemFields = [],
  links = [],
  otherMembers = [],
  onAddLink,
  onUpdateLink,
  onRemoveLink,
  onOpenMap,
}) {
  const [newLinkTo, setNewLinkTo] = useState("");
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [linkError, setLinkError] = useState("");
  const [editingLinkId, setEditingLinkId] = useState("");
  const [editingLabel, setEditingLabel] = useState("");
  const [frontTimelineOpen, setFrontTimelineOpen] = useState(true);
  const [frequentlyTogetherOpen, setFrequentlyTogetherOpen] = useState(true);
  const [relationshipsOpen, setRelationshipsOpen] = useState(true);
  const [notesOpen, setNotesOpen] = useState(true);
  const [activityOpen, setActivityOpen] = useState(true);
  if (!member) return null;
  const appearance = member.appearance ?? {
    backgroundColor: "#090812",
    surfaceColor: "#171524",
    textColor: "#eeeaff",
    mutedColor: "#918ba8",
    nameColor: "#eeeaff",
    roleColor: "#918ba8",
    avatarSize: 112,
    nameSize: 21,
    roleSize: 11,
    spacing: 16,
  };
  // System-wide fields show only once this member has a value for them.
  const memberFields = systemFields
    .map((field) => ({
      ...field,
      value: member.fieldValues?.[field.id] ?? "",
    }))
    .filter((field) => field.value.trim() !== "");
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
        ? `${field.label || "Field"} text (${ratio.toFixed(1)}:1)`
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
  const frontingColor = isLight ? "#1d7a4c" : "#48c991";
  const statusColor = isFronting ? frontingColor : isLight ? "#675f80" : "#a8a2c0";
  if (!member) return null;
  return (
    <div
      className={`profile-space profile-layout-page-${member.layout}`}
      style={{
        "--profile-background": appearance.backgroundColor,
        "--profile-surface": appearance.surfaceColor,
        "--profile-text": appearance.textColor,
        "--profile-muted": appearance.mutedColor,
        "--profile-color": member.color,
        "--profile-name-color-value": appearance.nameColor,
        "--profile-role-color-value": appearance.roleColor,
        "--profile-gap": `${appearance.spacing}px`,
        "--profile-avatar-size": `${appearance.avatarSize}px`,
        "--profile-name-size": `${appearance.nameSize}px`,
        "--profile-role-size": `${appearance.roleSize}px`,
      }}
    >
      {contrastWarning && (
        <div className="contrast-warning profile-contrast-warning" role="status">
          {contrastWarning}
        </div>
      )}
      {fieldContrastWarnings.length > 0 && (
        <div className="contrast-warning profile-contrast-warning" role="status">
          {fieldContrastWarnings.join("; ")} may be hard to read.
        </div>
      )}
      <section className={`profile-hero profile-layout-${member.layout}`}>
        <Avatar member={member} size="large" />
        <div className="profile-identity">
          <h2>{member.name}</h2>
          {member.pronouns && <div className="profile-pronouns">{member.pronouns}</div>}
          <p>{member.role}</p>
          {member.birthday && <div className="profile-birthday">{member.birthday}</div>}
        </div>
      </section>
      <section className="status-card">
        <div>
          <small>Status</small>
          <span style={{ color: statusColor }}>
            <i className="status-dot" style={{ background: statusColor, boxShadow: "none" }} />
            {isFronting ? "Fronting" : "Not fronting"}
            {openSession?.startedAt && (
              <small className="front-since">
                since {formatDate(openSession.startedAt)} · {formatTime(openSession.startedAt)}
              </small>
            )}
          </span>
        </div>
        <div>
          <small>Last active</small>
          <span>
            {stats?.lastInteractionAt
              ? `${formatDate(stats.lastInteractionAt)} · ${formatTime(stats.lastInteractionAt)}`
              : "No activity yet"}
          </span>
        </div>
      </section>
      {stats && (
        <section className={`content-section ${activityOpen ? "open" : ""}`}>
          <button
            type="button"
            className="collapsible-trigger"
            aria-expanded={activityOpen}
            onClick={() => setActivityOpen((v) => !v)}
          >
            <h2>Activity</h2>
            <span className="muted">
              {stats.frontingSessionCount > 0
                ? `${stats.frontingSessionCount} fronting session${stats.frontingSessionCount !== 1 ? "s" : ""}`
                : "no fronting yet"}
            </span>
            <Icon
              name="chevronDown"
              size={18}
              className={activityOpen ? "collapse-chevron open" : "collapse-chevron"}
            />
          </button>
          {activityOpen && (
            <div className="collapsible-body">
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
                      : "—"}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
      {recent.length > 0 && (
        <section className={`content-section ${frontTimelineOpen ? "open" : ""}`}>
          <button
            type="button"
            className="collapsible-trigger"
            aria-expanded={frontTimelineOpen}
            onClick={() => setFrontTimelineOpen((v) => !v)}
          >
            <h2>Front timeline</h2>
            <span className="muted">{recent.length} entries</span>
            <Icon
              name="chevronDown"
              size={18}
              className={frontTimelineOpen ? "collapse-chevron open" : "collapse-chevron"}
            />
          </button>
          {frontTimelineOpen && (
            <div className="collapsible-body front-timeline">
              <ol className="timeline-list">
                {recent.map((entry) => (
                  <li
                    key={entry.id}
                    className={entry.ongoing ? "timeline-item ongoing" : "timeline-item"}
                    style={{ "--member-color": member.color }}
                  >
                    <span className="timeline-rail" aria-hidden="true" />
                    <div className="timeline-body">
                      {member.pronouns && (
                        <span className="timeline-pronouns">{member.pronouns}</span>
                      )}
                      <small>
                        {entry.startedAt
                          ? `${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)}`
                          : "start time unknown"}
                        {entry.endedAt
                          ? ` → ${formatDate(entry.endedAt)} · ${formatTime(entry.endedAt)}`
                          : ""}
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
          )}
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
                  className={`profile-field profile-field-${style.width ?? "full"}`}
                  key={field.id}
                  style={{
                    color: style.color,
                    backgroundColor: style.backgroundColor,
                    fontSize: `${style.fontSize ?? 14}px`,
                    minHeight: `${style.minHeight ?? 64}px`,
                  }}
                >
                  <small>{field.label}</small>
                  <span>{field.value || "—"}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className={`content-section ${frequentlyTogetherOpen ? "open" : ""}`}>
          <button
            type="button"
            className="collapsible-trigger"
            aria-expanded={frequentlyTogetherOpen}
            onClick={() => setFrequentlyTogetherOpen((v) => !v)}
          >
            <h2>Frequently together</h2>
            <span className="muted">{related.length} members</span>
            <Icon
              name="chevronDown"
              size={18}
              className={frequentlyTogetherOpen ? "collapse-chevron open" : "collapse-chevron"}
            />
          </button>
          {frequentlyTogetherOpen && (
            <div className="collapsible-body pinned-chips">
              {related.map((entry) => {
                const parts = [];
                if (entry.journalCount > 0) {
                  parts.push(
                    `${entry.journalCount} ${
                      entry.journalCount === 1 ? "entry" : "entries"
                    } together`,
                  );
                }
                if (entry.frontingCount > 0) {
                  parts.push(
                    `${entry.frontingCount} co-front${entry.frontingCount === 1 ? "" : "s"}`,
                  );
                }
                if (entry.monthly && parts.length === 0) {
                  parts.push("fronts together this month");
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
                      style={{ "--member-color": entry.member.color }}
                      aria-hidden="true"
                    />
                    <span className="related-name">{entry.member.name}</span>
                    {parts.length > 0 && <small>{parts.join(" · ")}</small>}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
      <section
        className={`content-section member-relationships ${relationshipsOpen ? "open" : ""}`}
      >
        <button
          type="button"
          className="collapsible-trigger"
          aria-expanded={relationshipsOpen}
          onClick={() => setRelationshipsOpen((value) => !value)}
        >
          <h2>Relationships</h2>
          <span className="muted">
            {links.length > 0
              ? `${links.length} ${links.length === 1 ? "relationship" : "relationships"}`
              : "no relationships yet"}
          </span>
          <Icon
            name="chevronDown"
            size={18}
            className={relationshipsOpen ? "collapse-chevron open" : "collapse-chevron"}
          />
        </button>
        {onOpenMap && (
          <button type="button" className="inline-link relationship-map-link" onClick={onOpenMap}>
            Open map
          </button>
        )}
        {relationshipsOpen && (
          <div className="collapsible-body">
            {links.length === 0 ? (
              <p className="muted">
                No relationships yet. Add one to describe how {member.name} relates to another
                member.
              </p>
            ) : (
              <ul className="relationship-list">
                {links.map((link) => (
                  <li
                    key={link.id}
                    className="relationship-row"
                    style={{ "--member-color": link.other.color }}
                  >
                    <button
                      type="button"
                      className="relationship-member"
                      onClick={() => onOpenMember(link.otherId)}
                    >
                      <Avatar member={link.other} />
                      <span>
                        <strong>{link.other.name}</strong>
                        {editingLinkId !== link.id && (
                          <small>{link.label || "No description"}</small>
                        )}
                      </span>
                    </button>
                    {editingLinkId === link.id ? (
                      <span className="relationship-edit">
                        <input
                          aria-label="Relationship description"
                          value={editingLabel}
                          maxLength={40}
                          onChange={(event) => setEditingLabel(event.target.value)}
                        />
                        <button
                          type="button"
                          className="pill-button"
                          onClick={() => {
                            onUpdateLink?.(link.id, editingLabel);
                            setEditingLinkId("");
                            setEditingLabel("");
                          }}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => setEditingLinkId("")}
                        >
                          Cancel
                        </button>
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
      <section className="content-section actions-section">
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
          <button className="pill-button" aria-pressed={member.pinned === true} onClick={onPinned}>
            <Icon name="pin" size={16} />
            {member.pinned ? "Pinned" : "Pin"}
          </button>
          {onExportMember && (
            <>
              <button className="pill-button" onClick={() => onExportMember(member, "image")}>
                <Icon name="download" size={16} /> Member card (PNG)
              </button>
              <button className="pill-button" onClick={() => onExportMember(member, "text")}>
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
      {notesOpen && (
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
      )}
    </div>
  );
}
