export function Header({ title, action, subtitle }) {
  return (
    <header className="topbar">
      <div className="mobile-brand">stellarlink</div>
      <div className="topbar-title">
        <h1>{title}</h1>
        {subtitle ? <p className="topbar-subtitle">{subtitle}</p> : null}
      </div>
      {action ? <div className="topbar-actions">{action}</div> : null}
    </header>
  );
}
