import { useState } from 'react';
import { Avatar } from './Avatar.jsx';
import { useModalDialog } from './ConfirmDialog.jsx';

export function OnboardingModal({
  step,
  data,
  memberId,
  setStep,
  onNameSystem,
  onAddMember,
  onSetFront,
  onSwitchMember,
  onDone,
}) {
  const { cardRef, requestClose } = useModalDialog(onDone, false);
  const [systemName, setSystemName] = useState(data.systemProfile.name ?? '');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [frontNow, setFrontNow] = useState(true);
  const [error, setError] = useState('');
  const activeMembers = data.members.filter((m) => !m.deletedAt);
  const steps = [
    'Name your system',
    'Add your first member',
    'Who is fronting?',
  ];

  function submitMember(event) {
    event.preventDefault();
    try {
      onAddMember(name, role, frontNow);
      setName('');
      setRole('');
      setError('');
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
      <section
        className="modal-card onboarding-card"
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
      >
        <div className="tutorial-progress">
          {steps.map((label, index) => (
            <span key={label} className={index <= step ? 'complete' : ''} />
          ))}
        </div>
        <small className="muted">
          Step {step + 1} of {steps.length} · {steps[step]}
        </small>
        <h2 id="onboarding-title">{steps[step]}</h2>
        {step === 0 && (
          <>
            <p className="muted">
              Optional — this is the name shown on Home. You can change it later
              in Settings.
            </p>
            <label className="onboard-field">
              <span>System name</span>
              <input
                data-autofocus="true"
                value={systemName}
                maxLength={120}
                onChange={(event) => setSystemName(event.target.value)}
                placeholder="e.g. The Starlight Collective"
              />
            </label>
            <div className="modal-footer">
              <button type="button" className="text-button" onClick={onDone}>
                Skip setup
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => {
                  onNameSystem(systemName.trim());
                  setStep(1);
                }}
              >
                Continue
              </button>
            </div>
          </>
        )}
        {step === 1 && (
          <form className="onboard-form" onSubmit={submitMember}>
            <p className="muted onboard-intro">
              Add the first member of your system. You can add more any time.
            </p>
            <label>
              <span>Name</span>
              <input
                data-autofocus="true"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Member name"
              />
            </label>
            <label>
              <span>Role (optional)</span>
              <input
                value={role}
                onChange={(event) => setRole(event.target.value)}
                placeholder="e.g. protector"
              />
            </label>
            <label className="filter-check">
              <input
                type="checkbox"
                checked={frontNow}
                onChange={(event) => setFrontNow(event.target.checked)}
              />
              Set them as fronting right away
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="onboard-actions">
              <button
                type="button"
                className="text-button"
                onClick={() => setStep(0)}
              >
                Back
              </button>
              <button type="submit" className="primary-button">
                Add member
              </button>
            </div>
          </form>
        )}
        {step === 2 && (
          <>
            <p className="muted">Who is fronting right now?</p>
            {activeMembers.length === 0 ? (
              <p className="muted">
                No members yet — you can skip this for now.
              </p>
            ) : (
              <div className="member-picker-grid onboarding-members">
                {activeMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    className={
                      data.frontingMemberIds.includes(member.id) ||
                      member.id === memberId
                        ? 'member-pick active'
                        : 'member-pick'
                    }
                    aria-pressed={data.frontingMemberIds.includes(member.id)}
                    onClick={() => {
                      onSwitchMember(member.id);
                      onSetFront(member.id);
                    }}
                  >
                    <Avatar member={member} />
                    <span>{member.name}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="modal-footer">
              <button
                type="button"
                className="pill-button"
                onClick={() => setStep(1)}
              >
                Back
              </button>
              <button type="button" className="primary-button" onClick={onDone}>
                Finish
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
