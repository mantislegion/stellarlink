import { useState } from "react";
import { getContrastRatio, getContrastWarning, profileLayouts } from "../domain.js";
import { fileToAvatarDataUrl } from "../helpers.js";
import { Avatar } from "./Avatar.jsx";
import { ColorField } from "./ColorInputs.jsx";
import { useModalDialog } from "./ConfirmDialog.jsx";
import { Icon } from "./Icon.jsx";

export function ProfilePreview({ name, pronouns, role, color, appearance, layout = "centered" }) {
  const previewAppearance = appearance ?? {};
  const avatarSize = Math.max(28, Math.min(previewAppearance.avatarSize ?? 48, 72));
  return (
    <div
      className={`profile-preview profile-preview-${layout}`}
      style={{
        backgroundColor:
          layout === "canvas" ? previewAppearance.surfaceColor : previewAppearance.backgroundColor,
        borderColor: color,
        color: previewAppearance.textColor,
        borderRadius: 16,
      }}
    >
      {layout === "banner" && (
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
            color: previewAppearance.symbolColor,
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
            {name || "Name"}
          </h2>
          {pronouns && (
            <p className="preview-pronouns" style={{ color: previewAppearance.roleColor }}>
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
            {role || "role"}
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
  ["Profile background", "backgroundColor"],
  ["Card background", "surfaceColor"],
  ["Body text", "textColor"],
  ["Secondary text", "mutedColor"],
  ["Name", "nameColor"],
  ["Role", "roleColor"],
];

const profileAppearanceRangeFields = [
  ["Avatar size", "avatarSize", 48, 240],
  ["Name size", "nameSize", 12, 48],
  ["Role size", "roleSize", 8, 32],
  ["Section spacing", "spacing", 0, 48],
];

const defaultAppearanceColors = {
  backgroundColor: "#090812",
  surfaceColor: "#171524",
  textColor: "#eeeaff",
  mutedColor: "#918ba8",
  nameColor: "#eeeaff",
  roleColor: "#918ba8",
};

function ModalShell({
  titleId,
  title,
  dirty,
  onRequestClose,
  cardRef,
  onSubmit,
  children,
  footerLabel,
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onRequestClose();
      }}
    >
      <form
        className="modal-card profile-editor"
        onSubmit={onSubmit}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-heading">
          <div className="modal-title-group">
            <h2 id={titleId}>{title}</h2>
            {dirty && <span className="unsaved-note">Unsaved changes</span>}
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onRequestClose}
            aria-label="Close"
            title="Close"
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
        <div className="modal-footer">
          <button type="button" className="pill-button" onClick={onRequestClose}>
            Cancel
          </button>
          <button className="primary-button" type="submit">
            {footerLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

// "Edit profile" modal: the member's information — basics, avatar, and
// custom fields. Appearance (colors/layout/template) lives in
// ProfileAppearanceModal so either half can be edited on its own.
export function ProfileModal({ member, systemFields = [], onClose, onSave }) {
  const [name, setName] = useState(member.name);
  const [role, setRole] = useState(member.role);
  const [pronouns, setPronouns] = useState(member.pronouns ?? "");
  const [birthday, setBirthday] = useState(member.birthday ?? "");
  const [avatarUrl, setAvatarUrl] = useState(member.avatarUrl ?? "");
  const [fieldValues, setFieldValues] = useState(() => ({
    ...member.fieldValues,
  }));
  const [error, setError] = useState("");
  const dirty =
    name !== member.name ||
    role !== member.role ||
    pronouns !== (member.pronouns ?? "") ||
    birthday !== (member.birthday ?? "") ||
    avatarUrl !== (member.avatarUrl ?? "") ||
    JSON.stringify(fieldValues) !== JSON.stringify(member.fieldValues ?? {});
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);

  function submit(event) {
    event.preventDefault();
    try {
      if (!name.trim()) throw new Error("Enter a name.");
      const cleanedValues = {};
      for (const [id, value] of Object.entries(fieldValues)) {
        if (typeof value === "string" && value.trim()) {
          cleanedValues[id] = value.trim();
        }
      }
      onSave({
        name: name.trim(),
        role: role.trim() || "member",
        pronouns: pronouns.trim(),
        birthday: birthday.trim(),
        avatarUrl: avatarUrl.trim(),
        fields: [],
        fieldValues: cleanedValues,
      });
    } catch (caught) {
      setError(caught.message);
    }
  }

  async function onAvatarFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      setAvatarUrl(dataUrl);
      setError("");
    } catch (caught) {
      setError(caught.message);
    }
  }

  function setFieldValue(fieldId, value) {
    setFieldValues((current) => ({ ...current, [fieldId]: value }));
  }

  return (
    <ModalShell
      titleId="profile-dialog-title"
      title="Edit profile"
      dirty={dirty}
      onRequestClose={requestClose}
      cardRef={cardRef}
      onSubmit={submit}
      footerLabel="Save profile"
    >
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
          <input value={role} onChange={(event) => setRole(event.target.value)} />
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
      </section>
      <section className="editor-section">
        <h3>Avatar</h3>
        <div className="avatar-editor-row">
          <Avatar member={{ ...member, avatarUrl }} size="large" />
          <div className="avatar-editor-actions">
            <label className="file-button">
              Choose local image…
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label={`Choose an avatar image for ${name || "member"}`}
                onChange={onAvatarFile}
              />
            </label>
            {avatarUrl && (
              <button type="button" className="text-button" onClick={() => setAvatarUrl("")}>
                Remove image
              </button>
            )}
          </div>
        </div>
        <label>
          <span>Or paste an image link</span>
          <input
            value={avatarUrl.startsWith("data:") ? "" : avatarUrl}
            maxLength={2048}
            onChange={(event) => setAvatarUrl(event.target.value)}
            placeholder="https://…"
          />
          <small className="muted">
            Local images are stored on this device and work offline. Image links load from the
            network.
          </small>
        </label>
      </section>
      <section className="editor-section custom-fields-editor">
        <div className="section-heading">
          <h3>Custom fields</h3>
          <small className="muted">Manage custom fields in Settings</small>
        </div>
        {systemFields.length === 0 ? (
          <p className="muted">
            No custom fields yet. Define them once in Settings and they appear on every
            member&apos;s profile.
          </p>
        ) : (
          systemFields.map((field) => (
            <label key={field.id} className="system-field-value">
              <span>{field.label}</span>
              <input
                aria-label={`${field.label} value`}
                value={fieldValues[field.id] ?? ""}
                onChange={(event) => setFieldValue(field.id, event.target.value)}
                placeholder={`Enter ${field.label.toLowerCase()}…`}
              />
            </label>
          ))
        )}
      </section>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </ModalShell>
  );
}

function templateMatches(
  template,
  layout,
  appearance,
  color = template.color ?? "#895bfa",
  symbolColor = template.symbolColor ?? "#090812",
) {
  return (
    (template.color ?? "#895bfa") === color &&
    (template.symbolColor ?? "#090812") === symbolColor &&
    template.layout === layout &&
    profileAppearanceColorFields.every(([, key]) => template.appearance[key] === appearance[key]) &&
    profileAppearanceRangeFields.every(([, key]) => template.appearance[key] === appearance[key])
  );
}

// "Profile appearance" modal: colors, sizes, layout, and layout templates.
export function ProfileAppearanceModal({
  member,
  templates = [],
  onClose,
  onSave,
  onSaveTemplate,
}) {
  const [color, setColor] = useState(member.color);
  const [symbolColor, setSymbolColor] = useState(member.symbolColor);
  const [layout, setLayout] = useState(member.layout);
  const [appearance, setAppearance] = useState(member.appearance);
  const [templateId, setTemplateId] = useState(member.templateId ?? "");
  const [templateName, setTemplateName] = useState("");
  const [templateNotice, setTemplateNotice] = useState("");
  const [error, setError] = useState("");
  const contrastWarning = getContrastWarning(
    appearance.backgroundColor,
    appearance.textColor,
    appearance.mutedColor,
    appearance.surfaceColor,
    appearance.nameColor,
    appearance.roleColor,
  );
  const symbolRatio = getContrastRatio(symbolColor, color);
  const extraContrastWarnings =
    symbolRatio !== null && symbolRatio < 3
      ? [`Icon color on member color (${symbolRatio.toFixed(1)}:1, hard to read)`]
      : [];
  const selectedTemplate = templates.find((template) => template.id === templateId) ?? null;
  const matchesSelected =
    selectedTemplate && templateMatches(selectedTemplate, layout, appearance, color, symbolColor);
  const dirty =
    color !== member.color ||
    symbolColor !== member.symbolColor ||
    layout !== member.layout ||
    templateId !== (member.templateId ?? "") ||
    JSON.stringify(appearance) !== JSON.stringify(member.appearance);
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);

  function resetColors() {
    setColor("#895bfa");
    setSymbolColor("#090812");
    setAppearance((current) => ({
      ...current,
      ...defaultAppearanceColors,
    }));
  }

  function chooseTemplate(id) {
    setTemplateId(id);
    const template = templates.find((entry) => entry.id === id);
    if (!template) return;
    setColor(template.color ?? "#895bfa");
    setSymbolColor(template.symbolColor ?? "#090812");
    setLayout(template.layout);
    setAppearance({ ...template.appearance });
    setTemplateNotice("");
  }

  function useCustom() {
    setTemplateId("");
    setTemplateNotice("");
  }

  function saveAsTemplate() {
    const name = templateName.trim();
    if (!name) {
      setError("Enter a name for the template.");
      return;
    }
    onSaveTemplate({
      name,
      layout,
      color,
      symbolColor,
      appearance: { ...appearance },
    });
    setTemplateName("");
    setError("");
    setTemplateNotice(`Saved "${name}" as a template.`);
  }

  function submit(event) {
    event.preventDefault();
    try {
      onSave({
        color,
        symbolColor,
        layout,
        appearance,
        templateId,
      });
    } catch (caught) {
      setError(caught.message);
    }
  }

  return (
    <ModalShell
      titleId="profile-appearance-dialog-title"
      title="Profile appearance"
      dirty={dirty}
      onRequestClose={requestClose}
      cardRef={cardRef}
      onSubmit={submit}
      footerLabel="Save appearance"
    >
      {contrastWarning && (
        <div className="contrast-warning" role="alert">
          {contrastWarning}
        </div>
      )}
      {extraContrastWarnings.length > 0 && (
        <div className="contrast-warning" role="alert">
          {extraContrastWarnings.join("; ")} may be hard to read. The avatar border will add
          separation.
        </div>
      )}
      <p className="field-hint">
        Member color styles the directory row and icon background. Icon color is independent, so
        both stay visible.
      </p>
      <div className="reset-colors-row">
        <button type="button" className="text-button" onClick={resetColors}>
          Reset colors
        </button>
      </div>
      <ProfilePreview
        name={member.name}
        pronouns={member.pronouns}
        role={member.role}
        color={color}
        appearance={{ ...appearance, symbolColor }}
        layout={layout}
      />
      <section className="editor-section">
        <h3>Layout template</h3>
        <p className="muted editor-hint">
          Pick a saved template, or keep this profile fully custom.
        </p>
        <fieldset className="template-picker">
          <legend className="sr-only">Profile template</legend>
          <label className={templateId === "" ? "template-option selected" : "template-option"}>
            <input
              type="radio"
              name="profile-template"
              value=""
              checked={templateId === ""}
              onChange={useCustom}
            />
            <span>Custom (no template)</span>
          </label>
          {templates.map((template) => (
            <label
              key={template.id}
              className={
                templateId === template.id ? "template-option selected" : "template-option"
              }
              title={`${template.name} · ${template.layout} · member ${template.color} · icon ${template.symbolColor}`}
            >
              <input
                type="radio"
                name="profile-template"
                value={template.id}
                checked={templateId === template.id}
                onChange={() => chooseTemplate(template.id)}
              />
              <span
                className="template-option-colors"
                title={`Member ${template.color} · icon ${template.symbolColor} · card ${template.appearance.surfaceColor}`}
                aria-hidden="true"
              >
                <i style={{ backgroundColor: template.color }} />
                <i style={{ backgroundColor: template.symbolColor }} />
                <i style={{ backgroundColor: template.appearance.surfaceColor }} />
              </span>
              <span>
                {template.name}
                {template.builtIn ? " (built-in)" : ""}
                <small>{template.layout} · full color theme</small>
              </span>
            </label>
          ))}
        </fieldset>
        {selectedTemplate && !matchesSelected && (
          <p className="settings-note">
            You&apos;ve changed this profile away from &quot;
            {selectedTemplate.name}&quot;. Save it as a new template to keep the layout and color
            theme together.
          </p>
        )}
        <div className="save-template-row">
          <label className="save-template-field">
            <span>Save current look as a template</span>
            <input
              value={templateName}
              maxLength={40}
              onChange={(event) => setTemplateName(event.target.value)}
              placeholder="Template name"
            />
          </label>
          <button type="button" className="pill-button" onClick={saveAsTemplate}>
            Save template
          </button>
        </div>
        {templateNotice && (
          <p className="settings-note" role="status">
            {templateNotice}
          </p>
        )}
      </section>
      <section className="editor-section">
        <h3>Colors</h3>
        <ColorField id="profile-color" label="Member color" value={color} onChange={setColor} />
        <ColorField
          id="profile-symbol-color"
          label="Icon color"
          value={symbolColor}
          onChange={setSymbolColor}
        />
      </section>
      <section className="editor-section">
        <h3>Appearance colors</h3>
        <div className="profile-appearance-editor">
          {profileAppearanceColorFields.map(([label, key]) => (
            <ColorField
              key={key}
              label={label}
              id={`appearance-${key}`}
              value={appearance[key]}
              onChange={(value) => setAppearance((current) => ({ ...current, [key]: value }))}
            />
          ))}
        </div>
      </section>
      <section className="editor-section">
        <h3>Layout</h3>
        <fieldset className="layout-picker">
          <legend className="sr-only">Profile layout</legend>
          {profileLayouts.map((option) => (
            <label key={option} className={layout === option ? "selected" : ""}>
              <input
                type="radio"
                name="profile-layout"
                value={option}
                checked={layout === option}
                onChange={(event) => setLayout(event.target.value)}
              />
              {option.charAt(0).toUpperCase() + option.slice(1)}
            </label>
          ))}
        </fieldset>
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
                  setAppearance((current) => ({
                    ...current,
                    [key]: Number(event.target.value),
                  }))
                }
              />
              <output htmlFor={`appearance-range-${key}`}>{appearance[key]} px</output>
            </div>
          ))}
        </div>
      </section>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </ModalShell>
  );
}
