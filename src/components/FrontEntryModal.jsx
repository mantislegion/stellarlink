import { useState } from "react";
import { fromLocalInputValue, toLocalInputValue } from "../domain.js";
import { Avatar } from "./Avatar.jsx";
import { useModalDialog } from "./ConfirmDialog.jsx";
import { Icon } from "./Icon.jsx";

export function FrontEntryModal({
  members,
  selectedMemberId,
  initialEntry,
  mode = "live",
  onClose,
  onSave,
  onStartLive,
  onSplit,
}) {
  const available = members.filter((member) => !member.deletedAt);
  const editing = Boolean(initialEntry);
  const live = mode === "live" && !editing;
  const [memberIds, setMemberIds] = useState(() => {
    if (initialEntry?.memberId) return [initialEntry.memberId];
    if (selectedMemberId && available.some((member) => member.id === selectedMemberId)) {
      return [selectedMemberId];
    }
    return [];
  });
  const [startedAt, setStartedAt] = useState(
    () => toLocalInputValue(initialEntry?.startedAt) || "",
  );
  const [endedAt, setEndedAt] = useState(() => toLocalInputValue(initialEntry?.endedAt));
  const [note, setNote] = useState(initialEntry?.note ?? "");
  const [tagsText, setTagsText] = useState((initialEntry?.tags ?? []).join(", "));
  const [approximate, setApproximate] = useState(initialEntry?.approximate === true);
  const [splitAt, setSplitAt] = useState("");
  const [frontAction, setFrontAction] = useState("add");
  const [error, setError] = useState("");
  const [baseline] = useState(() => ({
    memberIds,
    startedAt,
    endedAt,
    note,
    tagsText,
    approximate,
  }));
  const dirty =
    !live &&
    (memberIds.join("|") !== baseline.memberIds.join("|") ||
      startedAt !== baseline.startedAt ||
      endedAt !== baseline.endedAt ||
      note !== baseline.note ||
      tagsText !== baseline.tagsText ||
      approximate !== baseline.approximate);
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);

  function toggleMember(memberId) {
    setMemberIds((current) => {
      if (editing) return [memberId];
      return current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId];
    });
  }

  async function submit(event) {
    event.preventDefault();
    try {
      if (memberIds.length === 0) {
        throw new Error("Choose who is fronting.");
      }
      const meta = {
        note: note.trim(),
        tags: tagsText
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        approximate,
      };
      if (live) {
        onStartLive(memberIds, undefined, frontAction === "replace" ? "replace" : "live", meta);
        return;
      }
      onSave(
        memberIds,
        startedAt ? fromLocalInputValue(startedAt) : undefined,
        endedAt ? fromLocalInputValue(endedAt) : "",
        initialEntry?.id ?? null,
        meta,
      );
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
        className="modal-card front-entry-modal"
        onSubmit={submit}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="front-dialog-title"
      >
        <div className="modal-heading">
          <div className="modal-title-group">
            <h2 id="front-dialog-title">
              {editing
                ? "Edit front entry"
                : live
                  ? "Who is fronting right now?"
                  : "Add a past session"}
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
        {available.length === 0 ? (
          <>
            <p>Add a member before starting a fronting session.</p>
            <div className="modal-footer">
              <button type="button" className="primary-button" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <fieldset className="member-picker">
              <legend>{editing ? "Member" : "Choose one or more members"}</legend>
              {live && (
                <div className="front-action-toggle" role="group" aria-label="Fronting action">
                  <button
                    type="button"
                    className={frontAction === "add" ? "pill-button active-tag" : "pill-button"}
                    aria-pressed={frontAction === "add"}
                    onClick={() => setFrontAction("add")}
                  >
                    Add to front
                  </button>
                  <button
                    type="button"
                    className={frontAction === "replace" ? "pill-button active-tag" : "pill-button"}
                    aria-pressed={frontAction === "replace"}
                    onClick={() => setFrontAction("replace")}
                  >
                    Replace front
                  </button>
                </div>
              )}
              <div className="member-picker-grid">
                {available.map((member) => {
                  const selected = memberIds.includes(member.id);
                  return (
                    <button
                      type="button"
                      key={member.id}
                      className={selected ? "member-pick active" : "member-pick"}
                      aria-pressed={selected}
                      onClick={() => toggleMember(member.id)}
                    >
                      <Avatar member={member} />
                      <span>{member.name}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <label>
              <span>Note (optional)</span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows="2"
                maxLength={280}
                placeholder="e.g. triggered by stress"
              />
            </label>
            <label>
              <span>Tags (comma separated)</span>
              <input
                value={tagsText}
                onChange={(event) => setTagsText(event.target.value)}
                placeholder="e.g. school, home"
              />
            </label>
            {!live && (
              <label className="filter-check">
                <input
                  type="checkbox"
                  checked={approximate}
                  onChange={(event) => setApproximate(event.target.checked)}
                />
                <span>Times are approximate</span>
              </label>
            )}
            {editing && onSplit && (
              <label>
                <span>Split this session at</span>
                <span className="split-row">
                  <input
                    type="datetime-local"
                    value={splitAt}
                    onChange={(event) => setSplitAt(event.target.value)}
                    aria-label="Split session at"
                  />
                  <button
                    type="button"
                    className="pill-button"
                    disabled={!splitAt}
                    onClick={() => {
                      try {
                        onSplit(
                          initialEntry.id,
                          splitAt ? fromLocalInputValue(splitAt) : undefined,
                        );
                      } catch (caught) {
                        setError(
                          caught instanceof Error ? caught.message : "Could not split session.",
                        );
                      }
                    }}
                  >
                    Split session
                  </button>
                </span>
                <small className="field-hint">
                  Ends this session at that time and starts a new one for the same member(s).
                </small>
              </label>
            )}
            {!live && (
              <div className="front-time-row">
                <label>
                  <span>Started</span>
                  <input
                    type="datetime-local"
                    value={startedAt}
                    onChange={(event) => setStartedAt(event.target.value)}
                    aria-label="Front start date and time"
                  />
                </label>
                <label>
                  <span>Ended (leave empty if still fronting)</span>
                  <input
                    type="datetime-local"
                    value={endedAt}
                    onChange={(event) => setEndedAt(event.target.value)}
                    aria-label="Front end date and time"
                  />
                </label>
              </div>
            )}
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
                {editing ? "Save changes" : live ? "Start fronting" : "Add session"}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
