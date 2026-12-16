import { createContext, useContext, useState } from 'react';
import {
  HOME_PRESETS,
  HOME_WIDGETS,
  applyHomePreset,
  moveHomeWidget,
  setHomeWidgetWidth,
  toggleHomeWidget,
} from '../homeDashboard.js';
import { Icon } from './Icon.jsx';

const HomeLayoutContext = createContext(null);

// Wraps the Home content. Each reorderable section is wrapped in a
// <HomeSlot id="..."> inside it. Unwrapped children (e.g. first-run card,
// check-in banner) keep their DOM position and render first.
export function HomeDashboard({
  layout,
  onLayoutChange,
  showToolbar = true,
  children,
}) {
  const [editing, setEditing] = useState(false);
  const visibleCount = layout.items.filter((item) => item.visible).length;

  return (
    <HomeLayoutContext.Provider
      value={{ layout, onLayoutChange, editing, visibleCount }}
    >
      <div className="home-dashboard">
        {showToolbar && (
          <div className="home-dashboard-toolbar">
            <button
              type="button"
              className="pill-button"
              aria-pressed={editing}
              onClick={() => setEditing((value) => !value)}
            >
              <Icon name="pencil" size={14} />{' '}
              {editing ? 'Done customizing' : 'Customize home'}
            </button>
            {editing && (
              <div className="home-dashboard-presets">
                <label>
                  <span className="muted">Preset</span>
                  <select
                    value={layout.preset === 'custom' ? '' : layout.preset}
                    onChange={(event) => {
                      if (event.target.value) {
                        onLayoutChange(applyHomePreset(event.target.value));
                      }
                    }}
                  >
                    <option value="" disabled>
                      Custom
                    </option>
                    {Object.entries(HOME_PRESETS).map(([id, preset]) => (
                      <option key={id} value={id}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => onLayoutChange(applyHomePreset('default'))}
                >
                  Reset to default
                </button>
              </div>
            )}
          </div>
        )}
        <div className="home-dashboard-grid">{children}</div>
      </div>
    </HomeLayoutContext.Provider>
  );
}

// Reorderable section. Position comes from the layout via CSS `order`, so
// the wrapped JSX never has to move in the source tree.
export function HomeSlot({ id, children }) {
  const ctx = useContext(HomeLayoutContext);
  if (!ctx) return children;

  const { layout, onLayoutChange, editing, visibleCount } = ctx;
  const index = layout.items.findIndex((item) => item.id === id);
  const item = layout.items[index];
  if (!item) return children;
  if (!editing && !item.visible) return null;

  const label = HOME_WIDGETS[id].label;
  const classes = [
    'home-widget',
    `home-widget-${item.width}`,
    editing && !item.visible ? 'home-widget-hidden' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} data-widget={id} style={{ order: index + 1 }}>
      {editing && (
        <div
          className="home-widget-controls"
          role="group"
          aria-label={`${label} controls`}
        >
          <span className="home-widget-name">{label}</span>
          <button
            type="button"
            className="icon-button"
            aria-label={`Move ${label} up`}
            title="Move up"
            disabled={index === 0}
            onClick={() => onLayoutChange(moveHomeWidget(layout, id, 'up'))}
          >
            <Icon name="chevronDown" size={14} className="home-rotate-up" />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={`Move ${label} down`}
            title="Move down"
            disabled={index === layout.items.length - 1}
            onClick={() => onLayoutChange(moveHomeWidget(layout, id, 'down'))}
          >
            <Icon name="chevronDown" size={14} />
          </button>
          <button
            type="button"
            className="pill-button"
            aria-label={`${item.visible ? 'Hide' : 'Show'} ${label}`}
            aria-pressed={item.visible}
            disabled={item.visible && visibleCount === 1}
            onClick={() => onLayoutChange(toggleHomeWidget(layout, id))}
          >
            {item.visible ? 'Hide' : 'Show'}
          </button>
          <button
            type="button"
            className="pill-button"
            aria-label={`Make ${label} ${item.width === 'full' ? 'half' : 'full'} width`}
            onClick={() =>
              onLayoutChange(
                setHomeWidgetWidth(
                  layout,
                  id,
                  item.width === 'full' ? 'half' : 'full',
                ),
              )
            }
          >
            {item.width === 'full' ? 'Half width' : 'Full width'}
          </button>
        </div>
      )}
      {children}
    </div>
  );
}
