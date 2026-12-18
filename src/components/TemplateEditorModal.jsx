import { useEffect, useState } from "react";
import { getContrastRatio, getContrastWarning, profileLayouts } from "../domain.js";
import { ColorField } from "./ColorInputs.jsx";
import { useModalDialog } from "./ConfirmDialog.jsx";
import { Icon } from "./Icon.jsx";
import { ProfilePreview } from "./ProfileModal.jsx";

const colorFields = [
  ["Profile background", "backgroundColor"],
  ["Card background", "surfaceColor"],
  ["Body text", "textColor"],
  ["Secondary text", "mutedColor"],
  ["Name", "nameColor"],
  ["Role", "roleColor"],
];

const rangeFields = [
  ["Avatar size", "avatarSize", 48, 240],
  ["Name size", "nameSize", 12, 48],
  ["Role size", "roleSize", 8, 32],
  ["Section spacing", "spacing", 0, 48],
];

const layoutDescriptions = {
  centered: "Centered",
  compact: "Compact",
  banner: "Banner",
  canvas: "Canvas",
};

const defaultTemplate = {
  name: "",
  color: "#895bfa",
  symbolColor: "#090812",
  layout: "centered",
  appearance: {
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
  },
};

// Dedicated visual editor for creating or editing a profile template: a live
// preview plus every layout/color/size control a profile can use.
export function TemplateEditorModal({ template, onClose, onSave }) {
  const initial = template
    ? {
        name: template.name ?? "",
        color: template.color ?? defaultTemplate.color,
        symbolColor: template.symbolColor ?? defaultTemplate.symbolColor,
        layout: profileLayouts.includes(template.layout) ? template.layout : "centered",
        appearance: {
          ...defaultTemplate.appearance,
          ...template.appearance,
        },
      }
    : { ...defaultTemplate, appearance: { ...defaultTemplate.appearance } };
  const [name, setName] = useState(initial.name);
  const [color, setColor] = useState(initial.color);
  const [symbolColor, setSymbolColor] = useState(initial.symbolColor);
  const [layout, setLayout] = useState(initial.layout);
  const [appearance, setAppearance] = useState(initial.appearance);
  const [error, setError] = useState("");
  const [baseline] = useState(() => JSON.stringify(initial));
  const dirty = JSON.stringify({ name, color, symbolColor, layout, appearance }) !== baseline;
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);
  // Autofocus scrolls the name field under the sticky header; reset to top.
  useEffect(() => {
    if (cardRef.current) cardRef.current.scrollTop = 0;
  }, []);
  const contrastWarning = getContrastWarning(
    appearance.backgroundColor,
    appearance.textColor,
    appearance.mutedColor,
    appearance.surfaceColor,
    appearance.nameColor,
    appearance.roleColor,
  );
  const symbolRatio = getContrastRatio(symbolColor, color);
  const symbolWarning =
    symbolRatio !== null && symbolRatio < 3
      ? `Icon color on member color (${symbolRatio.toFixed(1)}:1, hard to read)`
      : "";

  function submit(event) {
    event.preventDefault();
    try {
      if (!name.trim()) throw new Error("Enter a name for the template.");
      onSave({
        id: template?.id,
        name: name.trim(),
        color,
        symbolColor,
        layout,
        appearance: { ...appearance },
      });
    } catch (caught) {
      setError(caught.message);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <form
        className="modal-card profile-editor template-editor"
        onSubmit={submit}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-editor-title"
      >
        <div className="modal-heading">
          <div className="modal-title-group">
            <h2 id="template-editor-title">
              {template ? "Edit template" : "New profile template"}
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
        {(contrastWarning || symbolWarning) && (
          <div className="contrast-warning" role="alert">
            {[contrastWarning, symbolWarning].filter(Boolean).join("; ")}
          </div>
        )}
        <label>
          <span>Template name</span>
          <input
            data-autofocus="true"
            value={name}
            maxLength={40}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Soft midnight"
          />
        </label>
        <div className="template-editor-preview">
          <ProfilePreview
            name="Preview"
            pronouns="they/them"
            role="alter"
            color={color}
            appearance={{ ...appearance, symbolColor }}
            layout={layout}
          />
        </div>
        <section className="editor-section">
          <h3>Card layout</h3>
          <fieldset className="layout-picker layout-picker-visual">
            <legend className="sr-only">Profile layout</legend>
            {profileLayouts.map((option) => (
              <label key={option} className={layout === option ? "selected" : ""}>
                <input
                  type="radio"
                  name="template-layout"
                  value={option}
                  checked={layout === option}
                  onChange={(event) => setLayout(event.target.value)}
                />
                {layoutDescriptions[option] ?? option}
              </label>
            ))}
          </fieldset>
        </section>
        <section className="editor-section">
          <h3>Member & icon colors</h3>
          <ColorField id="template-color" label="Member color" value={color} onChange={setColor} />
          <ColorField
            id="template-symbol-color"
            label="Icon color"
            value={symbolColor}
            onChange={setSymbolColor}
          />
        </section>
        <section className="editor-section">
          <h3>Appearance colors</h3>
          <div className="profile-appearance-editor">
            {colorFields.map(([label, key]) => (
              <ColorField
                key={key}
                label={label}
                id={`template-appearance-${key}`}
                value={appearance[key]}
                onChange={(value) => setAppearance((current) => ({ ...current, [key]: value }))}
              />
            ))}
          </div>
        </section>
        <section className="editor-section">
          <h3>Sizing</h3>
          <div className="profile-appearance-editor">
            {rangeFields.map(([label, key, min, max]) => (
              <div className="profile-range-control" key={key}>
                <label htmlFor={`template-range-${key}`}>{label}</label>
                <input
                  id={`template-range-${key}`}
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
                <output htmlFor={`template-range-${key}`}>{appearance[key]} px</output>
              </div>
            ))}
          </div>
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
            {template ? "Save template" : "Create template"}
          </button>
        </div>
      </form>
    </div>
  );
}
