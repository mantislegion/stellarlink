import { Icon } from './Icon.jsx';

export function EmptyState({ title, text, action, onClick }) {
  return (
    <div className="empty-state">
      <span className="empty-star" aria-hidden="true">
        <Icon name="star" size={28} />
      </span>
      <strong>{title}</strong>
      <p>{text}</p>
      {action && (
        <button type="button" className="inline-link" onClick={onClick}>
          {action}
        </button>
      )}
    </div>
  );
}
