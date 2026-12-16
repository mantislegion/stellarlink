import { useModalDialog } from './ConfirmDialog.jsx';

export const tutorialSteps = [
  {
    title: 'Your home',
    text: 'Start here for a quick overview of who is fronting, a shortcut bar, and your latest journal entries.',
  },
  {
    title: 'Members',
    text: 'Create members, personalize their profiles, and add your own fields.',
  },
  {
    title: 'Front timeline',
    text: 'See every fronting session grouped by day. Start fronting from the top bar, or add a past session by hand.',
  },
  {
    title: 'Journal',
    text: 'Write and filter journal entries. Your records stay on this device.',
  },
  {
    title: 'Settings',
    text: 'Choose an appearance, manage backups, or replay this tour at any time. Press ? in the app for keyboard shortcuts.',
  },
];

export function TutorialModal({ step, onBack, onNext, onSkip }) {
  const currentStep = tutorialSteps[step];
  const { cardRef, requestClose } = useModalDialog(onSkip, false);
  return (
    <div
      className="modal-backdrop tutorial-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <section
        className="modal-card tutorial-card"
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
      >
        <div className="tutorial-progress">
          {tutorialSteps.map((item, index) => (
            <span
              key={item.title}
              className={index <= step ? 'complete' : ''}
            />
          ))}
        </div>
        <small>
          {step + 1} of {tutorialSteps.length}
        </small>
        <h2 id="tutorial-title">{currentStep.title}</h2>
        <p>{currentStep.text}</p>
        <div className="tutorial-actions">
          <button type="button" className="text-button" onClick={onSkip}>
            Close tour
          </button>
          <div className="tutorial-buttons">
            {step > 0 && (
              <button type="button" className="pill-button" onClick={onBack}>
                Back
              </button>
            )}
            <button type="button" className="primary-button" onClick={onNext}>
              {step === tutorialSteps.length - 1 ? 'Finish' : 'Next'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
