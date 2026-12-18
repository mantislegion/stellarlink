import { useState } from "react";
import {
  MAX_SYSTEM_TAG_LENGTH,
  exampleSystemFields,
  fontChoices,
  memberTermPresets,
  normalizeLockSecret,
  pluralizeTerm,
  profileColors,
  systemTermPresets,
  validateLockSecret,
} from "../domain.js";
import { formatDate, formatTime, fileToAvatarDataUrl } from "../helpers.js";
import { Header } from "./Header.jsx";
import { Icon } from "./Icon.jsx";

export function SettingsSection({ id, label, description, count, open, onToggle, children }) {
  const panelId = `settings-panel-${id}`;
  const buttonId = `settings-button-${id}`;
  return (
    <div className={`settings-accordion-item ${open ? "open" : ""}`}>
      <button
        type="button"
        id={buttonId}
        className="settings-accordion-trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="settings-accordion-text">
          <span className="settings-accordion-label">
            {label}
            {typeof count === "number" ? <span className="settings-count">{count}</span> : null}
          </span>
          <small className="settings-accordion-desc">{description}</small>
        </span>
        <span className="settings-accordion-chevron" aria-hidden="true">
          <Icon name="chevronDown" size={18} />
        </span>
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!open}
        className="settings-accordion-panel"
      >
        {open ? children : null}
      </div>
    </div>
  );
}

export function SettingsPanel({
  data,
  deletedMembers,
  undoCount,
  accentHex,
  setAccentHex,
  openSection,
  setOpenSection,
  onUpdateSettings,
  onUpdateSystemProfile,
  onRestoreMember,
  onPermanentlyDeleteArchived,
  onRestoreDeleted,
  onPermanentlyDeleteDeleted,
  onUndo,
  onExport,
  onExportDiagnostics,
  onImport,
  onClear,
  onReplayTour,
  storageBroken,
  lastBackupAt,
  appLockEnabled = false,
  onSetAppPin,
  onVerifyAppPin,
  onClearAppPin,
  onLockNow,
  importInputRef,
  profileTemplates = [],
  onDeleteProfileTemplate,
  onEditProfileTemplate,
  onOpenTemplateEditor,
  systemFields = [],
  onAddSystemField,
  onUpdateSystemField,
  onDeleteSystemField,
}) {
  const toggle = (id) => setOpenSection(openSection === id ? null : id);
  const s = data.settings;
  const memberTerm = s.memberTerm || "member";
  const memberTermPlural = pluralizeTerm(memberTerm, "members");
  const accentValid = /^#[0-9a-f]{6}$/i.test(accentHex);
  const backupAgeLabel = lastBackupAt
    ? `Last backup: ${formatDate(lastBackupAt)} · ${formatTime(lastBackupAt)}`
    : "Last backup: never";
  const [systemAvatarError, setSystemAvatarError] = useState("");
  const [lockPin, setLockPin] = useState("");
  const [lockPinConfirm, setLockPinConfirm] = useState("");
  const [lockCurrentPin, setLockCurrentPin] = useState("");
  const [lockError, setLockError] = useState("");
  const [lockNotice, setLockNotice] = useState("");
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [fieldError, setFieldError] = useState("");

  function submitAppPin(event) {
    event.preventDefault();
    setLockError("");
    setLockNotice("");
    const check = validateLockSecret(lockPin);
    if (!check.valid) {
      setLockError(check.error);
      return;
    }
    if (normalizeLockSecret(lockPin) !== normalizeLockSecret(lockPinConfirm)) {
      setLockError("The PIN or password entries do not match.");
      return;
    }
    onSetAppPin(lockPin);
    setLockPin("");
    setLockPinConfirm("");
    setLockNotice(
      check.kind === "pin"
        ? "App lock is on. Stellarlink will ask for this PIN on launch."
        : "App lock is on. Stellarlink will ask for this password on launch.",
    );
  }

  function removeAppPin(event) {
    event.preventDefault();
    setLockError("");
    setLockNotice("");
    if (onVerifyAppPin(lockCurrentPin)) {
      onClearAppPin();
      setLockCurrentPin("");
      setLockNotice("App lock removed.");
    } else {
      setLockError("Incorrect PIN or password.");
    }
  }

  async function onSystemAvatarFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      setSystemAvatarError("");
      onUpdateSystemProfile({ avatarUrl: dataUrl });
    } catch (caught) {
      setSystemAvatarError(caught.message);
    }
  }

  return (
    <>
      <Header title="Settings" />
      <p className="settings-intro">
        Changes in this panel are saved automatically. Choose a section to open it.
      </p>
      {storageBroken && (
        <div className="contrast-warning" role="alert">
          Local saving failed. Export a backup from Data & backups before you close the app so your
          changes are not lost.
        </div>
      )}
      <div className="settings-accordion">
        <SettingsSection
          id="appearance"
          label="Appearance"
          description="Theme, colors, contrast, and text size."
          open={openSection === "appearance"}
          onToggle={() => toggle("appearance")}
        >
          <div className="settings-card">
            <div className="settings-row">
              <label htmlFor="setting-dark-mode">Dark mode</label>
              <button
                id="setting-dark-mode"
                className={`toggle ${s.darkMode ? "on" : ""}`}
                role="switch"
                aria-checked={s.darkMode}
                aria-label="Dark mode"
                onClick={() => onUpdateSettings((c) => ({ darkMode: !c.darkMode }))}
              >
                <i />
              </button>
            </div>
            <div className="settings-row">
              <span className="settings-text">
                <span>Accent color</span>
                <small className="settings-desc">
                  Used for buttons and highlights. Pick a swatch or enter a hex value like #895bfa.
                </small>
              </span>
              <div className="accent-picker">
                <input
                  type="color"
                  aria-label="Choose accent color"
                  value={s.accent}
                  onChange={(event) => {
                    setAccentHex(event.target.value);
                    onUpdateSettings(() => ({ accent: event.target.value }));
                  }}
                />
                <input
                  type="text"
                  aria-label="Accent color hex value"
                  aria-invalid={accentValid ? undefined : "true"}
                  aria-describedby={accentValid ? undefined : "accent-hex-error"}
                  value={accentHex}
                  maxLength={7}
                  onBlur={() => {
                    if (!accentValid) {
                      setAccentHex(s.accent);
                    }
                  }}
                  onChange={(event) => {
                    const value = event.target.value;
                    setAccentHex(value);
                    if (!/^#[0-9a-f]{6}$/i.test(value)) return;
                    onUpdateSettings(() => ({ accent: value.toLowerCase() }));
                  }}
                />
              </div>
              {!accentValid && (
                <small id="accent-hex-error" className="hex-error" role="alert">
                  Not a valid hex color. Use #rrggbb — your last valid color is still applied.
                </small>
              )}
              <div className="accent-swatches">
                {profileColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={
                      s.accent.toLowerCase() === color ? "accent-swatch selected" : "accent-swatch"
                    }
                    style={{ backgroundColor: color }}
                    aria-label={`Use accent ${color}`}
                    aria-pressed={s.accent.toLowerCase() === color}
                    onClick={() => {
                      setAccentHex(color);
                      onUpdateSettings(() => ({ accent: color }));
                    }}
                  />
                ))}
              </div>
            </div>
            <div className="settings-row">
              <span className="settings-text">
                <span>High contrast</span>
                <small className="settings-desc">
                  Stronger borders, solid surfaces, and brighter text for easier reading.
                </small>
              </span>
              <button
                className={`toggle ${s.highContrast ? "on" : ""}`}
                role="switch"
                aria-checked={s.highContrast}
                aria-label="High contrast"
                onClick={() => onUpdateSettings((c) => ({ highContrast: !c.highContrast }))}
              >
                <i />
              </button>
            </div>
            <div className="settings-row">
              <label htmlFor="global-font-size" className="settings-text">
                <span>Text size</span>
                <small className="settings-desc">
                  Scales text across the app, from 12 px to 24 px.
                </small>
              </label>
              <div className="range-control">
                <input
                  id="global-font-size"
                  type="range"
                  min="12"
                  max="24"
                  step="1"
                  value={s.fontSize}
                  aria-valuetext={`${s.fontSize} pixels`}
                  onChange={(event) =>
                    onUpdateSettings(() => ({
                      fontSize: Number(event.target.value),
                    }))
                  }
                />
                <output htmlFor="global-font-size">{s.fontSize} px</output>
              </div>
            </div>
            <div className="settings-row">
              <label htmlFor="font-choice">Font</label>
              <select
                id="font-choice"
                value={s.fontChoice}
                onChange={(event) => onUpdateSettings(() => ({ fontChoice: event.target.value }))}
              >
                {fontChoices.map((choice) => (
                  <option key={choice} value={choice}>
                    {choice === "system-ui" ? "System UI" : choice.split(",")[0]}
                  </option>
                ))}
              </select>
            </div>
            <div className="settings-row">
              <label htmlFor="custom-greeting">Home greeting</label>
              <input
                id="custom-greeting"
                type="text"
                value={s.customGreeting ?? ""}
                maxLength={60}
                placeholder="Time of day (default)"
                onChange={(event) =>
                  onUpdateSettings(() => ({
                    customGreeting: event.target.value.slice(0, 60),
                  }))
                }
              />
            </div>
            <p className="settings-desc">
              Leave blank for a time-of-day greeting on Home. A custom greeting replaces it.
            </p>
          </div>
        </SettingsSection>

        <SettingsSection
          id="templates"
          label="Profile templates"
          description="Saved looks you can apply to any member profile."
          count={profileTemplates.length}
          open={openSection === "templates"}
          onToggle={() => toggle("templates")}
        >
          <div className="settings-card template-settings-list">
            <p className="settings-desc">
              Templates store the profile card layout, member and icon colors, plus all appearance
              colors and sizing. Apply one from any member&apos;s Appearance panel to keep the same
              theme across profiles.
            </p>
            {profileTemplates.map((template) => (
              <div className="template-settings-row" key={template.id}>
                <span className="template-swatch" aria-hidden="true">
                  <span style={{ backgroundColor: template.color }} />
                  <span style={{ backgroundColor: template.symbolColor }} />
                  <span
                    style={{
                      backgroundColor: template.appearance.surfaceColor,
                    }}
                  />
                  <span style={{ backgroundColor: template.appearance.nameColor }} />
                </span>
                <span className="settings-text">
                  <span>{template.name}</span>
                  <small className="settings-desc">
                    {template.builtIn
                      ? `Built-in · ${template.layout}`
                      : `Custom · ${template.layout}`}
                  </small>
                </span>
                {!template.builtIn && (
                  <span className="template-row-actions">
                    <button
                      type="button"
                      className="pill-button"
                      onClick={() => onEditProfileTemplate?.(template)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="pill-button danger-action"
                      onClick={() => onDeleteProfileTemplate?.(template.id)}
                    >
                      Delete
                    </button>
                  </span>
                )}
              </div>
            ))}
            <div className="template-create-row">
              <span className="settings-text">
                <span>Create a template</span>
                <small className="settings-desc">
                  Build a look visually: layout, colors, and sizing, with a live preview.
                </small>
              </span>
              <button
                type="button"
                className="pill-button"
                onClick={() => onOpenTemplateEditor?.(null)}
              >
                New template
              </button>
            </div>
          </div>
        </SettingsSection>

        <SettingsSection
          id="system"
          label="System profile"
          description="Your system name, avatar, pronouns, and terminology."
          open={openSection === "system"}
          onToggle={() => toggle("system")}
        >
          <div className="settings-card system-settings">
            <label>
              <span>System avatar image link</span>
              <input
                value={
                  data.systemProfile.avatarUrl.startsWith("data:")
                    ? ""
                    : data.systemProfile.avatarUrl
                }
                maxLength={2048}
                onChange={(event) => onUpdateSystemProfile({ avatarUrl: event.target.value })}
                placeholder="https://… or a data: image"
              />
              <small className="muted">
                Shown on Home when set. Choose a local image to store it on this device, or paste an
                image link — links load from the network and do not work offline. Leave empty to use
                the ✦ symbol.
              </small>
            </label>
            <div className="avatar-file-row">
              <label className="file-button">
                Choose system image…
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  aria-label="Choose a system avatar image file"
                  onChange={onSystemAvatarFile}
                />
              </label>
              {systemAvatarError && (
                <small className="hex-error" role="alert">
                  {systemAvatarError}
                </small>
              )}
            </div>
            {data.systemProfile.avatarUrl && (
              <div className="system-avatar-preview">
                <img
                  src={data.systemProfile.avatarUrl}
                  alt={`${data.systemProfile.name || "System"} avatar preview`}
                />
                <button
                  type="button"
                  className="text-button"
                  onClick={() => onUpdateSystemProfile({ avatarUrl: "" })}
                >
                  Remove avatar
                </button>
              </div>
            )}
            <label>
              <span>{s.systemTerm || "system"} name</span>
              <input
                value={data.systemProfile.name}
                maxLength={120}
                onChange={(event) => onUpdateSystemProfile({ name: event.target.value })}
                placeholder="System name"
              />
            </label>
            <label>
              <span>Pronouns</span>
              <input
                value={data.systemProfile.pronouns}
                maxLength={80}
                onChange={(event) => onUpdateSystemProfile({ pronouns: event.target.value })}
                placeholder="they/them"
              />
            </label>
            <label>
              <span>
                System tag ({data.systemProfile.tag.length}/{MAX_SYSTEM_TAG_LENGTH})
              </span>
              <input
                maxLength={MAX_SYSTEM_TAG_LENGTH}
                value={data.systemProfile.tag}
                onChange={(event) =>
                  onUpdateSystemProfile({
                    tag: event.target.value.slice(0, MAX_SYSTEM_TAG_LENGTH),
                  })
                }
                placeholder={`Up to ${MAX_SYSTEM_TAG_LENGTH} characters`}
              />
            </label>
            <label>
              <span>Description</span>
              <textarea
                rows="3"
                maxLength={400}
                value={data.systemProfile.description}
                onChange={(event) => onUpdateSystemProfile({ description: event.target.value })}
                placeholder="A little about your system"
              />
            </label>
            <div className="settings-row">
              <span className="settings-text">
                <span>System color</span>
                <small className="settings-desc">Used for the system symbol on Home.</small>
              </span>
              <div className="accent-picker">
                <input
                  type="color"
                  aria-label="Choose system color"
                  value={data.systemProfile.color}
                  onChange={(event) => onUpdateSystemProfile({ color: event.target.value })}
                />
              </div>
            </div>
            <div className="settings-row terminology-row">
              <label className="settings-text">
                <span>Term for people in your system</span>
                <small className="settings-desc">
                  Used everywhere in the app instead of “member” — for example “alter”, “headmate”,
                  or “part”. Plural forms follow automatically.
                </small>
                <input
                  value={s.memberTerm}
                  maxLength={24}
                  onChange={(event) =>
                    onUpdateSettings(() => ({
                      memberTerm: event.target.value.slice(0, 24),
                    }))
                  }
                />
              </label>
              <div className="terminology-presets">
                {memberTermPresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className={
                      s.memberTerm.toLowerCase() === preset.label
                        ? "pill-button active-tag"
                        : "pill-button"
                    }
                    aria-pressed={s.memberTerm.toLowerCase() === preset.label}
                    onClick={() => onUpdateSettings(() => ({ memberTerm: preset.label }))}
                  >
                    {preset.label}
                    <small> / {preset.plural}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="settings-row terminology-row">
              <label className="settings-text">
                <span>Term for your system</span>
                <small className="settings-desc">
                  Used in the greeting and labels when no system name is set — for example “system”,
                  “collective”, or “constellation”.
                </small>
                <input
                  value={s.systemTerm}
                  maxLength={24}
                  onChange={(event) =>
                    onUpdateSettings(() => ({
                      systemTerm: event.target.value.slice(0, 24),
                    }))
                  }
                />
              </label>
              <div className="terminology-presets">
                {systemTermPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={
                      s.systemTerm.toLowerCase() === preset
                        ? "pill-button active-tag"
                        : "pill-button"
                    }
                    aria-pressed={s.systemTerm.toLowerCase() === preset}
                    onClick={() => onUpdateSettings(() => ({ systemTerm: preset }))}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="settings-card system-fields-settings">
            <div className="section-heading">
              <h3>Custom fields</h3>
              <span className="settings-count">{systemFields.length}</span>
            </div>
            <p className="settings-desc">
              Fields you define here are shared by everyone in your system. A field only appears on
              a profile once you fill in its value.
            </p>
            {systemFields.length === 0 && (
              <div className="system-field-examples">
                <p className="muted">No custom fields yet. Try an example:</p>
                <div className="terminology-presets">
                  {exampleSystemFields.map((example) => (
                    <button
                      key={example.label}
                      type="button"
                      className="pill-button"
                      onClick={() => onAddSystemField?.(example.label)}
                    >
                      + {example.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {systemFields.map((field) => (
              <div className="system-field-row" key={field.id}>
                <label className="system-field-label">
                  <span className="sr-only">Field name</span>
                  <input
                    value={field.label}
                    maxLength={40}
                    aria-label={`Name for ${field.label || "custom"} field`}
                    onChange={(event) =>
                      onUpdateSystemField?.(field.id, {
                        label: event.target.value,
                      })
                    }
                  />
                </label>
                <div className="field-style-controls">
                  <label>
                    <span>Text</span>
                    <input
                      type="color"
                      aria-label={`${field.label || "Field"} text color`}
                      value={field.style.color}
                      onChange={(event) =>
                        onUpdateSystemField?.(field.id, {
                          style: { ...field.style, color: event.target.value },
                        })
                      }
                    />
                  </label>
                  <label>
                    <span>Background</span>
                    <input
                      type="color"
                      aria-label={`${field.label || "Field"} background color`}
                      value={field.style.backgroundColor}
                      onChange={(event) =>
                        onUpdateSystemField?.(field.id, {
                          style: {
                            ...field.style,
                            backgroundColor: event.target.value,
                          },
                        })
                      }
                    />
                  </label>
                  <label>
                    <span>Width</span>
                    <select
                      value={field.style.width}
                      aria-label={`${field.label || "Field"} width`}
                      onChange={(event) =>
                        onUpdateSystemField?.(field.id, {
                          style: { ...field.style, width: event.target.value },
                        })
                      }
                    >
                      <option value="full">Full</option>
                      <option value="half">Half</option>
                    </select>
                  </label>
                </div>
                <button
                  type="button"
                  className="pill-button danger-action"
                  aria-label={`Delete ${field.label || "custom"} field`}
                  onClick={() => onDeleteSystemField?.(field.id)}
                >
                  Delete
                </button>
              </div>
            ))}
            <form
              className="save-template-row"
              onSubmit={(event) => {
                event.preventDefault();
                const label = newFieldLabel.trim();
                if (!label) {
                  setFieldError("Enter a field name.");
                  return;
                }
                try {
                  onAddSystemField?.(label);
                  setNewFieldLabel("");
                  setFieldError("");
                } catch (caught) {
                  setFieldError(caught.message);
                }
              }}
            >
              <label className="save-template-field">
                <span>Add a custom field</span>
                <input
                  value={newFieldLabel}
                  maxLength={40}
                  placeholder="Field name, e.g. Favorite color"
                  onChange={(event) => setNewFieldLabel(event.target.value)}
                />
              </label>
              <button type="submit" className="pill-button">
                Add field
              </button>
            </form>
            {fieldError && (
              <p className="form-error" role="alert">
                {fieldError}
              </p>
            )}
          </div>
        </SettingsSection>

        <SettingsSection
          id="archived"
          label={`Archived ${memberTermPlural}`}
          description={`Restore or permanently delete archived ${memberTermPlural}.`}
          count={data.archivedMembers.length}
          open={openSection === "archived"}
          onToggle={() => toggle("archived")}
        >
          <div className="settings-card archived-members">
            {data.archivedMembers.length === 0 ? (
              <p className="muted">No archived {memberTermPlural}.</p>
            ) : (
              data.archivedMembers.map((member) => (
                <div className="archived-member-row" key={member.id}>
                  <span>
                    <strong>{member.name}</strong>
                    <small>
                      {member.archivedAt ? `Archived ${formatDate(member.archivedAt)}` : "Archived"}
                    </small>
                  </span>
                  <div>
                    <button type="button" onClick={() => onRestoreMember(member.id)}>
                      Restore
                    </button>
                    <button
                      className="danger-action archived-delete"
                      type="button"
                      onClick={() => onPermanentlyDeleteArchived(member.id)}
                    >
                      Delete permanently
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SettingsSection>

        <SettingsSection
          id="deleted"
          label="Recently deleted"
          description={`Restore or permanently delete recently deleted ${memberTermPlural}.`}
          count={deletedMembers.length}
          open={openSection === "deleted"}
          onToggle={() => toggle("deleted")}
        >
          <div className="settings-card archived-members">
            {deletedMembers.length === 0 ? (
              <p className="muted">
                No recently deleted {memberTermPlural}. Deleted {memberTermPlural} keep their
                journal entries until permanently deleted.
              </p>
            ) : (
              deletedMembers.map((member) => (
                <div className="archived-member-row" key={member.id}>
                  <span>
                    <strong>{member.name}</strong>
                    <small>
                      {member.deletedAt
                        ? `Deleted ${formatDate(member.deletedAt)} · ${formatTime(member.deletedAt)}`
                        : "Deleted"}
                    </small>
                  </span>
                  <div>
                    <button type="button" onClick={() => onRestoreDeleted(member.id)}>
                      Restore
                    </button>
                    <button
                      className="danger-action archived-delete"
                      type="button"
                      onClick={() => onPermanentlyDeleteDeleted(member)}
                    >
                      Delete permanently
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SettingsSection>

        <SettingsSection
          id="data"
          label="Data & backups"
          description="Export, import, undo, or clear local data."
          open={openSection === "data"}
          onToggle={() => toggle("data")}
        >
          <p className="settings-note backup-warning">
            Backup privacy: export and import files are plaintext and may contain sensitive member
            names, notes, and journal entries. Anyone with the file can read it — keep backups
            private and only import backups you trust.
          </p>
          <p className="settings-note">{backupAgeLabel}</p>
          <div className="settings-card app-lock-settings">
            <div className="settings-row">
              <span className="settings-text">
                <span>App lock</span>
                <small className="settings-desc">
                  Require a PIN or password on launch. Data itself stays unencrypted on this device
                  — device lock and filesystem protections apply.
                </small>
              </span>
              <span className="settings-lock-state">{appLockEnabled ? "PIN on" : "PIN off"}</span>
            </div>
            {appLockEnabled ? (
              <>
                <form className="settings-row" onSubmit={removeAppPin}>
                  <label className="settings-text">
                    <span>Current PIN or password to remove lock</span>
                    <input
                      type="password"
                      value={lockCurrentPin}
                      onChange={(event) => setLockCurrentPin(event.target.value)}
                      aria-label="Current PIN or password"
                    />
                  </label>
                  <span className="app-lock-actions">
                    <button type="submit" className="pill-button">
                      Remove PIN
                    </button>
                    <button type="button" className="pill-button" onClick={onLockNow}>
                      Lock now
                    </button>
                  </span>
                </form>
              </>
            ) : (
              <form className="settings-row" onSubmit={submitAppPin}>
                <label className="settings-text">
                  <span>New PIN (4–12 digits) or password (6+ characters)</span>
                  <input
                    type="password"
                    value={lockPin}
                    onChange={(event) => setLockPin(event.target.value)}
                    aria-label="New PIN or password"
                  />
                </label>
                <label className="settings-text">
                  <span>Confirm PIN or password</span>
                  <input
                    type="password"
                    value={lockPinConfirm}
                    onChange={(event) => setLockPinConfirm(event.target.value)}
                    aria-label="Confirm PIN or password"
                  />
                </label>
                <button type="submit" className="pill-button">
                  Turn on app lock
                </button>
              </form>
            )}
            {lockError && (
              <p className="form-error" role="alert">
                {lockError}
              </p>
            )}
            {lockNotice && (
              <p className="settings-note" role="status">
                {lockNotice}
              </p>
            )}
          </div>
          <div className="settings-card settings-actions">
            {undoCount > 0 && (
              <button type="button" onClick={onUndo}>
                <Icon name="undo" size={18} />
                <span>
                  <strong>Undo last change</strong>
                  <small>Works until you close or reload the app.</small>
                </span>
              </button>
            )}
            <button type="button" onClick={onExport}>
              <Icon name="download" size={18} />
              <span>
                <strong>Export a backup</strong>
                <small>Saves a plaintext JSON file to your Downloads folder.</small>
              </span>
            </button>
            <button type="button" onClick={onExportDiagnostics}>
              <Icon name="download" size={18} />
              <span>
                <strong>Export diagnostics</strong>
                <small>
                  Counts and settings shape for bug reports — no names, notes, or journal text.
                </small>
              </span>
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              aria-describedby="import-help"
            >
              <Icon name="upload" size={18} />
              <span>
                <strong>Import a backup</strong>
                <small id="import-help">
                  Stellarlink backups and Simply Plural exports. Replaces everything on this device
                  after you confirm.
                </small>
              </span>
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={onImport}
              hidden
              aria-label="Choose a backup file to import"
            />
          </div>
          <div className="settings-card danger-card">
            <p className="danger-card-title">Danger zone</p>
            <button type="button" className="danger-action" onClick={onClear}>
              <Icon name="trash" size={18} />
              <span>
                <strong>Clear local data</strong>
                <small>
                  Deletes {memberTermPlural}, journal entries, and your system profile. Undo works
                  only until you close the app. Your app lock PIN is not cleared.
                </small>
              </span>
            </button>
          </div>
        </SettingsSection>

        <SettingsSection
          id="about"
          label="About & tour"
          description="Version info, privacy, and replay the quick tour."
          open={openSection === "about"}
          onToggle={() => toggle("about")}
        >
          <div className="settings-card version-row">
            <span>Stellarlink · version 1.0</span>
            <small>Offline by design</small>
          </div>
          <div className="settings-card about-card">
            <p>
              <strong>No accounts. No cloud. No analytics.</strong> Everything stays on this device
              and nothing is sent over the network.
            </p>
            <p>
              Backups are plaintext JSON files — anyone who can open one can read it. Keep them
              private.
            </p>
            <p>
              Sync with other apps (such as PluralKit) is intentionally not included. Data is not
              encrypted by the app; your device lock and file permissions protect it.
            </p>
          </div>
          <button type="button" className="inline-link replay-tutorial" onClick={onReplayTour}>
            Take the quick tour
          </button>
        </SettingsSection>
      </div>
    </>
  );
}
