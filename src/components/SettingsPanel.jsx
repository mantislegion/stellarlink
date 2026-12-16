import { useState } from 'react';
import {
  MAX_SYSTEM_TAG_LENGTH,
  fontChoices,
  profileColors,
} from '../domain.js';
import { formatDate, formatTime, fileToAvatarDataUrl } from '../helpers.js';
import { Header } from './Header.jsx';
import { Icon } from './Icon.jsx';

export function SettingsSection({
  id,
  label,
  description,
  count,
  open,
  onToggle,
  children,
}) {
  const panelId = `settings-panel-${id}`;
  const buttonId = `settings-button-${id}`;
  return (
    <div className={`settings-accordion-item ${open ? 'open' : ''}`}>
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
            {typeof count === 'number' ? (
              <span className="settings-count">{count}</span>
            ) : null}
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

const THEME_PRESETS = [
  { name: 'Midnight', darkMode: true, accent: '#895bfa' },
  { name: 'Forest', darkMode: true, accent: '#46b17c' },
  { name: 'Ocean', darkMode: true, accent: '#3f8fd2' },
  { name: 'Sunset', darkMode: true, accent: '#e07a5f' },
  { name: 'Paper', darkMode: false, accent: '#5b439e' },
  { name: 'Meadow', darkMode: false, accent: '#2e7d4f' },
  { name: 'Blush', darkMode: false, accent: '#b23a5e' },
];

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
}) {
  const toggle = (id) => setOpenSection(openSection === id ? null : id);
  const s = data.settings;
  const memberTerm = s.memberTerm || 'member';
  const memberTermPlural = memberTerm.endsWith('s')
    ? memberTerm
    : `${memberTerm}s`;
  const accentValid = /^#[0-9a-f]{6}$/i.test(accentHex);
  const backupAgeLabel = lastBackupAt
    ? `Last backup: ${formatDate(lastBackupAt)} · ${formatTime(lastBackupAt)}`
    : 'Last backup: never';
  const [systemAvatarError, setSystemAvatarError] = useState('');
  const [lockPin, setLockPin] = useState('');
  const [lockPinConfirm, setLockPinConfirm] = useState('');
  const [lockCurrentPin, setLockCurrentPin] = useState('');
  const [lockError, setLockError] = useState('');
  const [lockNotice, setLockNotice] = useState('');

  function submitAppPin(event) {
    event.preventDefault();
    setLockError('');
    setLockNotice('');
    if (!/^\d{4,12}$/.test(lockPin)) {
      setLockError('Enter a PIN of 4 to 12 digits.');
      return;
    }
    if (lockPin !== lockPinConfirm) {
      setLockError('PINs do not match.');
      return;
    }
    onSetAppPin(lockPin);
    setLockPin('');
    setLockPinConfirm('');
    setLockNotice(
      'App lock is on. Stellarlink will ask for this PIN on launch.',
    );
  }

  function removeAppPin(event) {
    event.preventDefault();
    setLockError('');
    setLockNotice('');
    if (onVerifyAppPin(lockCurrentPin)) {
      onClearAppPin();
      setLockCurrentPin('');
      setLockNotice('App lock removed.');
    } else {
      setLockError('Incorrect PIN.');
    }
  }

  async function onSystemAvatarFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      setSystemAvatarError('');
      onUpdateSystemProfile({ avatarUrl: dataUrl });
    } catch (caught) {
      setSystemAvatarError(caught.message);
    }
  }

  return (
    <>
      <Header title="Settings" />
      <p className="settings-intro">
        Changes in this panel are saved automatically. Choose a section to open
        it.
      </p>
      {storageBroken && (
        <div className="contrast-warning" role="alert">
          Local saving failed. Export a backup from Data & backups before you
          close the app so your changes are not lost.
        </div>
      )}
      <div className="settings-accordion">
        <SettingsSection
          id="appearance"
          label="Appearance"
          description="Theme, colors, contrast, and text size."
          open={openSection === 'appearance'}
          onToggle={() => toggle('appearance')}
        >
          <div className="settings-card">
            <div className="settings-row theme-preset-row">
              <span className="settings-text">
                <span>Theme preset</span>
                <small className="settings-desc">
                  A starting point — fine-tune with the controls below.
                </small>
              </span>
              <div className="theme-presets">
                {THEME_PRESETS.map((preset) => {
                  const selected =
                    s.darkMode === preset.darkMode &&
                    s.accent.toLowerCase() === preset.accent;
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      className={
                        selected ? 'theme-preset selected' : 'theme-preset'
                      }
                      aria-pressed={selected}
                      aria-label={`Use ${preset.name} theme preset`}
                      onClick={() => {
                        setAccentHex(preset.accent);
                        onUpdateSettings(() => ({
                          darkMode: preset.darkMode,
                          accent: preset.accent,
                        }));
                      }}
                    >
                      <span
                        className="theme-preset-chip"
                        style={{ backgroundColor: preset.accent }}
                        aria-hidden="true"
                      />
                      {preset.name}
                      <small>{preset.darkMode ? 'Dark' : 'Light'}</small>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="settings-row">
              <label htmlFor="setting-dark-mode">Dark mode</label>
              <button
                id="setting-dark-mode"
                className={`toggle ${s.darkMode ? 'on' : ''}`}
                role="switch"
                aria-checked={s.darkMode}
                aria-label="Dark mode"
                onClick={() =>
                  onUpdateSettings((c) => ({ darkMode: !c.darkMode }))
                }
              >
                <i />
              </button>
            </div>
            <div className="settings-row">
              <span className="settings-text">
                <span>Accent color</span>
                <small className="settings-desc">
                  Used for buttons and highlights. Pick a swatch or enter a hex
                  value like #895bfa.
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
                  aria-invalid={accentValid ? undefined : 'true'}
                  aria-describedby={
                    accentValid ? undefined : 'accent-hex-error'
                  }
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
                  Not a valid hex color. Use #rrggbb — your last valid color is
                  still applied.
                </small>
              )}
              <div className="accent-swatches">
                {profileColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={
                      s.accent.toLowerCase() === color
                        ? 'accent-swatch selected'
                        : 'accent-swatch'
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
                  Stronger borders, solid surfaces, and brighter text for easier
                  reading.
                </small>
              </span>
              <button
                className={`toggle ${s.highContrast ? 'on' : ''}`}
                role="switch"
                aria-checked={s.highContrast}
                aria-label="High contrast"
                onClick={() =>
                  onUpdateSettings((c) => ({ highContrast: !c.highContrast }))
                }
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
                onChange={(event) =>
                  onUpdateSettings(() => ({ fontChoice: event.target.value }))
                }
              >
                {fontChoices.map((choice) => (
                  <option key={choice} value={choice}>
                    {choice === 'system-ui'
                      ? 'System UI'
                      : choice.split(',')[0]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </SettingsSection>

        <SettingsSection
          id="fronting"
          label="Fronting"
          description="Co-fronting and gentle check-in prompts."
          open={openSection === 'fronting'}
          onToggle={() => toggle('fronting')}
        >
          <div className="settings-card">
            <div className="settings-row">
              <span className="settings-text">
                <span>Co-fronting</span>
                <small className="settings-desc">
                  Several people can front at the same time. Use the front bar
                  to start, switch, or end fronting.
                </small>
              </span>
            </div>
            <div className="settings-row">
              <span className="settings-text">
                <span>Check-in prompt</span>
                <small className="settings-desc">
                  Show a gentle check-in prompt on Home after a period without
                  activity (while the app is open).
                </small>
              </span>
              <button
                className={`toggle ${s.checkInReminders ? 'on' : ''}`}
                role="switch"
                aria-checked={s.checkInReminders === true}
                aria-label="Show check-in prompt on Home"
                onClick={() =>
                  onUpdateSettings((c) => ({
                    checkInReminders: !c.checkInReminders,
                  }))
                }
              >
                <i />
              </button>
            </div>
            {s.checkInReminders && (
              <div className="settings-row">
                <label htmlFor="checkin-interval">Remind after</label>
                <select
                  id="checkin-interval"
                  value={s.checkInIntervalHours ?? 24}
                  onChange={(event) =>
                    onUpdateSettings(() => ({
                      checkInIntervalHours: Number(event.target.value),
                    }))
                  }
                >
                  <option value="6">6 hours</option>
                  <option value="12">12 hours</option>
                  <option value="24">24 hours</option>
                  <option value="48">2 days</option>
                  <option value="168">7 days</option>
                </select>
              </div>
            )}
          </div>
        </SettingsSection>

        <SettingsSection
          id="system"
          label="System profile"
          description="Your system name, avatar, pronouns, and terminology."
          open={openSection === 'system'}
          onToggle={() => toggle('system')}
        >
          <div className="settings-card system-settings">
            <label>
              <span>System avatar image link</span>
              <input
                value={
                  data.systemProfile.avatarUrl.startsWith('data:')
                    ? ''
                    : data.systemProfile.avatarUrl
                }
                maxLength={2048}
                onChange={(event) =>
                  onUpdateSystemProfile({ avatarUrl: event.target.value })
                }
                placeholder="https://… or a data: image"
              />
              <small className="muted">
                Shown on Home when set. Choose a local image to store it on this
                device, or paste an image link — links load from the network and
                do not work offline. Leave empty to use the ✦ symbol.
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
                  alt={`${data.systemProfile.name || 'System'} avatar preview`}
                />
                <button
                  type="button"
                  className="text-button"
                  onClick={() => onUpdateSystemProfile({ avatarUrl: '' })}
                >
                  Remove avatar
                </button>
              </div>
            )}
            <label>
              <span>{s.systemTerm || 'system'} name</span>
              <input
                value={data.systemProfile.name}
                maxLength={120}
                onChange={(event) =>
                  onUpdateSystemProfile({ name: event.target.value })
                }
                placeholder="System name"
              />
            </label>
            <label>
              <span>Pronouns</span>
              <input
                value={data.systemProfile.pronouns}
                maxLength={80}
                onChange={(event) =>
                  onUpdateSystemProfile({ pronouns: event.target.value })
                }
                placeholder="they/them"
              />
            </label>
            <label>
              <span>
                System tag ({data.systemProfile.tag.length}/
                {MAX_SYSTEM_TAG_LENGTH})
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
                onChange={(event) =>
                  onUpdateSystemProfile({ description: event.target.value })
                }
                placeholder="A little about your system"
              />
            </label>
            <div className="settings-row">
              <span className="settings-text">
                <span>System color</span>
                <small className="settings-desc">
                  Used for the system symbol on Home.
                </small>
              </span>
              <div className="accent-picker">
                <input
                  type="color"
                  aria-label="Choose system color"
                  value={data.systemProfile.color}
                  onChange={(event) =>
                    onUpdateSystemProfile({ color: event.target.value })
                  }
                />
              </div>
            </div>
            <label>
              <span>Term for people in your system</span>
              <small className="settings-desc">
                Used across the app, such as “member”, “alter”, or “headmate”.
              </small>
              <input
                value={s.memberTerm}
                maxLength={24}
                onChange={(event) =>
                  onUpdateSettings(() => ({
                    memberTerm: event.target.value.slice(0, 24) || 'member',
                  }))
                }
              />
            </label>
            <label>
              <span>Term for your system</span>
              <small className="settings-desc">
                Used in the greeting when no system name is set.
              </small>
              <input
                value={s.systemTerm}
                maxLength={24}
                onChange={(event) =>
                  onUpdateSettings(() => ({
                    systemTerm: event.target.value.slice(0, 24) || 'system',
                  }))
                }
              />
            </label>
          </div>
        </SettingsSection>

        <SettingsSection
          id="archived"
          label={`Archived ${memberTermPlural}`}
          description={`Restore or permanently delete archived ${memberTermPlural}.`}
          count={data.archivedMembers.length}
          open={openSection === 'archived'}
          onToggle={() => toggle('archived')}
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
                      {member.archivedAt
                        ? `Archived ${formatDate(member.archivedAt)}`
                        : 'Archived'}
                    </small>
                  </span>
                  <div>
                    <button
                      type="button"
                      onClick={() => onRestoreMember(member.id)}
                    >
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
          open={openSection === 'deleted'}
          onToggle={() => toggle('deleted')}
        >
          <div className="settings-card archived-members">
            {deletedMembers.length === 0 ? (
              <p className="muted">
                No recently deleted {memberTermPlural}. Deleted{' '}
                {memberTermPlural} keep their journal entries until permanently
                deleted.
              </p>
            ) : (
              deletedMembers.map((member) => (
                <div className="archived-member-row" key={member.id}>
                  <span>
                    <strong>{member.name}</strong>
                    <small>
                      {member.deletedAt
                        ? `Deleted ${formatDate(member.deletedAt)} · ${formatTime(member.deletedAt)}`
                        : 'Deleted'}
                    </small>
                  </span>
                  <div>
                    <button
                      type="button"
                      onClick={() => onRestoreDeleted(member.id)}
                    >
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
          open={openSection === 'data'}
          onToggle={() => toggle('data')}
        >
          <p className="settings-note backup-warning">
            Backup privacy: export and import files are plaintext and may
            contain sensitive member names, notes, and journal entries. Anyone
            with the file can read it — keep backups private and only import
            backups you trust.
          </p>
          <p className="settings-note">{backupAgeLabel}</p>
          <div className="settings-card app-lock-settings">
            <div className="settings-row">
              <span className="settings-text">
                <span>App lock</span>
                <small className="settings-desc">
                  Require a PIN on launch. Data itself stays unencrypted on this
                  device — device lock and filesystem protections apply.
                </small>
              </span>
              <span className="settings-lock-state">
                {appLockEnabled ? 'PIN on' : 'PIN off'}
              </span>
            </div>
            {appLockEnabled ? (
              <>
                <form className="settings-row" onSubmit={removeAppPin}>
                  <label className="settings-text">
                    <span>Current PIN to remove lock</span>
                    <input
                      type="password"
                      inputMode="numeric"
                      value={lockCurrentPin}
                      onChange={(event) =>
                        setLockCurrentPin(event.target.value)
                      }
                      aria-label="Current PIN"
                    />
                  </label>
                  <span className="app-lock-actions">
                    <button type="submit" className="pill-button">
                      Remove PIN
                    </button>
                    <button
                      type="button"
                      className="pill-button"
                      onClick={onLockNow}
                    >
                      Lock now
                    </button>
                  </span>
                </form>
              </>
            ) : (
              <form className="settings-row" onSubmit={submitAppPin}>
                <label className="settings-text">
                  <span>New PIN (4–12 digits)</span>
                  <input
                    type="password"
                    inputMode="numeric"
                    value={lockPin}
                    onChange={(event) => setLockPin(event.target.value)}
                    aria-label="New PIN"
                  />
                </label>
                <label className="settings-text">
                  <span>Confirm PIN</span>
                  <input
                    type="password"
                    inputMode="numeric"
                    value={lockPinConfirm}
                    onChange={(event) => setLockPinConfirm(event.target.value)}
                    aria-label="Confirm PIN"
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
                <small>Choose where to save a plaintext JSON file.</small>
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
                  Stellarlink backups and Simply Plural exports. Replaces
                  everything on this device after you confirm.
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
                  Deletes {memberTermPlural}, journal entries, and your system
                  profile. Undo works only until you close the app.
                </small>
              </span>
            </button>
          </div>
        </SettingsSection>

        <SettingsSection
          id="about"
          label="About & tour"
          description="Version info, privacy, and replay the quick tour."
          open={openSection === 'about'}
          onToggle={() => toggle('about')}
        >
          <div className="settings-card version-row">
            <span>Stellarlink · version 1.0</span>
            <small>Offline by design</small>
          </div>
          <div className="settings-card about-card">
            <p>
              <strong>No accounts. No cloud. No analytics.</strong> Everything
              stays on this device and nothing is sent over the network.
            </p>
            <p>
              Backups are plaintext JSON files — anyone who can open one can
              read it. Keep them private.
            </p>
            <p>
              Sync with other apps (such as PluralKit) is intentionally not
              included. Data is not encrypted by the app; your device lock and
              file permissions protect it.
            </p>
          </div>
          <button
            type="button"
            className="inline-link replay-tutorial"
            onClick={onReplayTour}
          >
            Take the quick tour
          </button>
        </SettingsSection>
      </div>
    </>
  );
}
