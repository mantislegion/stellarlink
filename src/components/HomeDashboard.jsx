// Home content container. The home page is a fixed, simple stack of sections
// (no per-device layout customization); this wrapper keeps a consistent
// vertical rhythm and full-width grid behavior for its children.
export function HomeDashboard({ children }) {
  return (
    <div className="home-dashboard">
      <div className="home-dashboard-grid">{children}</div>
    </div>
  );
}
