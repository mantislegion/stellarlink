import { useState } from 'react';
import {
  createProfileField,
  getContrastRatio,
  getContrastWarning,
  profileLayouts,
} from '../domain.js';
import { fileToAvatarDataUrl } from '../helpers.js';
import { Avatar } from './Avatar.jsx';
import { ColorField } from './ColorInputs.jsx';
import { useModalDialog } from './ConfirmDialog.jsx';
import { Icon } from './Icon.jsx';

export function ProfilePreview({
  name,
  pronouns,
  role,
  color,
  appearance,
  layout = 'centered',
}) {
  const previewAppearance = appearance ?? {};
  const avatarSize = Math.max(
    28,
    Math.min(previewAppearance.avatarSize ?? 48, 72),
  );
  return (
    <div
      className={`profile-preview profile-preview-${layout}`}
      style={{
        backgroundColor:
          layout === 'canvas'
            ? previewAppearance.surfaceColor
            : previewAppearance.backgroundColor,
        borderColor: color,
        color: previewAppearance.textColor,
        borderRadius: 16,
      }}
    >
      {layout === 'banner' && (
        <div
          className="preview-banner-color"
          style={{
            background: `linear-gradient(180deg, ${color} 0%, ${previewAppearance.surfaceColor} 100%)`,
          }}
          aria-hidden="true"
        />
      )}
      <div className="preview-hero-head">
        <div
          className="avatar avatar-large"
          style={{
            width: avatarSize,
            height: avatarSize,
            backgroundColor: color,
            fontSize: avatarSize * 0.52,
            borderColor: previewAppearance.surfaceColor,
          }}
          aria-hidden="true"
        >
          ✦
        </div>
        <div className="preview-identity">
          <h2
            style={{
              color: previewAppearance.nameColor,
              fontSize: Math.min(previewAppearance.nameSize ?? 21, 28),
            }}
          >
            {name || 'Name'}
          </h2>
          {pronouns && (
            <p
              className="preview-pronouns"
              style={{ color: previewAppearance.roleColor }}
            >
              {pronouns}
            </p>
          )}
          <p
            className="preview-role"
            style={{
              color: previewAppearance.roleColor,
              fontSize: Math.min(previewAppearance.roleSize ?? 12, 16),
            }}
          >
            {role || 'role'}
          </p>
        </div>
      </div>
      <div
        className="preview-card"
        style={{
          backgroundColor: previewAppearance.surfaceColor,
          borderColor: color,
        }}
      >
        <span style={{ color: previewAppearance.textColor }}>
          Cards use the card background and body text color.
        </span>
      </div>
    </div>
  );
}

const profileAppearanceColorFields = [
  ['Profile background', 'backgroundColor'],
  ['Card background', 'surfaceColor'],
  ['Body text', 'textColor'],
  ['Secondary text', 'mutedColor'],
  ['Name', 'nameColor'],
  ['Role', 'roleColor'],
];

const profileAppearanceRangeFields = [
  ['Avatar size', 'avatarSize', 48, 240],
  ['Name size', 'nameSize', 12, 48],
  ['Role size', 'roleSize', 8, 32],
  ['Section spacing', 'spacing', 0, 48],
];

export function ProfileAppearanceFields({
  appearance,
  onAppearanceChange,
  layout,
  onLayoutChange,
}) {
  return (
    <>
      <div className="editor-section">
        <h3>Appearance colors</h3>
        <div className="profile-appearance-editor">
          {profileAppearanceColorFields.map(([label, key]) => (
            <ColorField
              key={key}
              label={label}
              id={`appearance-${key}`}
              value={appearance[key]}
              onChange={(value) => onAppearanceChange(key, value)}
            />
          ))}
        </div>
      </div>
      <div className="editor-section">
        <h3>Appearance</h3>
        <div className="profile-appearance-editor">
          {profileAppearanceRangeFields.map(([label, key, min, max]) => (
            <div className="profile-range-control" key={key}>
              <label htmlFor={`appearance-range-${key}`}>{label}</label>
              <input
                id={`appearance-range-${key}`}
                type="range"
                min={min}
                max={max}
                value={appearance[key]}
                aria-valuetext={`${label} ${appearance[key]} pixels`}
                onChange={(event) =>
                  onAppearanceChange(key, Number(event.target.value))
                }
              />
              <output htmlFor={`appearance-range-${key}`}>
                {appearance[key]} px
              </output>
            </div>
          ))}
        </div>
      </div>
      <fieldset className="layout-picker">
        <legend>Profile layout</legend>
        {profileLayouts.map((option) => (
          <label key={option} className={layout === option ? 'selected' : ''}>
            <input
              type="radio"
              name="profile-layout"
              value={option}
              checked={layout === option}
              onChange={(event) => onLayoutChange(event.target.value)}
            />
            {option.charAt(0).toUpperCase() + option.slice(1)}
          </label>
        ))}
      </fieldset>
    </>
  );
}

const defaultAppearanceColors = {
  backgroundColor: '#090812',
  surfaceColor: '#171524',
  textColor: '#eeeaff',
  mutedColor: '#918ba8',
  nameColor: '#eeeaff',
  roleColor: '#918ba8',
};

export function ProfileModal({ member, onClose, onSave }) {
  const [name, setName] = useState(member.name);
  const [role, setRole] = useState(member.role);
  const [pronouns, setPronouns] = useState(member.pronouns ?? '');
  const [birthday, setBirthday] = useState(member.birthday ?? '');
  const [status, setStatus] = useState(member.status ?? '');
  const [mood, setMood] = useState(member.mood ?? '');
  const [energy, setEnergy] = useState(member.energy ?? '');
  const [avatarUrl, setAvatarUrl] = useState(member.avatarUrl ?? '');
  const [color, setColor] = useState(member.color);
  const [symbolColor, setSymbolColor] = useState(member.symbolColor);
  const [layout, setLayout] = useState(member.layout);
  const [appearance, setAppearance] = useState(member.appearance);
  const [fields, setFields] = useState(member.fields);
  const [error, setError] = useState('');
  const contrastWarning = getContrastWarning(
    appearance.backgroundColor,
    appearance.textColor,
    appearance.mutedColor,
    appearance.surfaceColor,
    appearance.nameColor,
    appearance.roleColor,
  );
  const fieldContrastWarnings = fields
    .map((field) => {
      const ratio = getContrastRatio(
        field.style.color,
        field.style.backgroundColor,
      );
      return ratio !== null && ratio < 4.5
        ? `${field.label || 'Field'} text (${ratio.toFixed(1)}:1)`
        : null;
    })
    .filter(Boolean);
  const symbolRatio = getContrastRatio(symbolColor, color);
  const extraContrastWarnings = [
    ...fieldContrastWarnings,
    ...(symbolRatio !== null && symbolRatio < 3
      ? [
          `Symbol color on profile color (${symbolRatio.toFixed(1)}:1, hard to read)`,
        ]
      : []),
  ];
  const dirty =
    name !== member.name ||
    role !== member.role ||
    pronouns !== (member.pronouns ?? '') ||
    birthday !== (member.birthday ?? '') ||
    status !== (member.status ?? '') ||
    mood !== (member.mood ?? '') ||
    energy !== (member.energy ?? '') ||
    avatarUrl !== (member.avatarUrl ?? '') ||
    color !== member.color ||
    symbolColor !== member.symbolColor ||
    layout !== member.layout ||
    JSON.stringify(appearance) !== JSON.stringify(member.appearance) ||
    JSON.stringify(fields) !== JSON.stringify(member.fields);
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);

  function resetColors() {
    setColor('#895bfa');
    setSymbolColor('#895bfa');
    setAppearance((current) => ({
      ...current,
      ...defaultAppearanceColors,
    }));
  }

  function submit(event) {
    event.preventDefault();
    try {
      if (!name.trim()) throw new Error('Enter a name.');
      onSave({
        name: name.trim(),
        role: role.trim() || 'member',
        pronouns: pronouns.trim(),
        birthday: birthday.trim(),
        status: status.trim(),
        mood: mood.trim(),
        energy: energy.trim(),
        avatarUrl: avatarUrl.trim(),
        color,
        symbolColor,
        layout,
        appearance,
        fields,
      });
    } catch (caught) {
      setError(caught.message);
    }
  }

  async function onAvatarFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      setAvatarUrl(dataUrl);
      setError('');
    } catch (caught) {
      setError(caught.message);
    }
  }

  function updateField(fieldId, updates) {
    setFields((current) =>
      current.map((field) =>
        field.id === fieldId ? { ...field, ...updates } : field,
      ),
    );
  }

  function moveField(index, direction) {
    setFields((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[target]] = [
        reordered[target],
        reordered[index],
      ];
      return reordered;
    });
  }

  function addField() {
    setFields((current) => [...current, createProfileField('New field')]);
    setError('');
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <form
        className="modal-card profile-editor"
        onSubmit={submit}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
      >
        <div className="modal-heading">
          <div className="modal-title-group">
            <h2 id="profile-dialog-title">Edit profile</h2>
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
        {contrastWarning && (
          <div className="contrast-warning" role="alert">
            {contrastWarning}
          </div>
        )}
        {extraContrastWarnings.length > 0 && (
          <div className="contrast-warning" role="alert">
            {extraContrastWarnings.join('; ')} may be hard to read.
          </div>
        )}
        <div className="reset-colors-row">
          <button type="button" className="text-button" onClick={resetColors}>
            Reset colors
          </button>
        </div>
        <ProfilePreview
          name={name}
          pronouns={pronouns}
          role={role}
          color={color}
          appearance={appearance}
          layout={layout}
        />
        <section className="editor-section">
          <h3>Basics</h3>
          <label>
            <span>Name</span>
            <input
              data-autofocus="true"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label>
            <span>Role</span>
            <input
              value={role}
              onChange={(event) => setRole(event.target.value)}
            />
          </label>
          <label>
            <span>Pronouns</span>
            <input
              value={pronouns}
              onChange={(event) => setPronouns(event.target.value)}
              placeholder="e.g. they/them"
            />
          </label>
          <label>
            <span>Birthday</span>
            <input
              type="date"
              value={birthday}
              onChange={(event) => setBirthday(event.target.value)}
            />
          </label>
          <label>
            <span>Status</span>
            <input
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              maxLength={80}
              placeholder="e.g. resting, at work, overwhelmed"
            />
          </label>
          <label>
            <span>Mood</span>
            <input
              value={mood}
              onChange={(event) => setMood(event.target.value)}
              maxLength={16}
              placeholder="Short mood word or emoji"
            />
          </label>
          <label>
            <span>Energy</span>
            <input
              value={energy}
              onChange={(event) => setEnergy(event.target.value)}
              maxLength={24}
              placeholder="e.g. low, steady, wired"
            />
          </label>
        </section>
        <section className="editor-section">
          <h3>Avatar</h3>
          <div className="avatar-editor-row">
            <Avatar
              member={{ ...member, color, symbolColor, avatarUrl }}
              size="large"
            />
            <div className="avatar-editor-actions">
              <label className="file-button">
                Choose local image…
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  aria-label={`Choose an avatar image for ${name || 'member'}`}
                  onChange={onAvatarFile}
                />
              </label>
              {avatarUrl && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setAvatarUrl('')}
                >
                  Remove image
                </button>
              )}
            </div>
          </div>
          <label>
            <span>Or paste an image link</span>
            <input
              value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
              maxLength={2048}
              onChange={(event) => setAvatarUrl(event.target.value)}
              placeholder="https://…"
            />
            <small className="muted">
              Local images are stored on this device and work offline. Image
              links load from the network.
            </small>
          </label>
        </section>
        <section className="editor-section">
          <h3>Colors</h3>
          <ColorField
            id="profile-color"
            label="Member color"
            value={color}
            onChange={setColor}
          />
          <ColorField
            id="profile-symbol-color"
            label="Symbol color"
            value={symbolColor}
            onChange={setSymbolColor}
          />
        </section>
        <ProfileAppearanceFields
          appearance={appearance}
          onAppearanceChange={(key, value) =>
            setAppearance((current) => ({ ...current, [key]: value }))
          }
          layout={layout}
          onLayoutChange={setLayout}
        />
        <section className="editor-section custom-fields-editor">
          <div className="section-heading">
            <span>Custom fields</span>
            <button type="button" className="inline-link" onClick={addField}>
              Add field +
            </button>
          </div>
          {fields.map((field, index) => (
            <div className="custom-field-editor" key={field.id}>
              <div className="custom-field-main">
                <input
                  aria-label="Field name"
                  value={field.label}
                  onChange={(event) =>
                    updateField(field.id, { label: event.target.value })
                  }
                />
                <input
                  aria-label={`${field.label || 'Custom'} field value`}
                  value={field.value}
                  onChange={(event) =>
                    updateField(field.id, { value: event.target.value })
                  }
                  placeholder="Value"
                />
                <div className="field-order-controls">
                  <button
                    type="button"
                    aria-label={`Move ${field.label} up`}
                    title={`Move ${field.label} up`}
                    disabled={index === 0}
                    onClick={() => moveField(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${field.label} down`}
                    title={`Move ${field.label} down`}
                    disabled={index === fields.length - 1}
                    onClick={() => moveField(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="remove-field"
                    aria-label={`Remove ${field.label} field`}
                    title={`Remove ${field.label} field`}
                    onClick={() =>
                      setFields((current) =>
                        current.filter((item) => item.id !== field.id),
                      )
                    }
                  >
                    ×
                  </button>
                </div>
              </div>
              <div className="field-style-controls">
                <label>
                  <span>Text</span>
                  <input
                    type="color"
                    aria-label={`${field.label || 'Field'} text color`}
                    value={field.style.color}
                    onChange={(event) =>
                      updateField(field.id, {
                        style: { ...field.style, color: event.target.value },
                      })
                    }
                  />
                </label>
                <label>
                  <span>Background</span>
                  <input
                    type="color"
                    aria-label={`${field.label || 'Field'} background color`}
                    value={field.style.backgroundColor}
                    onChange={(event) =>
                      updateField(field.id, {
                        style: {
                          ...field.style,
                          backgroundColor: event.target.value,
                        },
                      })
                    }
                  />
                </label>
                <label>
                  <span>Font size</span>
                  <input
                    type="range"
                    min="10"
                    max="48"
                    value={field.style.fontSize}
                    aria-label={`${field.label || 'Field'} font size`}
                    aria-valuetext={`${field.style.fontSize} pixels`}
                    onChange={(event) =>
                      updateField(field.id, {
                        style: {
                          ...field.style,
                          fontSize: Number(event.target.value),
                        },
                      })
                    }
                  />
                  <output>{field.style.fontSize} px</output>
                </label>
                <label>
                  <span>Height</span>
                  <input
                    type="range"
                    min="48"
                    max="500"
                    value={field.style.minHeight}
                    aria-label={`${field.label || 'Field'} minimum height`}
                    aria-valuetext={`${field.style.minHeight} pixels`}
                    onChange={(event) =>
                      updateField(field.id, {
                        style: {
                          ...field.style,
                          minHeight: Number(event.target.value),
                        },
                      })
                    }
                  />
                  <output>{field.style.minHeight} px</output>
                </label>
                <label>
                  <span>Width</span>
                  <select
                    value={field.style.width}
                    aria-label={`${field.label || 'Field'} width`}
                    onChange={(event) =>
                      updateField(field.id, {
                        style: { ...field.style, width: event.target.value },
                      })
                    }
                  >
                    <option value="full">Full</option>
                    <option value="half">Half</option>
                  </select>
                </label>
              </div>
            </div>
          ))}
          {fields.length === 0 && (
            <p className="muted">
              Add labels like pronouns, interests, or notes.
            </p>
          )}
        </section>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-footer">
          <button type="button" className="pill-button" onClick={requestClose}>
            Cancel
          </button>
          <button className="primary-button" type="submit">
            Save profile
          </button>
        </div>
      </form>
    </div>
  );
}
