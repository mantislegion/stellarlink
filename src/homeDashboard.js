// Configurable Home dashboard layout. Pure, framework-free helpers that
// are easy to test. Layout is a per-device UI preference stored in
// localStorage (not part of the backed-up domain state).

export const HOME_LAYOUT_STORAGE_KEY = 'stellarlink.homeLayout';

export const HOME_WIDGETS = {
  overview: { label: 'Overview' },
  currentFront: { label: 'Current front' },
  pinned: { label: 'Pinned' },
  shortcuts: { label: 'Shortcuts' },
  recentJournals: { label: 'Recent journal entries' },
};

export const HOME_WIDGET_IDS = Object.keys(HOME_WIDGETS);

export const HOME_WIDTHS = ['full', 'half'];

const DEFAULT_ITEMS = HOME_WIDGET_IDS.map((id) => ({
  id,
  visible: true,
  width: 'full',
}));

export const HOME_PRESETS = {
  default: {
    label: 'Default',
    items: DEFAULT_ITEMS,
  },
  minimal: {
    label: 'Minimal',
    items: DEFAULT_ITEMS.map((item) => ({
      ...item,
      visible: ['overview', 'currentFront', 'shortcuts'].includes(item.id),
    })),
  },
  full: {
    label: 'Full',
    items: DEFAULT_ITEMS.map((item) => ({
      ...item,
      width: ['overview', 'currentFront'].includes(item.id) ? 'half' : 'full',
    })),
  },
};

export function createDefaultHomeLayout() {
  return {
    preset: 'default',
    items: DEFAULT_ITEMS.map((item) => ({ ...item })),
  };
}

// Accepts untrusted input (e.g. localStorage). Unknown widgets are dropped,
// missing widgets are appended with defaults, duplicates are removed.
export function normalizeHomeLayout(raw) {
  const seen = new Set();
  const items = [];
  const source = Array.isArray(raw?.items) ? raw.items : [];
  for (const candidate of source) {
    const id = candidate?.id;
    if (!HOME_WIDGET_IDS.includes(id) || seen.has(id)) continue;
    seen.add(id);
    items.push({
      id,
      visible: candidate.visible !== false,
      width: HOME_WIDTHS.includes(candidate.width) ? candidate.width : 'full',
    });
  }
  for (const id of HOME_WIDGET_IDS) {
    if (!seen.has(id)) items.push({ id, visible: true, width: 'full' });
  }
  return {
    preset: typeof raw?.preset === 'string' ? raw.preset : 'custom',
    items,
  };
}

export function applyHomePreset(presetId) {
  const preset = HOME_PRESETS[presetId];
  if (!preset) return createDefaultHomeLayout();
  return {
    preset: presetId,
    items: preset.items.map((item) => ({ ...item })),
  };
}

function updateItem(layout, id, change) {
  return {
    preset: 'custom',
    items: layout.items.map((item) =>
      item.id === id ? { ...item, ...change(item) } : item,
    ),
  };
}

export function toggleHomeWidget(layout, id) {
  return updateItem(layout, id, (item) => ({ visible: !item.visible }));
}

export function setHomeWidgetWidth(layout, id, width) {
  if (!HOME_WIDTHS.includes(width)) return layout;
  return updateItem(layout, id, () => ({ width }));
}

export function moveHomeWidget(layout, id, direction) {
  const index = layout.items.findIndex((item) => item.id === id);
  const target = index + (direction === 'up' ? -1 : 1);
  if (index < 0 || target < 0 || target >= layout.items.length) return layout;
  const items = [...layout.items];
  [items[index], items[target]] = [items[target], items[index]];
  return { preset: 'custom', items };
}

export function loadHomeLayout(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(HOME_LAYOUT_STORAGE_KEY);
    if (!raw) return createDefaultHomeLayout();
    return normalizeHomeLayout(JSON.parse(raw));
  } catch {
    return createDefaultHomeLayout();
  }
}

export function saveHomeLayout(layout, storage = globalThis.localStorage) {
  try {
    storage?.setItem(HOME_LAYOUT_STORAGE_KEY, JSON.stringify(layout));
    return true;
  } catch {
    // Non-critical UI preference; ignore storage errors.
    return false;
  }
}
