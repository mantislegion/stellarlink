import { Icon } from "./Icon.jsx";

const illustrations = {
  members: (
    <>
      <circle cx="17" cy="15" r="6" />
      <path d="M5 39c1.8-7.2 6.2-10.8 12-10.8s10.2 3.6 12 10.8" />
      <circle cx="34.5" cy="19" r="4.5" />
      <path d="M30.5 39c1-4.8 3.2-7.4 6.8-7.4 2.2 0 4 1 5.2 3" />
      <path d="m40 6 1.1 2.9 2.9 1.1-2.9 1.1L40 14l-1.1-2.9L36 10l2.9-1.1z" />
    </>
  ),
  journal: (
    <>
      <path d="M12 5h19l7 7v31H12z" />
      <path d="M31 5v7h7" />
      <path d="M17.5 19h13M17.5 25h13M17.5 31h8.5" />
      <path d="m36.5 34 5.5 5.5M40 31.5l2.5 2.5" />
    </>
  ),
  fronts: (
    <>
      <circle cx="24" cy="21" r="13" />
      <path d="M24 14.5V21l5 3.2" />
      <path d="M8 41h32" strokeDasharray="2 4" />
      <circle cx="14" cy="41" r="1.8" />
      <circle cx="24" cy="41" r="1.8" />
      <circle cx="34" cy="41" r="1.8" />
    </>
  ),
  search: (
    <>
      <circle cx="20" cy="20" r="11" />
      <path d="m28.5 28.5 11 11" />
      <path d="M14.5 24.5h11M14.5 30h7" />
      <path d="m39 7 1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" />
    </>
  ),
};

export function EmptyState({ title, text, action, onClick, variant }) {
  return (
    <div className="empty-state">
      <span className="empty-star" aria-hidden="true">
        {illustrations[variant] ? (
          <svg
            className="empty-illustration"
            width="56"
            height="56"
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            focusable="false"
          >
            {illustrations[variant]}
          </svg>
        ) : (
          <Icon name="star" size={34} />
        )}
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
