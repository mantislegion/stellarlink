import {
  StrictMode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createRoot } from 'react-dom/client';
import {
  archiveMember as applyArchiveMember,
  bulkAddTag,
  bulkArchiveMembers,
  bulkDeleteJournals,
  bulkDeleteMembers,
  createClearedState,
  createFrontEntry,
  createProfileField,
  createInitialState,
  createJournal,
  createMember,
  deleteFrontEntry,
  deleteTag,
  dismissCheckIn,
  endFronting as applyEndFronting,
  filterMembers,
  findDuplicateMembers,
  fontChoices,
  formatDuration,
  fromLocalInputValue,
  getCheckInStatus,
  getContrastWarning,
  getFrontOverview,
  getFrontStats,
  getFrontTimeline,
  getMemberStats,
  getMonthlyFronting,
  getProfileFronters,
  getReadableAccent,
  groupFrontEntries,
  LEGACY_STORAGE_KEYS,
  listMemberRoles,
  listTags,
  MAX_BACKUP_BYTES,
  MAX_SYSTEM_TAG_LENGTH,
  mergeMembers,
  migrateState,
  paginate,
  permanentlyDeleteMember,
  popUndo,
  profileColors,
  profileLayouts,
  pushUndo,
  removeFront,
  renameTag,
  restoreArchivedMember as applyRestoreArchivedMember,
  restoreDeletedMember,
  searchAll,
  searchJournals,
  setFront,
  softDeleteMember,
  sortJournals,
  STORAGE_KEY,
  switchFront,
  toLocalInputValue,
  togglePinned,
  updateFrontSessionGroup,
  updateLog,
  updateMemberNotes,
  updateMemberProfile,
  validateState,
} from './domain.js';
import './index.css';

const navigation = [
  ['home', 'home', 'home'],
  ['members', 'members', 'members'],
  ['fronting', 'fronts', 'fronts'],
  ['journal', 'journal', 'journal'],
  ['settings', 'settings', 'settings'],
];

const iconPaths = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M10 21v-6h4v6" />
    </>
  ),
  members: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.3-5.5 6.5-5.5s5.7 1.9 6.5 5.5" />
      <circle cx="17.5" cy="9" r="2.5" />
      <path d="M16 14.6c2.7.2 4.7 1.8 5.5 4.9" />
    </>
  ),
  fronts: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  journal: (
    <>
      <path d="M5 3.5h11l3 3V20.5H5z" />
      <path d="M8 8.5h8M8 12h8M8 15.5h5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  back: <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />,
  forward: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  star: (
    <path d="m12 3.5 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
  ),
  download: (
    <>
      <path d="M12 3.5v11.5" />
      <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
      <path d="M4.5 20.5h15" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15.5V4" />
      <path d="m7.5 8.5 4.5-4.5 4.5 4.5" />
      <path d="M4.5 20.5h15" />
    </>
  ),
  undo: (
    <>
      <path d="M8.5 5.5 4 10l4.5 4.5" />
      <path d="M4 10h9.5a6 6 0 0 1 0 12H9" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 6.5h15" />
      <path d="M9.5 6.5V4h5v2.5" />
      <path d="M6.5 6.5 7.5 21h9l1-14.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  pencil: (
    <>
      <path d="M4.5 19.5 5.5 15 16 4.5l3.5 3.5L9 18.5z" />
      <path d="m14.5 6 3.5 3.5" />
    </>
  ),
  play: <path d="M7 4.5v15l12-7.5z" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  keyboard: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
    </>
  ),
};

function Icon({ name, size = 20, className = '' }) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconPaths[name] ?? iconPaths.star}
    </svg>
  );
}

const tutorialSteps = [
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

function readState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return validateState(migrateState(JSON.parse(saved)));
  const legacy = LEGACY_STORAGE_KEYS.map((key) =>
    localStorage.getItem(key),
  ).find(Boolean);
  return legacy
    ? validateState(migrateState(JSON.parse(legacy)))
    : createInitialState();
}

function readStartedFlag() {
  try {
    return localStorage.getItem('stellarlink.started') === 'yes';
  } catch {
    return false;
  }
}

function prefersLightScheme() {
  try {
    return window.matchMedia('(prefers-color-scheme: light)').matches;
  } catch {
    return false;
  }
}

function getStartupState() {
  try {
    return { data: readState(), error: '' };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Unable to open local data.',
    };
  }
}

function formatLocalDateKey(value) {
  if (!value) return 'unknown';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'unknown';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return '0 MB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDate(value) {
  return new Date(value).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
}

const ConfirmContext = createContext(null);
const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

function trapFocus(event, card) {
  if (event.key !== 'Tab' || !card) return;
  const focusable = Array.from(card.querySelectorAll(FOCUSABLE)).filter(
    (node) => node.getClientRects().length > 0,
  );
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  } else if (!card.contains(document.activeElement)) {
    event.preventDefault();
    first.focus();
  }
}

function useModalDialog(onClose, dirty = false) {
  const cardRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const dirtyRef = useRef(dirty);
  const askConfirm = useContext(ConfirmContext);
  onCloseRef.current = onClose;
  dirtyRef.current = dirty;

  async function requestClose() {
    if (dirtyRef.current) {
      const confirmed = askConfirm
        ? await askConfirm({
            title: 'Discard unsaved changes?',
            message:
              'Close this window and discard unsaved changes? Your edits will be lost.',
            confirmLabel: 'Discard changes',
            danger: true,
          })
        : false;
      if (!confirmed) return;
    }
    onCloseRef.current();
  }

  useEffect(() => {
    const previousFocus = document.activeElement;
    const card = cardRef.current;
    if (card && !card.hasAttribute('tabindex')) {
      card.setAttribute('tabindex', '-1');
    }
    const preferred =
      card?.querySelector('[data-autofocus]') ||
      card?.querySelector(
        'input:not([type="hidden"]):not([type="color"]):not([type="range"]):not([type="radio"]):not([type="checkbox"]):not([disabled]), textarea:not([disabled]), select:not([disabled])',
      );
    (preferred || card)?.focus?.();

    function handleKeyDown(event) {
      if (document.querySelector('[data-confirm-dialog="true"]')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        void requestClose();
        return;
      }
      trapFocus(event, card);
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (
        previousFocus instanceof HTMLElement &&
        document.contains(previousFocus)
      ) {
        previousFocus.focus();
      }
    };
  }, []);

  return { cardRef, requestClose };
}

function ConfirmDialog({ request, onCancel, onConfirm }) {
  const cardRef = useRef(null);
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    (request.danger ? cancelRef.current : confirmRef.current)?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
        return;
      }
      trapFocus(event, cardRef.current);
    }

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      if (
        previousFocus instanceof HTMLElement &&
        document.contains(previousFocus)
      ) {
        previousFocus.focus();
      }
    };
  }, [request, onCancel, onConfirm]);

  return (
    <div
      className="modal-backdrop confirm-backdrop"
      data-confirm-dialog="true"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <section
        className="modal-card confirm-card"
        ref={cardRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        tabIndex={-1}
      >
        <h2 id="confirm-title">{request.title}</h2>
        <p id="confirm-message">{request.message}</p>
        <div className="confirm-actions">
          <button
            type="button"
            ref={cancelRef}
            className="pill-button"
            onClick={onCancel}
          >
            {request.cancelLabel}
          </button>
          <button
            type="button"
            ref={confirmRef}
            className={
              request.danger ? 'pill-button danger-action' : 'primary-button'
            }
            onClick={onConfirm}
          >
            {request.confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

function Avatar({ member, size = 'normal' }) {
  return (
    <span
      className={`avatar avatar-${size}`}
      style={{
        '--member-color': member?.color ?? '#895bfa',
        '--symbol-color': member?.symbolColor ?? '#090812',
      }}
      aria-hidden="true"
    >
      {member?.symbol ?? '✦'}
    </span>
  );
}

function Header({ title, action, subtitle }) {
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

function LoadedTime() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return new Date(now);
}

function GlobalSearch({
  data,
  onOpenMember,
  onOpenJournal,
  onOpenTag,
  onNavigate,
  onClose,
}) {
  const [query, setQuery] = useState('');
  const results = useMemo(
    () =>
      data ? searchAll(data, query) : { members: [], journals: [], tags: [] },
    [data, query],
  );
  const { cardRef, requestClose } = useModalDialog(onClose, false);
  const trimmed = query.trim();
  const hasResults =
    results.members.length > 0 ||
    results.journals.length > 0 ||
    results.tags.length > 0;
  const memberById = useMemo(
    () => new Map((data?.members ?? []).map((member) => [member.id, member])),
    [data?.members],
  );
  const pick = (action) => {
    action();
    onClose();
  };
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <section
        className="modal-card search-palette"
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search or jump to"
      >
        <label className="search-field palette-field">
          <Icon name="search" size={18} />
          <input
            data-autofocus="true"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search or jump to: members, journal, tags, screens..."
            aria-label="Search or jump to"
          />
          <kbd>Esc</kbd>
        </label>
        <div className="palette-results">
          {!trimmed && (
            <div className="palette-group">
              <span className="palette-group-label">Jump to</span>
              {navigation.map(([id, icon, label]) => (
                <button
                  key={id}
                  type="button"
                  className="palette-item"
                  onClick={() => pick(() => onNavigate(id))}
                >
                  <Icon name={icon} size={18} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
          {trimmed && !hasResults && (
            <p className="muted palette-empty">
              No members, journal entries, or tags match "{trimmed}".
            </p>
          )}
          {results.members.length > 0 && (
            <div className="palette-group">
              <span className="palette-group-label">Members</span>
              {results.members.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  className="palette-item"
                  onClick={() => pick(() => onOpenMember(member.id))}
                >
                  <Avatar member={member} />
                  <span>
                    <strong>{member.name}</strong>
                    <small>{member.role}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
          {results.journals.length > 0 && (
            <div className="palette-group">
              <span className="palette-group-label">Journal</span>
              {results.journals.map((journal) => (
                <button
                  key={journal.id}
                  type="button"
                  className="palette-item"
                  onClick={() => pick(() => onOpenJournal(journal.id))}
                >
                  <Icon name="journal" size={18} />
                  <span>
                    <strong>
                      {memberById.get(journal.memberId)?.name ?? 'Member'} ·{' '}
                      {formatDate(journal.timestamp)}
                    </strong>
                    <small>{journal.notes || '(no notes)'}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
          {results.tags.length > 0 && (
            <div className="palette-group">
              <span className="palette-group-label">Tags</span>
              {results.tags.map(({ tag, count }) => (
                <button
                  key={tag}
                  type="button"
                  className="palette-item"
                  onClick={() => pick(() => onOpenTag(tag))}
                >
                  <Icon name="journal" size={18} />
                  <span>
                    <strong>#{tag}</strong>
                    <small>{count} entries</small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function ShortcutsHelp({ onClose }) {
  const { cardRef, requestClose } = useModalDialog(onClose, false);
  const items = [
    ['Ctrl / Cmd + K', 'Search or jump to anything'],
    ['Ctrl / Cmd + Z', 'Undo the last change'],
    ['N', 'Write a journal entry'],
    ['M', 'Add a member'],
    ['F', 'Start a fronting session'],
    ['1 – 5', 'Go to home, members, fronts, journal, settings'],
    ['?', 'Show this list'],
    ['Esc', 'Close the current dialog'],
  ];
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <section
        className="modal-card shortcuts-card"
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
      >
        <div className="modal-heading">
          <h2 id="shortcuts-title">Keyboard shortcuts</h2>
          <button
            type="button"
            className="icon-button"
            onClick={requestClose}
            aria-label="Close"
          >
            <Icon name="close" />
          </button>
        </div>
        <p className="muted">
          Shortcuts work when you are not typing in a field.
        </p>
        <ul className="shortcut-list">
          {items.map(([keys, description]) => (
            <li key={keys}>
              <kbd>{keys}</kbd>
              <span>{description}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function App() {
  const [startup] = useState(getStartupState);
  const [data, setData] = useState(() => {
    const initial = startup.data;
    if (!initial) return initial;
    try {
      return validateState(initial);
    } catch {
      return initial;
    }
  });
  const [loadError, setLoadError] = useState(() => {
    if (startup.error) return startup.error;
    if (startup.data) {
      try {
        validateState(startup.data);
      } catch (error) {
        return error instanceof Error
          ? error.message
          : 'Unable to open local data.';
      }
    }
    return '';
  });
  const [navState, setNavState] = useState({
    index: 0,
    history: [
      { screen: 'home', memberId: null, journalId: null, frontFilter: 'all' },
    ],
  });
  const { index: navIndex, history: navHistory } = navState;
  const currentNav = navHistory[navIndex] ?? navHistory[0];
  const screen = currentNav.screen;
  const selectedMemberId = currentNav.memberId;
  const selectedJournalId = currentNav.journalId;
  const frontMemberFilter = currentNav.frontFilter;
  const [welcome, setWelcome] = useState(() =>
    startup.data ? !readStartedFlag() : true,
  );
  useEffect(() => {
    if (!readStartedFlag() && prefersLightScheme()) {
      setData((current) =>
        current && current.settings.darkMode
          ? { ...current, settings: { ...current.settings, darkMode: false } }
          : current,
      );
    }
    // Only applies on the very first launch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [modal, setModal] = useState(null);
  const [onboardStep, setOnboardStep] = useState(null);
  const [onboardMemberId, setOnboardMemberId] = useState(null);
  const [memberQuery, setMemberQuery] = useState('');
  const [journalQuery, setJournalQuery] = useState('');

  const [notice, setNotice] = useState(null);
  const [tutorialStep, setTutorialStep] = useState(null);
  const [editingFrontId, setEditingFrontId] = useState(null);
  const [frontMode, setFrontMode] = useState('live');
  const [editingJournalId, setEditingJournalId] = useState(null);
  const [undoCount, setUndoCount] = useState(0);
  const [undoDismissed, setUndoDismissed] = useState(false);
  const undoPastRef = useRef([]);
  const dataRef = useRef(data);
  dataRef.current = data;
  const [confirmRequest, setConfirmRequest] = useState(null);
  const confirmResolverRef = useRef(null);
  const [memberSort, setMemberSort] = useState('name');
  const [memberRole, setMemberRole] = useState('all');
  const [frontingOnly, setFrontingOnly] = useState(false);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [memberSelectMode, setMemberSelectMode] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState(() => new Set());
  const [journalSort, setJournalSort] = useState('newest');
  const [journalPage, setJournalPage] = useState(1);
  const [journalSelectMode, setJournalSelectMode] = useState(false);
  const [selectedJournalIds, setSelectedJournalIds] = useState(() => new Set());
  const [tagName, setTagName] = useState('');
  const [tagNewName, setTagNewName] = useState('');
  const [journalTagFilter, setJournalTagFilter] = useState('');
  const [bulkTagName, setBulkTagName] = useState('');
  const [notesSaveStatus, setNotesSaveStatus] = useState('saved');
  const notesPendingRef = useRef(false);
  const importInputRef = useRef(null);
  const [accentHex, setAccentHex] = useState(
    () => startup.data?.settings?.accent ?? '#895bfa',
  );
  const [storageBroken, setStorageBroken] = useState(false);
  const [openSettingsSection, setOpenSettingsSection] = useState(null);
  const [lastBackupAt, setLastBackupAt] = useState(() => {
    try {
      return localStorage.getItem('stellarlink.lastBackupAt') || '';
    } catch {
      return '';
    }
  });
  const now = LoadedTime();
  const memberTerm = data?.settings?.memberTerm || 'member';
  const memberTermPlural = memberTerm.endsWith('s')
    ? memberTerm
    : `${memberTerm}s`;
  const capitalize = (value) =>
    value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

  const askConfirm = useCallback((options) => {
    return new Promise((resolve) => {
      if (confirmResolverRef.current) confirmResolverRef.current(false);
      confirmResolverRef.current = resolve;
      setConfirmRequest({
        cancelLabel: 'Cancel',
        confirmLabel: 'Confirm',
        danger: false,
        ...options,
      });
    });
  }, []);

  const resolveConfirm = useCallback((confirmed) => {
    confirmResolverRef.current?.(confirmed);
    confirmResolverRef.current = null;
    setConfirmRequest(null);
  }, []);

  const handleConfirmCancel = useCallback(
    () => resolveConfirm(false),
    [resolveConfirm],
  );
  const handleConfirmAccept = useCallback(
    () => resolveConfirm(true),
    [resolveConfirm],
  );

  function showNotice(text, kind = 'success') {
    setNotice({ text, kind });
  }

  function pushUndoSnapshot(snapshot) {
    undoPastRef.current = pushUndo(
      undoPastRef.current,
      snapshot ?? dataRef.current ?? data,
    );
    setUndoCount(undoPastRef.current.length);
    setUndoDismissed(false);
  }

  function undoLast() {
    const { snapshot, past } = popUndo(undoPastRef.current);
    if (!snapshot) return;
    undoPastRef.current = past;
    setUndoCount(past.length);
    setData(snapshot);
    setSelectedMemberIds(new Set());
    setSelectedJournalIds(new Set());
    showNotice('Undone.');
  }

  useEffect(() => {
    if (!data) return;
    try {
      const saved = JSON.stringify(data);
      try {
        validateState(JSON.parse(saved));
      } catch (error) {
        setNotice({
          text: `Could not save: ${error instanceof Error ? error.message : 'data is invalid.'}`,
          kind: 'error',
        });
        return;
      }
      localStorage.setItem(STORAGE_KEY, saved);
      LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
      setLoadError('');
      setStorageBroken(false);
      if (notesPendingRef.current) {
        notesPendingRef.current = false;
        setNotesSaveStatus('saved');
      }
    } catch (error) {
      notesPendingRef.current = false;
      setNotesSaveStatus('save failed');
      setStorageBroken(true);
      setNotice({
        text: `Could not save local data: ${error instanceof Error ? error.message : 'storage unavailable'}. Your latest changes are still in this window — export a backup from Settings before closing.`,
        kind: 'error',
      });
    }
  }, [data]);

  useEffect(() => {
    if (!notice || notice.kind === 'error') return;
    const timer = setTimeout(() => setNotice(null), 8000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (data?.settings?.accent) setAccentHex(data.settings.accent);
  }, [data?.settings?.accent]);

  const memberById = useMemo(
    () => new Map((data?.members ?? []).map((member) => [member.id, member])),
    [data?.members],
  );
  const frontOverview = useMemo(
    () => (data ? getFrontOverview(data) : { ongoing: [], entries: [] }),
    [data],
  );
  const frontingMembers = useMemo(
    () => frontOverview.ongoing.map((entry) => entry.member),
    [frontOverview],
  );
  const visibleFrontEntries = useMemo(
    () =>
      frontOverview.entries.filter(
        (entry) =>
          frontMemberFilter === 'all' || entry.memberId === frontMemberFilter,
      ),
    [frontOverview.entries, frontMemberFilter],
  );
  const recentJournals = useMemo(
    () =>
      [...(data?.journals ?? [])]
        .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
        .slice(0, 4)
        .map((journal) => ({
          journal,
          member: memberById.get(journal.memberId),
        }))
        .filter((entry) => entry.member),
    [data?.journals, memberById],
  );
  const selectedMember = selectedMemberId
    ? memberById.get(selectedMemberId)
    : null;
  const selectedStats =
    selectedMember && data
      ? getMemberStats(data, selectedMember.id, now)
      : null;
  const selectedOpenSession = selectedMember
    ? (data?.frontingSessions ?? []).find(
        (s) => s.memberId === selectedMember.id && !s.endedAt,
      )
    : null;
  const selectedJournal = selectedJournalId
    ? (data?.journals ?? []).find((journal) => journal.id === selectedJournalId)
    : null;
  const memberFrontTimeline = useMemo(() => {
    if (!selectedMemberId || !data) return [];
    return getFrontTimeline(data, selectedMemberId, now);
  }, [selectedMemberId, data, now]);
  const frontingMode = data?.settings?.frontingMode ?? 'multiple';
  const memberFrontGroups = useMemo(
    () => groupFrontEntries(visibleFrontEntries),
    [visibleFrontEntries],
  );

  function startApp() {
    try {
      localStorage.setItem('stellarlink.started', 'yes');
    } catch (error) {
      showNotice(
        `Could not save startup preference: ${error instanceof Error ? error.message : 'storage unavailable'}`,
        'error',
      );
    }
    setWelcome(false);
    if ((dataRef.current?.members?.length ?? 0) === 0) {
      setOnboardStep(0);
    }
  }

  function retryStartup() {
    const result = getStartupState();
    let nextData = result.data;
    let nextError = result.error;
    if (nextData) {
      try {
        nextData = validateState(nextData);
      } catch (error) {
        nextData = null;
        nextError =
          error instanceof Error ? error.message : 'Unable to open local data.';
      }
    }
    setData(nextData);
    setLoadError(nextError);
  }

  function recordBackup() {
    const stamp = new Date().toISOString();
    setLastBackupAt(stamp);
    try {
      localStorage.setItem('stellarlink.lastBackupAt', stamp);
    } catch {
      // The reminder is best-effort only.
    }
  }

  function closeOnboarding() {
    setOnboardStep(null);
  }

  function onboardingAddMember(name, role, frontNow) {
    const created = createMember(name, role);
    const ts = new Date().toISOString();
    setData((current) => {
      let next = { ...current, members: [...current.members, created] };
      if (frontNow) next = setFront(next, created.id, ts);
      return next;
    });
    setOnboardMemberId(created.id);
    setOnboardStep(2);
  }

  function onboardingSetFront(memberId) {
    setData((current) => setFront(current, memberId));
  }

  function onboardingNameSystem(name) {
    setData((current) => ({
      ...current,
      systemProfile: { ...current.systemProfile, name: name.slice(0, 120) },
    }));
  }

  function openMemberFromPalette(memberId) {
    const member = (dataRef.current?.members ?? []).find(
      (item) => item.id === memberId,
    );
    if (!member) return;
    pushNav({
      screen: 'member',
      memberId,
      journalId: null,
      frontFilter: 'all',
    });
  }

  function openJournalFromPalette(journalId) {
    pushNav({
      screen: 'journal-detail',
      memberId: null,
      journalId,
      frontFilter: 'all',
    });
  }

  function openTagFromPalette(tag) {
    setJournalTagFilter(tag);
    setJournalPage(1);
    pushNav({
      screen: 'journal',
      memberId: null,
      journalId: null,
      frontFilter: 'all',
    });
  }

  function setFrontFilter(value) {
    setNavState((current) => {
      const base = current.history.slice(0, current.index + 1);
      base[base.length - 1] = {
        ...base[base.length - 1],
        frontFilter: value,
      };
      return { ...current, history: base };
    });
  }

  function pushNav(entry) {
    setNavState((current) => {
      const base = current.history.slice(0, current.index + 1);
      const last = base[base.length - 1];
      if (
        last &&
        last.screen === entry.screen &&
        last.memberId === entry.memberId &&
        last.journalId === entry.journalId &&
        last.frontFilter === entry.frontFilter
      ) {
        return current;
      }
      const history = [...base, entry].slice(-50);
      return { history, index: history.length - 1 };
    });
  }

  function goBack() {
    setNavState((current) =>
      current.index > 0 ? { ...current, index: current.index - 1 } : current,
    );
  }

  function goForward() {
    setNavState((current) =>
      current.index < current.history.length - 1
        ? { ...current, index: current.index + 1 }
        : current,
    );
  }

  async function clearBrokenData() {
    const confirmed = await askConfirm({
      title: 'Remove unreadable local data?',
      message:
        'Remove the unreadable local data and start with an empty system? This cannot be undone.',
      confirmLabel: 'Remove local data',
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
      LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
      localStorage.removeItem('stellarlink.started');
      setData(createInitialState());
      setLoadError('');
      setWelcome(true);
    } catch (error) {
      setLoadError(
        `Could not clear local data: ${error instanceof Error ? error.message : 'storage unavailable'}`,
      );
    }
  }

  function finishTutorial() {
    setTutorialStep(null);
  }

  function advanceTutorial() {
    if (tutorialStep === tutorialSteps.length - 1) {
      finishTutorial();
    } else {
      setTutorialStep((step) => step + 1);
    }
  }

  function handleNotesEditing() {
    notesPendingRef.current = true;
    setNotesSaveStatus('saving…');
  }

  function saveMemberNotes(memberId, notes) {
    notesPendingRef.current = true;
    setData((current) => updateMemberNotes(current, memberId, notes));
  }

  function togglePinnedMember(member) {
    pushUndoSnapshot();
    setData((current) => togglePinned(current, member.id));
    showNotice(
      member.pinned
        ? `${member.name} removed from pinned.`
        : `${member.name} added to pinned.`,
    );
  }

  function saveFrontEntry(memberIds, startedAt, endedAt, entryId = null) {
    try {
      const current = dataRef.current ?? data;
      const next =
        entryId !== null
          ? updateFrontSessionGroup(current, entryId, {
              memberId: memberIds[0],
              startedAt,
              endedAt,
            })
          : createFrontEntry(current, memberIds, startedAt, endedAt);
      validateState(next);
      pushUndoSnapshot();
      setData(next);
      showNotice(
        entryId !== null
          ? 'Front entry updated.'
          : endedAt
            ? 'Past fronting session added.'
            : 'Fronting session started.',
      );
      setModal(null);
      setEditingFrontId(null);
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : 'Could not save front entry.',
        'error',
      );
    }
  }

  async function removeFrontEntry(sessionId) {
    const confirmed = await askConfirm({
      title: 'Delete front entry?',
      message:
        'Delete this fronting session from the timeline? You can undo this right away with undo, until you close the app.',
      confirmLabel: 'Delete entry',
      danger: true,
    });
    if (!confirmed) return;
    pushUndoSnapshot();
    setData((current) => deleteFrontEntry(current, sessionId));
    showNotice('Front entry deleted.');
  }

  async function endFronting() {
    const confirmed = await askConfirm({
      title: 'End fronting?',
      message:
        'End fronting for everyone who is fronting? Open sessions will be closed now.',
      confirmLabel: 'End fronting',
    });
    if (!confirmed) return;
    pushUndoSnapshot();
    setData((current) => applyEndFronting(current));
    showNotice('Fronting ended.');
  }

  function applyFrontingChange(updater, message) {
    pushUndoSnapshot();
    setData(updater);
    showNotice(message);
  }

  function changeFrontingMember(memberId) {
    const member = (dataRef.current?.members ?? []).find(
      (item) => item.id === memberId && !item.deletedAt,
    );
    if (!member) return;
    const isFronting = (dataRef.current?.frontingMemberIds ?? []).includes(
      memberId,
    );
    if (isFronting) {
      applyFrontingChange(
        (current) => removeFront(current, memberId),
        `${member.name} is no longer fronting.`,
      );
      return;
    }
    if (frontingMode === 'single') {
      const currentFronters = dataRef.current?.frontingMemberIds ?? [];
      if (currentFronters.length > 0) {
        applyFrontingChange(
          (current) => switchFront(current, memberId),
          `Switched to ${member.name}.`,
        );
        return;
      }
    }
    applyFrontingChange(
      (current) => setFront(current, memberId),
      `${member.name} is now fronting.`,
    );
  }

  function saveJournal(memberId, notes, tags, linkedMemberIds = [], timestamp) {
    const wasEditing = editingJournalId;
    const base = dataRef.current ?? data;
    try {
      let next;
      if (wasEditing) {
        next = {
          ...base,
          journals: base.journals.map((journal) =>
            journal.id === wasEditing
              ? updateLog(journal, {
                  memberId,
                  notes,
                  tags,
                  linkedMemberIds,
                  ...(timestamp ? { timestamp } : {}),
                })
              : journal,
          ),
        };
      } else {
        const journal = {
          ...createJournal(memberId, notes, tags, linkedMemberIds, {
            timestamp,
          }),
          frontingMemberIds: [...(base.frontingMemberIds ?? [])],
        };
        next = { ...base, journals: [journal, ...base.journals] };
      }
      validateState(next);
      pushUndoSnapshot();
      setData(next);
      setModal(null);
      setEditingJournalId(null);
      showNotice(
        wasEditing ? 'Journal updated.' : 'Journal entry saved on this device.',
      );
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : 'Could not save journal.',
        'error',
      );
      throw error;
    }
  }

  function saveMember(name, role, options = {}) {
    try {
      const member = createMember(name, role);
      const ts = new Date().toISOString();
      const base = dataRef.current ?? data;
      let next = { ...base, members: [...base.members, member] };
      if (options.startFronting) next = setFront(next, member.id, ts);
      validateState(next);
      pushUndoSnapshot();
      setData(next);
      setModal(null);
      showNotice(
        options.startFronting
          ? `${member.name} was added and is fronting.`
          : `${member.name} was added.`,
      );
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : 'Could not add member.',
        'error',
      );
      throw error;
    }
  }

  function editJournal(journal) {
    setEditingJournalId(journal.id);
    setModal('journal');
  }

  async function deleteJournal(journalId) {
    const confirmed = await askConfirm({
      title: 'Delete journal entry?',
      message:
        'Delete this journal entry? You can undo it right away with undo, until you close the app.',
      confirmLabel: 'Delete entry',
      danger: true,
    });
    if (!confirmed) return;
    pushUndoSnapshot();
    setData((current) => ({
      ...current,
      journals: current.journals.filter((journal) => journal.id !== journalId),
    }));
    if (screen === 'journal-detail') goBack();
    showNotice('Journal entry deleted.');
  }

  async function archiveMember(member) {
    const confirmed = await askConfirm({
      title: 'Archive member?',
      message: `Move ${member.name} to archived members? You can restore them later from Settings.`,
      confirmLabel: 'Archive member',
    });
    if (!confirmed) return;
    pushUndoSnapshot();
    setData((current) => applyArchiveMember(current, member.id));
    pushNav({
      screen: 'members',
      memberId: null,
      journalId: null,
      frontFilter: 'all',
    });
    showNotice(`${member.name} was archived.`);
  }

  async function softDeleteSelectedMember(member) {
    const confirmed = await askConfirm({
      title: 'Delete member?',
      message: `Move ${member.name} to recently deleted? You can restore them later from Settings.`,
      confirmLabel: 'Delete member',
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    pushUndoSnapshot();
    setData((current) => softDeleteMember(current, member.id));
    pushNav({
      screen: 'members',
      memberId: null,
      journalId: null,
      frontFilter: 'all',
    });
    showNotice(`${member.name} was moved to recently deleted.`);
  }

  function restoreMember(memberId) {
    pushUndoSnapshot();
    setData((current) => applyRestoreArchivedMember(current, memberId));
    showNotice('Member restored.');
  }

  function restoreDeleted(memberId) {
    pushUndoSnapshot();
    setData((current) => restoreDeletedMember(current, memberId));
    showNotice('Member restored from recently deleted.');
  }

  async function permanentlyDeleteArchivedMember(memberId) {
    const member = (data?.archivedMembers ?? []).find(
      (item) => item.id === memberId,
    );
    const confirmed = await askConfirm({
      title: 'Delete permanently?',
      message: `Permanently delete ${member?.name ?? 'this archived member'}? Their logs and journal entries are deleted too, and other journal entries lose any link to them. Undo can bring it back until you close the app.`,
      confirmLabel: 'Delete permanently',
      danger: true,
    });
    if (!confirmed) return;
    pushUndoSnapshot();
    setData((current) => permanentlyDeleteMember(current, memberId));
    showNotice('Archived member permanently deleted.');
  }

  async function permanentlyDeleteDeletedMember(member) {
    const confirmed = await askConfirm({
      title: 'Delete permanently?',
      message: `Permanently delete ${member.name}? Their logs and journal entries are deleted too, and other journal entries lose any link to them. Undo can bring it back until you close the app.`,
      confirmLabel: 'Delete permanently',
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    pushUndoSnapshot();
    setData((current) => permanentlyDeleteMember(current, member.id));
    showNotice('Member permanently deleted.');
  }

  function saveProfile(memberId, updates) {
    const nextState = updateMemberProfile(
      dataRef.current ?? data,
      memberId,
      updates,
    );
    validateState(nextState);
    pushUndoSnapshot();
    setData(nextState);
    setModal(null);
    showNotice('Profile saved on this device.');
  }

  function updateSystemProfile(updates) {
    setData((current) => ({
      ...current,
      systemProfile: { ...current.systemProfile, ...updates },
    }));
  }

  async function exportData() {
    const confirmed = await askConfirm({
      title: 'Export a backup?',
      message:
        'This creates a plaintext backup file containing member names, notes, and journal entries, plus your settings. Anyone who can open the file can read it. Keep backups private, and store them somewhere safe.',
      confirmLabel: 'Export a backup',
    });
    if (!confirmed) {
      return;
    }
    try {
      const json = JSON.stringify(
        { ...data, exportedAt: new Date().toISOString() },
        null,
        2,
      );
      const file = new Blob([json], { type: 'application/json' });
      const fileName = `stellarlink-backup-${new Date().toISOString().slice(0, 10)}.json`;
      if (typeof window.showSaveFilePicker === 'function') {
        const handle = await window.showSaveFilePicker({
          suggestedName: fileName,
          types: [
            {
              description: 'Stellarlink backup',
              accept: { 'application/json': ['.json'] },
            },
          ],
        });
        const writable = await handle.createWritable();
        await writable.write(file);
        await writable.close();
      } else {
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      recordBackup();
      showNotice('A backup was saved to your device.');
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      showNotice(
        `Could not export backup: ${error instanceof Error ? error.message : 'unknown error'}`,
        'error',
      );
    }
  }

  async function importData(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_BYTES) {
        throw new Error(
          `That file is ${formatBytes(file.size)}. Backups must be smaller than ${formatBytes(MAX_BACKUP_BYTES)}.`,
        );
      }
      const imported = validateState(
        migrateState(JSON.parse(await file.text())),
      );
      const confirmed = await askConfirm({
        title: 'Import a backup?',
        message: `This backup contains ${imported.members.length} ${memberTermPlural}, ${imported.journals.length} journal entries and ${imported.frontingSessions?.length ?? 0} fronting sessions. Importing replaces all current data on this device. Undo is available right away, until you close the app.`,
        confirmLabel: 'Import a backup',
        danger: true,
      });
      if (!confirmed) return;
      pushUndoSnapshot();
      setData(imported);
      showNotice('Backup imported on this device.');
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : 'Could not import backup.',
        'error',
      );
    }
  }

  async function clearData() {
    const confirmed = await askConfirm({
      title: 'Clear local data?',
      message: `Delete all ${memberTermPlural}, journal entries, archived and deleted ${memberTermPlural}, and reset your system profile from this device? Your appearance settings are kept. Undo is available right away, until you close the app.`,
      confirmLabel: 'Clear local data',
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    pushUndoSnapshot();
    setData(createClearedState(data));
    pushNav({
      screen: 'home',
      memberId: null,
      journalId: null,
      frontFilter: 'all',
    });
    setOnboardStep(null);
    showNotice('Local data cleared.');
  }

  function openMember(memberId) {
    pushNav({
      screen: 'member',
      memberId,
      journalId: null,
      frontFilter: 'all',
    });
  }

  useEffect(() => {
    if (welcome || loadError || !data) return undefined;
    function handleKeyDown(event) {
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (event.key === 'Escape') {
        if (modal && !confirmRequest) {
          if (modal === 'search' || modal === 'shortcuts') setModal(null);
        }
        return;
      }
      if (modal || onboardingStep !== null || tutorialStep !== null) return;
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setModal('search');
        return;
      }
      if (mod && event.key.toLowerCase() === 'z' && !event.shiftKey) {
        if (!typing) {
          event.preventDefault();
          undoLast();
        }
        return;
      }
      if (mod || event.altKey) return;
      if (typing) return;
      const key = event.key;
      if (key === '?' || (key === '/' && event.shiftKey)) {
        event.preventDefault();
        setModal('shortcuts');
      } else if (key === 'n' || key === 'N') {
        event.preventDefault();
        setEditingJournalId(null);
        setModal('journal');
      } else if (key === 'm' || key === 'M') {
        event.preventDefault();
        setModal('member');
      } else if (key === 'f' || key === 'F') {
        event.preventDefault();
        setEditingFrontId(null);
        setFrontMode('live');
        setModal('front');
      } else if (key >= '1' && key <= '5') {
        const targetScreen = [
          'home',
          'members',
          'fronting',
          'journal',
          'settings',
        ][Number(key) - 1];
        event.preventDefault();
        pushNav({
          screen: targetScreen,
          memberId: null,
          journalId: null,
          frontFilter: 'all',
        });
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  });

  function navigate(nextScreen) {
    pushNav({
      screen: nextScreen,
      memberId: null,
      journalId: null,
      frontFilter: 'all',
    });
  }

  function openJournal(journalId) {
    pushNav({
      screen: 'journal-detail',
      memberId: null,
      journalId,
      frontFilter: 'all',
    });
  }

  function toggleMemberSelection(memberId) {
    setSelectedMemberIds((current) => {
      const next = new Set(current);
      if (next.has(memberId)) next.delete(memberId);
      else next.add(memberId);
      return next;
    });
  }

  function toggleJournalSelection(journalId) {
    setSelectedJournalIds((current) => {
      const next = new Set(current);
      if (next.has(journalId)) next.delete(journalId);
      else next.add(journalId);
      return next;
    });
  }

  async function runBulkMembers(action) {
    const ids = [...selectedMemberIds];
    if (ids.length === 0) return;
    if (action === 'archive') {
      const confirmed = await askConfirm({
        title: 'Archive members?',
        message: `Archive ${ids.length} selected members? You can restore them from Settings.`,
        confirmLabel: 'Archive members',
      });
      if (!confirmed) return;
      pushUndoSnapshot();
      setData(bulkArchiveMembers(data, ids));
      setNotice(`${ids.length} members archived.`);
    } else if (action === 'delete') {
      const confirmed = await askConfirm({
        title: 'Delete members?',
        message: `Move ${ids.length} selected members to recently deleted? You can restore them from Settings.`,
        confirmLabel: 'Delete members',
        danger: true,
      });
      if (!confirmed) {
        return;
      }
      pushUndoSnapshot();
      setData(bulkDeleteMembers(data, ids));
      showNotice(
        `${ids.length} ${memberTermPlural} moved to recently deleted.`,
      );
    } else if (action === 'pinned') {
      let next = data;
      for (const id of ids) {
        const member = next.members.find((m) => m.id === id);
        if (member && member.pinned !== true) next = togglePinned(next, id);
      }
      pushUndoSnapshot();
      setData(next);
      showNotice(`${ids.length} ${memberTermPlural} pinned.`);
    }
    setSelectedMemberIds(new Set());
    setMemberSelectMode(false);
  }

  async function runBulkJournals(action) {
    const ids = [...selectedJournalIds];
    if (ids.length === 0) return;
    if (action === 'delete') {
      const confirmed = await askConfirm({
        title: 'Delete journal entries?',
        message: `Delete ${ids.length} selected journal entries? You can undo right away, until you close the app.`,
        confirmLabel: 'Delete entries',
        danger: true,
      });
      if (!confirmed) {
        return;
      }
      pushUndoSnapshot();
      setData(bulkDeleteJournals(data, ids));
      showNotice(`${ids.length} journal entries deleted.`);
      setJournalPage(1);
    } else if (action === 'tag') {
      const tag = bulkTagName.trim();
      if (!tag) {
        showNotice('Enter a tag to add.', 'error');
        return;
      }
      pushUndoSnapshot();
      setData(bulkAddTag(data, { journalIds: ids }, tag));
      setBulkTagName('');
      showNotice(`Tag added to ${ids.length} entries.`);
    }
    setSelectedJournalIds(new Set());
    setJournalSelectMode(false);
  }

  async function mergeDuplicateGroup(group) {
    const [keepId, ...restIds] = group.memberIds;
    const keep = memberById.get(keepId);
    const others = restIds
      .map((id) => memberById.get(id)?.name)
      .filter(Boolean)
      .join(', ');
    const confirmed = await askConfirm({
      title: 'Merge duplicate members?',
      message: `Merge ${others} into ${keep?.name}? Their logs, journal entries, and fronting history move to ${keep?.name}.`,
      confirmLabel: 'Merge members',
    });
    if (!confirmed) {
      return;
    }
    pushUndoSnapshot();
    let next = data;
    for (const mergeId of restIds) next = mergeMembers(next, keepId, mergeId);
    setData(next);
    if (restIds.includes(selectedMemberId)) {
      setNavState((current) => {
        const base = current.history.slice(0, current.index + 1);
        base[base.length - 1] = {
          ...base[base.length - 1],
          memberId: keepId,
        };
        return { ...current, history: base };
      });
    }
    showNotice('Duplicate members merged.');
  }

  function applyTagRename() {
    const from = tagName.trim();
    const to = tagNewName.trim();
    if (!from || !to) {
      showNotice(
        'Choose a tag and enter its new name or an existing tag to merge into.',
        'error',
      );
      return;
    }
    pushUndoSnapshot();
    setData(renameTag(data, from, to));
    setTagName('');
    setTagNewName('');
    showNotice('Tag updated across journal entries.');
  }

  async function applyTagDelete() {
    const from = tagName.trim();
    if (!from) {
      showNotice('Choose a tag to delete.', 'error');
      return;
    }
    const confirmed = await askConfirm({
      title: 'Delete tag?',
      message: `Remove the "${from}" tag from all entries? You can undo right away, until you close the app.`,
      confirmLabel: 'Delete tag',
      danger: true,
    });
    if (!confirmed) return;
    pushUndoSnapshot();
    setData(deleteTag(data, from));
    setTagName('');
    showNotice('Tag deleted.');
  }

  const visibleMembers = data
    ? filterMembers(data, {
        query: memberQuery,
        role: memberRole,
        frontingOnly,
        pinnedOnly,
        sort: memberSort,
      })
    : [];
  const memberRoles = data ? listMemberRoles(data) : [];
  const duplicateGroups = data ? findDuplicateMembers(data) : [];
  const allTags = data ? listTags(data) : [];
  const deletedMembers = (data?.members ?? []).filter((m) => m.deletedAt);
  const pinnedMembers = (data?.members ?? []).filter(
    (m) => m.pinned && !m.deletedAt,
  );
  const checkIn = data ? getCheckInStatus(data, now) : null;

  const pagedJournals = useMemo(() => {
    if (!data) return { items: [], page: 1, pageCount: 1, total: 0 };
    const searched = searchJournals(data, journalQuery).filter(
      (journal) => !journalTagFilter || journal.tags.includes(journalTagFilter),
    );
    const sorted = sortJournals(searched, memberById, journalSort);
    return paginate(sorted, journalPage, 10);
  }, [
    data,
    journalQuery,
    memberById,
    journalSort,
    journalPage,
    journalTagFilter,
  ]);
  const visibleJournals = pagedJournals.items;

  if (loadError || !data) {
    return (
      <main className="startup-recovery">
        <span className="brand-star">✦</span>
        <h1>Couldn't open your system data</h1>
        <p>{loadError || 'Local data is not available.'}</p>
        <p className="muted">
          Your saved data has not been changed. Try again, or remove the
          unreadable local data to start fresh.
        </p>
        <div className="recovery-actions">
          <button className="primary-button" onClick={retryStartup}>
            Try again
          </button>
          <button className="text-button" onClick={clearBrokenData}>
            Remove unreadable local data
          </button>
        </div>
        {confirmRequest && (
          <ConfirmDialog
            request={confirmRequest}
            onCancel={handleConfirmCancel}
            onConfirm={handleConfirmAccept}
          />
        )}
      </main>
    );
  }

  if (welcome) {
    return (
      <main className="welcome-screen">
        <div className="welcome-copy">
          <p className="eyebrow">A private space for your system</p>
          <h1>Stellarlink</h1>
          <p>Plural system tracker</p>
          <div className="welcome-rule" />
          <small>Log · organize · understand</small>
          <button
            className="primary-button welcome-continue"
            onClick={() => startApp()}
          >
            Get started
          </button>
          <small className="welcome-foot">
            No accounts. No cloud. Everything stays on this device.
          </small>
        </div>
      </main>
    );
  }

  const isLight = !data.settings.darkMode;
  const accentText = getReadableAccent(
    data.settings.highContrast
      ? isLight
        ? '#000000'
        : '#ffd23f'
      : data.settings.accent,
    isLight,
  );
  const greetingName =
    data.systemProfile.name.trim() ||
    (data.settings.systemTerm || 'system').trim() ||
    'system';
  const homeFrontStats = getFrontStats(data, now);
  const activeScreenId =
    screen === 'member'
      ? 'members'
      : screen === 'journal-detail'
        ? 'journal'
        : screen;

  function startFrontSession(memberIds, startedAt, mode) {
    const base = dataRef.current ?? data;
    try {
      const next =
        mode === 'live' && startedAt === undefined
          ? memberIds.reduce((state, id) => setFront(state, id), base)
          : createFrontEntry(base, memberIds, startedAt, '');
      validateState(next);
      pushUndoSnapshot();
      setData(next);
      showNotice(
        mode === 'live'
          ? memberIds.length === 1
            ? `${memberById.get(memberIds[0])?.name ?? 'Member'} is now fronting.`
            : 'Fronting session started.'
          : 'Past fronting session added.',
      );
      setModal(null);
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : 'Could not save front entry.',
        'error',
      );
    }
  }

  return (
    <div
      className={`app-shell ${isLight ? 'light-theme' : ''} ${
        data.settings.highContrast ? 'high-contrast' : ''
      }`}
      style={{
        '--accent': data.settings.accent,
        '--accent-soft': `${data.settings.accent}30`,
        '--accent-text': accentText,
        '--app-font-size': `${data.settings.fontSize}px`,
        '--app-font-family': data.settings.fontChoice,
      }}
    >
      <ConfirmContext.Provider value={askConfirm}>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <aside className="sidebar">
          <button className="brand-lockup" onClick={() => navigate('home')}>
            <span className="brand-star" aria-hidden="true">
              ✦
            </span>
            <span>Stellarlink</span>
          </button>
          <p className="sidebar-caption">Your private system space</p>
          <nav className="side-nav" aria-label="Main navigation">
            {navigation.map(([id, icon, label]) => (
              <button
                className={activeScreenId === id ? 'active' : ''}
                key={id}
                aria-current={activeScreenId === id ? 'page' : undefined}
                onClick={() => navigate(id)}
              >
                <Icon name={icon} size={20} />
                {label}
              </button>
            ))}
          </nav>
          <div className="sidebar-foot">
            <span className="privacy-dot" aria-hidden="true" />
            Stored only on this device
          </div>
        </aside>

        <main className="main-area" id="main-content">
          <div className="toolbar">
            <div className="toolbar-nav">
              <button
                type="button"
                className="icon-button"
                onClick={goBack}
                disabled={navIndex <= 0}
                aria-label="Back"
                title="Back"
              >
                <Icon name="back" />
              </button>
              <button
                type="button"
                className="icon-button"
                onClick={goForward}
                disabled={navIndex >= navHistory.length - 1}
                aria-label="Forward"
                title="Forward"
              >
                <Icon name="forward" />
              </button>
            </div>
            <button
              type="button"
              className="toolbar-search"
              onClick={() => setModal('search')}
              aria-label="Search or jump to (Ctrl+K)"
            >
              <Icon name="search" size={18} />
              <span>Search or jump to…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={() =>
                pushNav({
                  screen: 'fronting',
                  memberId: null,
                  journalId: null,
                  frontFilter: 'all',
                })
              }
              aria-label="Open front timeline"
              title="Front timeline"
            >
              <Icon name="fronts" />
            </button>
          </div>

          {notice && (
            <div
              className={`notice ${notice.kind === 'error' ? 'notice-error' : ''}`}
              role={notice.kind === 'error' ? 'alert' : 'status'}
            >
              <span>{notice.text}</span>
              <button
                aria-label="Dismiss message"
                title="Dismiss message"
                onClick={() => setNotice(null)}
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          )}
          {undoCount > 0 && !undoDismissed && (
            <div className="undo-bar" role="status">
              <span>
                Undo is available for your last change{undoCount > 1 ? 's' : ''}{' '}
                — only until you close or reload the app.
              </span>
              <button type="button" onClick={undoLast}>
                Undo
              </button>
              <button
                type="button"
                aria-label="Dismiss undo bar"
                title="Dismiss"
                onClick={() => setUndoDismissed(true)}
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          )}

          {screen === 'home' && (
            <>
              <Header
                title={
                  <>
                    <span className="muted">
                      {now.getHours() < 12
                        ? 'Good morning,'
                        : now.getHours() < 18
                          ? 'Good afternoon,'
                          : 'Good evening,'}
                    </span>
                    <br />
                    {greetingName}
                  </>
                }
              />
              {data.members.length === 0 ? (
                <section className="overview-card first-run-card">
                  <div className="overview-icon" aria-hidden="true">
                    ✦
                  </div>
                  <div className="first-run-copy">
                    <h2>Your system space is ready</h2>
                    <p className="muted">
                      Add your first {memberTerm} to get started. Journal
                      entries and fronting sessions will show up here.
                    </p>
                    <div className="first-run-actions">
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => setModal('member')}
                      >
                        Add your first {memberTerm}
                      </button>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => setOnboardStep(0)}
                      >
                        Set up your system
                      </button>
                    </div>
                  </div>
                </section>
              ) : (
                <>
                  <section className="overview-card">
                    {data.systemProfile.avatarUrl ? (
                      <img
                        className="system-avatar"
                        src={data.systemProfile.avatarUrl}
                        alt=""
                        style={{
                          borderColor:
                            data.systemProfile.color || data.settings.accent,
                        }}
                      />
                    ) : (
                      <div
                        className="overview-icon"
                        aria-hidden="true"
                        style={{ color: data.systemProfile.color }}
                      >
                        ✦
                      </div>
                    )}
                    <div>
                      <strong>{data.members.length}</strong>
                      <span>{memberTermPlural} in your system</span>
                      {(data.systemProfile.name.trim() ||
                        data.systemProfile.tag.trim()) && (
                        <small className="system-home-line">
                          {data.systemProfile.name.trim()}
                          {data.systemProfile.tag.trim()
                            ? ` · ${data.systemProfile.tag.trim()}`
                            : ''}
                        </small>
                      )}
                    </div>
                    <div className="current-front">
                      <strong>Current front</strong>
                      {frontingMembers.length > 0 ? (
                        <div className="fronting-list">
                          {frontOverview.ongoing.map((entry) => (
                            <div className="fronting-row" key={entry.memberId}>
                              <Avatar member={entry.member} />
                              <span>
                                <strong>{entry.member.name}</strong>
                                <small>
                                  {entry.startedAt
                                    ? `since ${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)} · ${formatDuration(entry.durationMs)}`
                                    : 'fronting'}
                                </small>
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span>No one is fronting right now</span>
                      )}
                      {frontingMembers.length > 0 && (
                        <button
                          type="button"
                          className="inline-link front-end-link"
                          onClick={endFronting}
                        >
                          End all fronting
                        </button>
                      )}
                    </div>
                  </section>
                  {homeFrontStats.members.length > 0 && (
                    <section className="content-section">
                      <h2>Fronting stats</h2>
                      <div className="front-stats">
                        <div
                          className="week-bars"
                          aria-label="Fronting time over the last 7 days"
                        >
                          {homeFrontStats.week.map((day) => (
                            <div
                              key={day.dayMs}
                              className="week-bar"
                              title={`${formatDate(new Date(day.dayMs).toISOString())}: ${day.totalMs ? formatDuration(day.totalMs) : 'none'}`}
                            >
                              <div
                                className="week-bar-fill"
                                style={{
                                  height: `${Math.round(
                                    Math.min(
                                      1,
                                      day.totalMs /
                                        Math.max(
                                          1,
                                          ...homeFrontStats.week.map(
                                            (d) => d.totalMs,
                                          ),
                                        ),
                                    ) * 100,
                                  )}%`,
                                }}
                              />
                              <small>
                                {new Date(day.dayMs).toLocaleDateString([], {
                                  weekday: 'narrow',
                                })}
                              </small>
                            </div>
                          ))}
                        </div>
                        <ul className="front-share-list">
                          {homeFrontStats.members.map(({ member, totalMs }) => (
                            <li key={member.id}>
                              <Avatar member={member} />
                              <span>{member.name}</span>
                              <small>{formatDuration(totalMs)}</small>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </section>
                  )}
                </>
              )}
              {checkIn?.due && (
                <section className="checkin-banner">
                  <div>
                    <strong>Time for a check-in</strong>
                    <span>
                      {checkIn.lastActivityAt
                        ? `Last activity ${formatDate(checkIn.lastActivityAt)} · ${formatTime(checkIn.lastActivityAt)}.`
                        : 'No activity recorded yet.'}
                    </span>
                  </div>
                  <div className="checkin-actions">
                    <button
                      type="button"
                      className="pill-button"
                      onClick={() => setModal('journal')}
                    >
                      Write journal entry
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => {
                        setData((current) => dismissCheckIn(current));
                        showNotice('Check-in reminder reset for next time.');
                      }}
                    >
                      Dismiss
                    </button>
                  </div>
                </section>
              )}
              {pinnedMembers.length > 0 && (
                <section className="content-section">
                  <h2>Pinned</h2>
                  <div className="pinned-chips">
                    {pinnedMembers.map((member) => (
                      <button
                        key={member.id}
                        type="button"
                        className="pill-button"
                        onClick={() => openMember(member.id)}
                      >
                        <Icon name="star" size={14} /> {member.name}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {data.members.length > 0 && (
                <section className="content-section">
                  <h2>Shortcuts</h2>
                  <div className="action-grid">
                    <button
                      type="button"
                      className="action-tile"
                      onClick={() => {
                        setEditingFrontId(null);
                        setFrontMode('live');
                        setModal('front');
                      }}
                    >
                      <Icon name="play" size={22} />
                      Start fronting
                    </button>
                    <button
                      type="button"
                      className="action-tile"
                      onClick={() => navigate('fronting')}
                    >
                      <Icon name="fronts" size={22} />
                      Front timeline
                    </button>
                    <button
                      type="button"
                      className="action-tile"
                      onClick={() => setModal('journal')}
                    >
                      <Icon name="pencil" size={22} />
                      Write journal entry
                    </button>
                    <button
                      type="button"
                      className="action-tile"
                      onClick={() =>
                        pushNav({
                          screen: 'members',
                          memberId: null,
                          journalId: null,
                          frontFilter: 'all',
                        })
                      }
                    >
                      <Icon name="members" size={22} />
                      View {memberTermPlural}
                    </button>
                  </div>
                </section>
              )}
              {data.members.length > 0 && (
                <section className="content-section">
                  <div className="section-heading">
                    <h2>Recent journal entries</h2>
                    <button
                      type="button"
                      className="inline-link"
                      onClick={() =>
                        pushNav({
                          screen: 'journal',
                          memberId: null,
                          journalId: null,
                          frontFilter: 'all',
                        })
                      }
                    >
                      View all
                    </button>
                  </div>
                  {recentJournals.length > 0 ? (
                    <div className="log-list">
                      {recentJournals.map((entry) => (
                        <article className="log-card" key={entry.journal.id}>
                          <button
                            type="button"
                            className="log-card-main"
                            onClick={() => openJournal(entry.journal.id)}
                          >
                            <Avatar member={entry.member} />
                            <span className="log-copy">
                              <small className="log-date">
                                {formatDate(entry.journal.timestamp)} ·{' '}
                                {formatTime(entry.journal.timestamp)}
                              </small>
                              <strong>{entry.member.name}</strong>
                              <span>{entry.journal.notes || '(no notes)'}</span>
                            </span>
                            <Icon
                              name="chevronRight"
                              size={18}
                              className="chevron"
                            />
                          </button>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      title="No journal entries yet"
                      text="Journal entries you write will appear here."
                      action="Write a journal entry"
                      onClick={() => setModal('journal')}
                    />
                  )}
                </section>
              )}
            </>
          )}

          {screen === 'members' && (
            <>
              <Header
                title={capitalize(memberTermPlural)}
                action={
                  <>
                    <button
                      type="button"
                      className="pill-button select-toggle"
                      aria-pressed={memberSelectMode}
                      onClick={() => {
                        setMemberSelectMode((on) => !on);
                        setSelectedMemberIds(new Set());
                      }}
                    >
                      {memberSelectMode ? 'Done' : 'Select'}
                    </button>
                    <button
                      className="round-button"
                      onClick={() => setModal('member')}
                      aria-label={`Add ${memberTerm}`}
                      title={`Add ${memberTerm}`}
                    >
                      <Icon name="plus" size={20} />
                    </button>
                  </>
                }
              />
              <label className="search-field">
                <Icon name="search" size={18} />
                <input
                  value={memberQuery}
                  onChange={(event) => setMemberQuery(event.target.value)}
                  placeholder={`Search ${memberTermPlural}…`}
                  aria-label={`Search ${memberTermPlural}`}
                />
              </label>
              <div className="member-filters">
                <label>
                  <span>Sort</span>
                  <select
                    value={memberSort}
                    onChange={(event) => setMemberSort(event.target.value)}
                    aria-label={`Sort ${memberTermPlural}`}
                  >
                    <option value="name">Name</option>
                    <option value="recent">Recently active</option>
                    <option value="logs">Most entries</option>
                    <option value="newest">Newest</option>
                  </select>
                </label>
                <label>
                  <span>Role</span>
                  <select
                    value={memberRole}
                    onChange={(event) => setMemberRole(event.target.value)}
                    aria-label={`Filter ${memberTermPlural} by role`}
                  >
                    <option value="all">All roles</option>
                    {memberRoles.map((role) => (
                      <option value={role} key={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={frontingOnly}
                    onChange={(event) => setFrontingOnly(event.target.checked)}
                  />
                  Fronting only
                </label>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={pinnedOnly}
                    onChange={(event) => setPinnedOnly(event.target.checked)}
                  />
                  Pinned only
                </label>
              </div>
              {duplicateGroups.map((group) => (
                <div className="duplicate-banner" key={group.key}>
                  <span>
                    Possible duplicates:{' '}
                    {group.members.map((m) => m.name).join(', ')}
                  </span>
                  <button
                    type="button"
                    className="pill-button"
                    onClick={() => mergeDuplicateGroup(group)}
                  >
                    Merge into {group.members[0].name}
                  </button>
                </div>
              ))}
              {memberSelectMode && (
                <div className="bulk-bar">
                  <span>{selectedMemberIds.size} selected</span>
                  <button
                    type="button"
                    onClick={() => runBulkMembers('archive')}
                  >
                    Archive
                  </button>
                  <button
                    type="button"
                    className="danger-action"
                    onClick={() => runBulkMembers('delete')}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => runBulkMembers('pinned')}
                  >
                    Pin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMemberSelectMode(false);
                      setSelectedMemberIds(new Set());
                    }}
                  >
                    Cancel
                  </button>
                </div>
              )}
              {pinnedMembers.length > 0 && (
                <section className="content-section pinned-section">
                  <div className="section-heading">
                    <h2>Pinned</h2>
                  </div>
                  <div className="pinned-chips">
                    {pinnedMembers.map((member) => (
                      <button
                        key={member.id}
                        type="button"
                        className="pill-button"
                        onClick={() => openMember(member.id)}
                      >
                        <Icon name="star" size={14} /> {member.name}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              <section className="member-list">
                {visibleMembers.map((member) => {
                  const stats = getMemberStats(data, member.id, now);
                  const isFronting = data.frontingMemberIds.includes(member.id);
                  return (
                    <article
                      className="member-row"
                      key={member.id}
                      style={{ '--member-color': member.color }}
                    >
                      {memberSelectMode && (
                        <input
                          type="checkbox"
                          checked={selectedMemberIds.has(member.id)}
                          onChange={() => toggleMemberSelection(member.id)}
                          aria-label={`Select ${member.name}`}
                        />
                      )}
                      <button
                        type="button"
                        className="member-row-main"
                        onClick={() =>
                          memberSelectMode
                            ? toggleMemberSelection(member.id)
                            : openMember(member.id)
                        }
                      >
                        <Avatar member={member} />
                        <span className="member-copy">
                          <strong>{member.name}</strong>
                          <small>{member.role}</small>
                          <small className="last-active">
                            {stats.entryCount === 0 && !stats.lastInteractionAt
                              ? 'New'
                              : `Last active: ${
                                  stats.lastInteractionAt
                                    ? `${formatDate(stats.lastInteractionAt)} · ${formatTime(stats.lastInteractionAt)}`
                                    : 'not yet'
                                } · ${stats.entryCount} ${
                                  stats.entryCount === 1 ? 'entry' : 'entries'
                                }`}
                          </small>
                        </span>
                      </button>
                      {!memberSelectMode && (
                        <button
                          type="button"
                          className={
                            isFronting
                              ? 'fronting-toggle fronting'
                              : 'fronting-toggle'
                          }
                          aria-pressed={isFronting}
                          aria-label={
                            isFronting
                              ? `Stop ${member.name} fronting`
                              : `Start fronting as ${member.name}`
                          }
                          title={
                            isFronting
                              ? `Stop ${member.name} fronting`
                              : `Start fronting as ${member.name}`
                          }
                          onClick={() => changeFrontingMember(member.id)}
                        >
                          <i className="status-dot" aria-hidden="true" />
                          {isFronting ? 'Fronting' : 'Start fronting'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="pinned-star"
                        aria-pressed={member.pinned === true}
                        aria-label={
                          member.pinned
                            ? `Remove ${member.name} from pinned`
                            : `Add ${member.name} to pinned`
                        }
                        title={
                          member.pinned
                            ? `Remove ${member.name} from pinned`
                            : `Add ${member.name} to pinned`
                        }
                        onClick={() => togglePinnedMember(member)}
                      >
                        <Icon
                          name="star"
                          size={18}
                          className={member.pinned ? 'star-filled' : ''}
                        />
                      </button>
                      <span className="chevron" aria-hidden="true">
                        <Icon name="chevronRight" size={18} />
                      </span>
                    </article>
                  );
                })}
                {visibleMembers.length === 0 && (
                  <EmptyState
                    title={
                      memberQuery ||
                      frontingOnly ||
                      pinnedOnly ||
                      memberRole !== 'all'
                        ? 'No matches'
                        : `No ${memberTermPlural} yet`
                    }
                    text={
                      memberQuery ||
                      frontingOnly ||
                      pinnedOnly ||
                      memberRole !== 'all'
                        ? 'Try another search, role, or filter.'
                        : `Add a ${memberTerm} to begin.`
                    }
                    action={
                      memberQuery ||
                      frontingOnly ||
                      pinnedOnly ||
                      memberRole !== 'all'
                        ? null
                        : `Add ${memberTerm}`
                    }
                    onClick={() => setModal('member')}
                  />
                )}
              </section>
            </>
          )}

          {screen === 'member' && selectedMember && (
            <>
              <Header
                title={selectedMember.name}
                subtitle={selectedMember.role}
              />
              <MemberProfile
                member={selectedMember}
                data={data}
                stats={selectedStats}
                isFronting={data.frontingMemberIds.includes(selectedMember.id)}
                openSession={selectedOpenSession}
                timeline={memberFrontTimeline}
                frontingCount={frontingMembers.length}
                notesStatus={notesSaveStatus || 'saved'}
                now={now}
                isLight={isLight}
                highContrast={data.settings.highContrast}
                onNotesEditing={handleNotesEditing}
                onSaveNotes={saveMemberNotes}
                onEdit={() => setModal('profile')}
                onToggleFront={() => changeFrontingMember(selectedMember.id)}
                onEndAll={endFronting}
                onPinned={() => togglePinnedMember(selectedMember)}
                onArchive={() => archiveMember(selectedMember)}
                onDelete={() => softDeleteSelectedMember(selectedMember)}
                onViewTimeline={() =>
                  pushNav({
                    screen: 'fronting',
                    memberId: null,
                    journalId: null,
                    frontFilter: selectedMember.id,
                  })
                }
                onViewJournal={() => {
                  setJournalQuery(selectedMember.name);
                  pushNav({
                    screen: 'journal',
                    memberId: null,
                    journalId: null,
                    frontFilter: 'all',
                  });
                }}
                onOpenMember={openMember}
              />
            </>
          )}

          {screen === 'journal' && (
            <>
              <Header
                title="Journal"
                action={
                  <>
                    <button
                      type="button"
                      className="pill-button select-toggle"
                      aria-pressed={journalSelectMode}
                      onClick={() => {
                        setJournalSelectMode((on) => !on);
                        setSelectedJournalIds(new Set());
                      }}
                    >
                      {journalSelectMode ? 'Done' : 'Select'}
                    </button>
                    <button
                      className="round-button"
                      onClick={() => setModal('journal')}
                      aria-label="Write a journal entry"
                      title="Write a journal entry"
                    >
                      <Icon name="plus" size={20} />
                    </button>
                  </>
                }
              />
              <label className="search-field journal-search">
                <Icon name="search" size={18} />
                <input
                  value={journalQuery}
                  onChange={(event) => {
                    setJournalQuery(event.target.value);
                    setJournalPage(1);
                  }}
                  placeholder="Search names, notes, tags, linked members, dates…"
                  aria-label="Search journal"
                />
              </label>
              <div className="journal-controls">
                <label>
                  <span>Sort</span>
                  <select
                    value={journalSort}
                    onChange={(event) => {
                      setJournalSort(event.target.value);
                      setJournalPage(1);
                    }}
                    aria-label="Sort journal entries"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="member">{capitalize(memberTerm)}</option>
                    <option value="tag">Tag</option>
                  </select>
                </label>
                <span className="journal-count">
                  {pagedJournals.total}{' '}
                  {pagedJournals.total === 1 ? 'entry' : 'entries'}
                </span>
                {journalTagFilter && (
                  <button
                    type="button"
                    className="pill-button tag-filter-clear"
                    aria-label={`Clear tag filter #${journalTagFilter}`}
                    title="Clear tag filter"
                    onClick={() => {
                      setJournalTagFilter('');
                      setJournalPage(1);
                    }}
                  >
                    #{journalTagFilter} × clear filter
                  </button>
                )}
              </div>
              {journalSelectMode && (
                <div className="bulk-bar">
                  <span>{selectedJournalIds.size} selected</span>
                  <input
                    value={bulkTagName}
                    onChange={(event) => setBulkTagName(event.target.value)}
                    placeholder="Tag to add"
                    aria-label="Tag to add to selected journal entries"
                  />
                  <button type="button" onClick={() => runBulkJournals('tag')}>
                    Add tag
                  </button>
                  <button
                    type="button"
                    className="danger-action"
                    onClick={() => runBulkJournals('delete')}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setJournalSelectMode(false);
                      setSelectedJournalIds(new Set());
                    }}
                  >
                    Cancel
                  </button>
                </div>
              )}
              <details className="tag-manager">
                <summary>Manage tags ({allTags.length})</summary>
                {allTags.length === 0 ? (
                  <p className="muted">
                    No tags yet. Add tags when you write a journal entry.
                  </p>
                ) : (
                  <>
                    <div className="tag-chips">
                      {allTags.map(({ tag, count }) => (
                        <button
                          key={tag}
                          type="button"
                          className={
                            journalTagFilter === tag
                              ? 'pill-button active-tag'
                              : 'pill-button'
                          }
                          aria-pressed={journalTagFilter === tag}
                          onClick={() => {
                            setTagName(tag);
                            setJournalTagFilter((current) =>
                              current === tag ? '' : tag,
                            );
                            setJournalPage(1);
                          }}
                        >
                          #{tag} · {count}
                        </button>
                      ))}
                    </div>
                    <div className="tag-manager-actions">
                      <span>
                        {tagName
                          ? `Selected: #${tagName}`
                          : 'Choose a tag above'}
                      </span>
                      <input
                        value={tagNewName}
                        onChange={(event) => setTagNewName(event.target.value)}
                        placeholder="New name or existing tag to merge into"
                        aria-label="New tag name or tag to merge into"
                        list="existing-tags"
                      />
                      <datalist id="existing-tags">
                        {allTags.map(({ tag }) => (
                          <option key={tag} value={tag} />
                        ))}
                      </datalist>
                      <button
                        type="button"
                        className="pill-button"
                        onClick={applyTagRename}
                      >
                        Rename or merge
                      </button>
                      <button
                        type="button"
                        className="pill-button danger-action"
                        onClick={applyTagDelete}
                      >
                        Delete tag
                      </button>
                    </div>
                  </>
                )}
              </details>
              <LogList
                logs={visibleJournals}
                memberById={memberById}
                onOpenDetail={openJournal}
                onEdit={editJournal}
                onDelete={deleteJournal}
                selectMode={journalSelectMode}
                selectedIds={selectedJournalIds}
                onToggleSelect={toggleJournalSelection}
                detailed
              />
              {pagedJournals.pageCount > 1 && (
                <div className="pagination">
                  <button
                    type="button"
                    disabled={pagedJournals.page <= 1}
                    onClick={() => setJournalPage(pagedJournals.page - 1)}
                  >
                    <Icon name="back" size={16} /> Previous
                  </button>
                  <span>
                    Page {pagedJournals.page} of {pagedJournals.pageCount}
                  </span>
                  <button
                    type="button"
                    disabled={pagedJournals.page >= pagedJournals.pageCount}
                    onClick={() => setJournalPage(pagedJournals.page + 1)}
                  >
                    Next <Icon name="forward" size={16} />
                  </button>
                </div>
              )}
              {pagedJournals.total === 0 && (
                <EmptyState
                  title={
                    journalQuery || journalTagFilter
                      ? 'No matching entries'
                      : 'Nothing here yet'
                  }
                  text={
                    journalQuery || journalTagFilter
                      ? 'Try another search, or clear the tag filter.'
                      : 'Journal entries you write will appear here.'
                  }
                  action={
                    journalQuery || journalTagFilter
                      ? null
                      : 'Write a journal entry'
                  }
                  onClick={() => setModal('journal')}
                />
              )}
            </>
          )}

          {screen === 'journal-detail' && selectedJournal && (
            <>
              <Header title="Journal entry" />
              <section className="content-section">
                <div className="journal-detail">
                  <div>
                    <small className="muted">
                      {formatDate(selectedJournal.timestamp)} ·{' '}
                      {formatTime(selectedJournal.timestamp)}
                      {selectedJournal.updatedAt
                        ? ` · edited ${formatDate(selectedJournal.updatedAt)} · ${formatTime(selectedJournal.updatedAt)}`
                        : ''}
                    </small>
                    <h2>
                      {memberById.get(selectedJournal.memberId)?.name ??
                        `(unknown ${memberTerm})`}
                    </h2>
                    {(selectedJournal.linkedMemberIds ?? []).length > 0 && (
                      <div className="linked-members">
                        <span>Linked:</span>
                        {(selectedJournal.linkedMemberIds ?? []).map((id) => {
                          const linked = memberById.get(id);
                          if (!linked) return null;
                          return (
                            <button
                              key={id}
                              type="button"
                              className="pill-button"
                              onClick={() => openMember(id)}
                            >
                              {linked.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {(selectedJournal.frontingMemberIds ?? []).length > 0 && (
                      <div className="linked-members">
                        <span>Written while fronting:</span>
                        {(selectedJournal.frontingMemberIds ?? []).map((id) => {
                          const fronter = memberById.get(id);
                          if (!fronter) return null;
                          return (
                            <button
                              key={id}
                              type="button"
                              className="pill-button"
                              onClick={() => openMember(id)}
                            >
                              {fronter.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {selectedJournal.tags.length > 0 && (
                      <div className="log-tags">
                        {selectedJournal.tags
                          .map((tag) => `#${tag}`)
                          .join('  ')}
                      </div>
                    )}
                  </div>
                  <p className="journal-notes">
                    {selectedJournal.notes || '(no notes)'}
                  </p>
                </div>
                <div className="profile-actions">
                  <button
                    className="pill-button"
                    onClick={() => {
                      setEditingJournalId(selectedJournal.id);
                      setModal('journal');
                    }}
                  >
                    <Icon name="pencil" size={16} /> Edit entry
                  </button>
                  <button
                    className="pill-button danger-action"
                    onClick={() => deleteJournal(selectedJournal.id)}
                  >
                    <Icon name="trash" size={16} /> Delete entry
                  </button>
                </div>
              </section>
            </>
          )}

          {screen === 'fronting' && (
            <>
              <Header
                title="Front timeline"
                subtitle="Who is fronting right now, and when."
                action={
                  <>
                    <button
                      type="button"
                      className="pill-button"
                      onClick={() => {
                        setEditingFrontId(null);
                        setFrontMode('past');
                        setModal('front');
                      }}
                      disabled={
                        data.members.filter((m) => !m.deletedAt).length === 0
                      }
                    >
                      <Icon name="clock" size={16} /> Add past session
                    </button>
                    <button
                      type="button"
                      className="round-button"
                      onClick={() => {
                        setEditingFrontId(null);
                        setFrontMode('live');
                        setModal('front');
                      }}
                      aria-label="Start fronting"
                      title="Start fronting"
                    >
                      <Icon name="play" size={20} />
                    </button>
                  </>
                }
              />
              <section className="front-summary">
                <div>
                  <small>Currently fronting</small>
                  {frontOverview.ongoing.length > 0 ? (
                    <div className="fronting-list">
                      {frontOverview.ongoing.map((entry) => (
                        <div className="fronting-row" key={entry.memberId}>
                          <Avatar member={entry.member} />
                          <span>
                            <strong>{entry.member.name}</strong>
                            <small>
                              {entry.startedAt
                                ? `since ${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)} · ${formatDuration(entry.durationMs)}`
                                : 'fronting'}
                            </small>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="muted">No one is fronting right now</span>
                  )}
                </div>
                {frontOverview.ongoing.length > 0 && (
                  <div className="front-summary-actions">
                    <button
                      type="button"
                      className="pill-button danger-action"
                      onClick={endFronting}
                    >
                      End all fronting
                    </button>
                  </div>
                )}
              </section>
              <div className="journal-controls">
                <label>
                  <span>Show</span>
                  <select
                    value={
                      data.members.some((m) => m.id === frontMemberFilter)
                        ? frontMemberFilter
                        : 'all'
                    }
                    onChange={(event) => setFrontFilter(event.target.value)}
                    aria-label="Filter front timeline by member"
                  >
                    <option value="all">Everyone</option>
                    {data.members
                      .filter((member) => !member.deletedAt)
                      .map((member) => (
                        <option value={member.id} key={member.id}>
                          {member.name}
                        </option>
                      ))}
                  </select>
                </label>
                {frontMemberFilter !== 'all' && (
                  <button
                    type="button"
                    className="pill-button tag-filter-clear"
                    onClick={() => setFrontFilter('all')}
                  >
                    Showing:{' '}
                    {memberById.get(frontMemberFilter)?.name ?? 'filtered'} ×
                    clear filter
                  </button>
                )}
                <span className="journal-count">
                  {memberFrontGroups.length}{' '}
                  {memberFrontGroups.length === 1 ? 'session' : 'sessions'}
                </span>
              </div>
              <FrontTimeline
                groups={memberFrontGroups}
                onOpenMember={openMember}
                onEdit={(entry) => {
                  setEditingFrontId(entry.id);
                  setFrontMode('edit');
                  setModal('front');
                }}
                onDelete={removeFrontEntry}
                onAddNew={() => {
                  setEditingFrontId(null);
                  setFrontMode('past');
                  setModal('front');
                }}
              />
            </>
          )}

          {data.members.length > 0 && (
            <div
              className="persistent-front"
              role="region"
              aria-label="Who is fronting"
            >
              <div className="persistent-front-current">
                {frontOverview.ongoing.length > 0 ? (
                  frontOverview.ongoing.map((entry) => (
                    <span className="persistent-fronter" key={entry.memberId}>
                      <Avatar member={entry.member} />
                      <span>
                        <strong>{entry.member.name}</strong>
                        <small>
                          {entry.startedAt
                            ? formatDuration(entry.durationMs)
                            : 'fronting'}
                        </small>
                      </span>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Stop ${entry.member.name} fronting`}
                        title={`Stop ${entry.member.name} fronting`}
                        onClick={() => changeFrontingMember(entry.memberId)}
                      >
                        <Icon name="stop" size={14} />
                      </button>
                    </span>
                  ))
                ) : (
                  <span className="muted">No one is fronting</span>
                )}
              </div>
              <div className="persistent-front-actions">
                {frontingMode === 'single' &&
                  frontOverview.ongoing.length > 0 && (
                    <label className="persistent-switch">
                      <span>Switch to</span>
                      <select
                        value=""
                        onChange={(event) => {
                          if (event.target.value)
                            changeFrontingMember(event.target.value);
                        }}
                        aria-label="Switch to another member"
                      >
                        <option value="">Choose…</option>
                        {data.members
                          .filter(
                            (m) =>
                              !m.deletedAt &&
                              !data.frontingMemberIds.includes(m.id),
                          )
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                <button
                  type="button"
                  className="pill-button"
                  onClick={() => {
                    setEditingFrontId(null);
                    setFrontMode('live');
                    setModal('front');
                  }}
                >
                  {frontOverview.ongoing.length > 0
                    ? frontingMode === 'single'
                      ? 'Start fronting'
                      : 'Add co-front'
                    : 'Start fronting'}
                </button>
                {frontOverview.ongoing.length > 0 && (
                  <button
                    type="button"
                    className="pill-button"
                    onClick={endFronting}
                  >
                    End
                  </button>
                )}
              </div>
            </div>
          )}

          {screen === 'settings' && (
            <SettingsPanel
              data={data}
              deletedMembers={deletedMembers}
              undoCount={undoCount}
              accentHex={accentHex}
              setAccentHex={setAccentHex}
              openSection={openSettingsSection}
              setOpenSection={setOpenSettingsSection}
              storageBroken={Boolean(storageBroken)}
              lastBackupAt={lastBackupAt}
              importInputRef={importInputRef}
              onUpdateSettings={(updater) =>
                setData((current) => ({
                  ...current,
                  settings: {
                    ...current.settings,
                    ...updater(current.settings),
                  },
                }))
              }
              onUpdateSystemProfile={updateSystemProfile}
              onRestoreMember={restoreMember}
              onPermanentlyDeleteArchived={permanentlyDeleteArchivedMember}
              onRestoreDeleted={restoreDeleted}
              onPermanentlyDeleteDeleted={permanentlyDeleteDeletedMember}
              onUndo={undoLast}
              onExport={exportData}
              onImport={importData}
              onClear={clearData}
              onReplayTour={() => {
                navigate('home');
                setTutorialStep(0);
              }}
            />
          )}
        </main>

        <nav className="mobile-nav" aria-label="Main navigation">
          {navigation.map(([id, icon, label]) => (
            <button
              className={activeScreenId === id ? 'active' : ''}
              key={id}
              aria-current={activeScreenId === id ? 'page' : undefined}
              onClick={() => navigate(id)}
            >
              <Icon name={icon} size={20} />
              <small>{label}</small>
            </button>
          ))}
        </nav>

        {modal === 'front' && (
          <FrontEntryModal
            members={data.members}
            selectedMemberId={selectedMemberId}
            initialEntry={
              editingFrontId
                ? (data.frontingSessions ?? []).find(
                    (session) => session.id === editingFrontId,
                  )
                : null
            }
            mode={frontMode}
            frontingMode={frontingMode}
            frontingMemberIds={data.frontingMemberIds}
            onClose={() => {
              setModal(null);
              setEditingFrontId(null);
            }}
            onSave={saveFrontEntry}
            onStartLive={startFrontSession}
          />
        )}
        {modal === 'journal' && (
          <JournalModal
            members={data.members}
            selectedMemberId={selectedMemberId}
            frontingMemberIds={data.frontingMemberIds}
            initialJournal={
              editingJournalId
                ? data.journals.find(
                    (journal) => journal.id === editingJournalId,
                  )
                : null
            }
            onClose={() => {
              setModal(null);
              setEditingJournalId(null);
            }}
            onSave={saveJournal}
          />
        )}
        {modal === 'member' && (
          <MemberModal
            onClose={() => setModal(null)}
            onSave={saveMember}
            memberTerm={memberTerm}
          />
        )}
        {modal === 'profile' && selectedMember && (
          <ProfileModal
            member={selectedMember}
            onClose={() => setModal(null)}
            onSave={(updates) => saveProfile(selectedMember.id, updates)}
          />
        )}
        {modal === 'search' && (
          <GlobalSearch
            data={data}
            onOpenMember={openMemberFromPalette}
            onOpenJournal={openJournalFromPalette}
            onOpenTag={openTagFromPalette}
            onNavigate={(id) => navigate(id)}
            onClose={() => setModal(null)}
          />
        )}
        {modal === 'shortcuts' && (
          <ShortcutsHelp onClose={() => setModal(null)} />
        )}
        {tutorialStep !== null && (
          <TutorialModal
            step={tutorialStep}
            onBack={() => setTutorialStep((step) => Math.max(0, step - 1))}
            onNext={advanceTutorial}
            onSkip={finishTutorial}
          />
        )}
        {onboardStep !== null && (
          <OnboardingModal
            step={onboardStep}
            data={data}
            memberId={onboardMemberId}
            setStep={setOnboardStep}
            onNameSystem={onboardingNameSystem}
            onAddMember={onboardingAddMember}
            onSetFront={onboardingSetFront}
            onSwitchMember={setOnboardMemberId}
            onDone={closeOnboarding}
          />
        )}
        {confirmRequest && (
          <ConfirmDialog
            request={confirmRequest}
            onCancel={handleConfirmCancel}
            onConfirm={handleConfirmAccept}
          />
        )}
      </ConfirmContext.Provider>
    </div>
  );
}

function MemberProfile({
  member,
  data,
  stats,
  isFronting,
  openSession,
  timeline,
  frontingCount,
  notesStatus,
  now,
  isLight,
  highContrast,
  onNotesEditing,
  onSaveNotes,
  onEdit,
  onToggleFront,
  onEndAll,
  onPinned,
  onArchive,
  onDelete,
  onViewTimeline,
  onViewJournal,
  onOpenMember,
}) {
  const appearance = member.appearance;
  const contrastWarning = highContrast
    ? null
    : getContrastWarning(
        appearance.backgroundColor,
        appearance.textColor,
        appearance.mutedColor,
        appearance.surfaceColor,
        appearance.nameColor,
        appearance.roleColor,
      );
  const relatedMembers = [
    ...getProfileFronters(data, member.id),
    ...getMonthlyFronting(data, now)
      .map((item) => item.member)
      .filter((other) => other.id !== member.id),
  ];
  const related = relatedMembers.filter(
    (other, index) =>
      other.id !== member.id &&
      relatedMembers.findIndex((item) => item.id === other.id) === index,
  );
  const recent = [...timeline].reverse().slice(0, 5);
  const frontingColor = isLight ? '#1d7a4c' : '#48c991';
  const statusColor = isFronting
    ? frontingColor
    : isLight
      ? '#675f80'
      : '#a8a2c0';
  return (
    <div
      className={`profile-space profile-layout-page-${member.layout}`}
      style={{
        '--profile-background': appearance.backgroundColor,
        '--profile-surface': appearance.surfaceColor,
        '--profile-text': appearance.textColor,
        '--profile-muted': appearance.mutedColor,
        '--profile-color': member.color,
        '--profile-name-color-value': appearance.nameColor,
        '--profile-role-color-value': appearance.roleColor,
        '--profile-gap': `${appearance.spacing}px`,
        '--profile-avatar-size': `${appearance.avatarSize}px`,
        '--profile-name-size': `${appearance.nameSize}px`,
        '--profile-role-size': `${appearance.roleSize}px`,
      }}
    >
      {contrastWarning && (
        <div
          className="contrast-warning profile-contrast-warning"
          role="status"
        >
          {contrastWarning}
        </div>
      )}
      <section className={`profile-hero profile-layout-${member.layout}`}>
        <Avatar member={member} size="large" />
        <div className="profile-identity">
          <h2>{member.name}</h2>
          {member.pronouns && (
            <div className="profile-pronouns">{member.pronouns}</div>
          )}
          <p>{member.role}</p>
          {member.birthday && (
            <div className="profile-birthday">{member.birthday}</div>
          )}
        </div>
      </section>
      <section className="status-card">
        <div>
          <small>Status</small>
          <span style={{ color: statusColor }}>
            <i
              className="status-dot"
              style={{ background: statusColor, boxShadow: 'none' }}
            />
            {isFronting ? 'Fronting' : 'Not fronting'}
            {openSession?.startedAt && (
              <small className="front-since">
                since {formatDate(openSession.startedAt)} ·{' '}
                {formatTime(openSession.startedAt)}
              </small>
            )}
          </span>
        </div>
        <div>
          <small>Last active</small>
          <span>
            {stats?.lastInteractionAt
              ? `${formatDate(stats.lastInteractionAt)} · ${formatTime(stats.lastInteractionAt)}`
              : 'No activity yet'}
          </span>
        </div>
      </section>
      {stats && (
        <section className="content-section">
          <h2>Activity</h2>
          <div className="stats-grid">
            <div>
              <small>Front entries</small>
              <strong>{stats.frontingSessionCount}</strong>
            </div>
            <div>
              <small>Time fronting</small>
              <strong>{formatDuration(stats.frontingTotalMs)}</strong>
            </div>
            <div>
              <small>Journal entries</small>
              <strong>{stats.journalCount}</strong>
            </div>
            <div>
              <small>First interaction</small>
              <span>
                {stats.firstInteractionAt
                  ? `${formatDate(stats.firstInteractionAt)} · ${formatTime(stats.firstInteractionAt)}`
                  : '—'}
              </span>
            </div>
          </div>
        </section>
      )}
      {recent.length > 0 && (
        <section className="content-section">
          <div className="section-heading">
            <h2>Front timeline</h2>
            <button
              type="button"
              className="inline-link"
              onClick={onViewTimeline}
            >
              View all
            </button>
          </div>
          <div className="front-timeline">
            <ol className="timeline-list">
              {recent.map((entry) => (
                <li
                  key={entry.id}
                  className={
                    entry.ongoing ? 'timeline-item ongoing' : 'timeline-item'
                  }
                  style={{ '--member-color': member.color }}
                >
                  <span className="timeline-rail" aria-hidden="true" />
                  <div className="timeline-body">
                    <small>
                      {entry.startedAt
                        ? `${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)}`
                        : 'start time unknown'}
                      {entry.endedAt
                        ? ` → ${formatDate(entry.endedAt)} · ${formatTime(entry.endedAt)}`
                        : ''}
                    </small>
                    <span className="timeline-duration">
                      {entry.ongoing
                        ? `Ongoing · ${formatDuration(entry.durationMs)}`
                        : formatDuration(entry.durationMs)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      {member.fields.length > 0 && (
        <section className="content-section">
          <h2>Profile fields</h2>
          <div className="profile-fields">
            {member.fields.map((field) => (
              <div
                className={`profile-field profile-field-${field.style.width}`}
                key={field.id}
                style={{
                  color: field.style.color,
                  backgroundColor: field.style.backgroundColor,
                  fontSize: `${field.style.fontSize}px`,
                  minHeight: `${field.style.minHeight}px`,
                }}
              >
                <small>{field.label}</small>
                <span>{field.value || '—'}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className="content-section">
          <h2>Frequently together</h2>
          <div className="pinned-chips">
            {related.map((other) => (
              <button
                key={other.id}
                type="button"
                className="pill-button"
                onClick={() => onOpenMember(other.id)}
              >
                {other.name}
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="content-section notes-section">
        <h2>Notes</h2>
        <MemberNotes
          key={member.id}
          member={member}
          status={notesStatus}
          onEditing={onNotesEditing}
          onSaveNotes={onSaveNotes}
        />
      </section>
      <section className="content-section">
        <h2>Actions</h2>
        <div className="profile-actions">
          <button className="pill-button" onClick={onEdit}>
            <Icon name="pencil" size={16} /> Edit profile
          </button>
          <button className="pill-button" onClick={onViewJournal}>
            <Icon name="journal" size={16} /> View journal
          </button>
          <button
            className="pill-button"
            aria-pressed={member.pinned === true}
            onClick={onPinned}
          >
            <Icon name="star" size={16} />
            {member.pinned ? 'Pinned' : 'Pin'}
          </button>
          {isFronting ? (
            <>
              <button className="pill-button" onClick={onToggleFront}>
                <Icon name="stop" size={16} /> Stop fronting
              </button>
              {frontingCount > 1 && (
                <button className="pill-button" onClick={onEndAll}>
                  End all fronting
                </button>
              )}
            </>
          ) : (
            <button className="pill-button" onClick={onToggleFront}>
              <Icon name="play" size={16} /> Start fronting
            </button>
          )}
          <button className="pill-button" onClick={onArchive}>
            Archive
          </button>
          <button className="pill-button danger-action" onClick={onDelete}>
            Delete
          </button>
        </div>
      </section>
    </div>
  );
}

function MemberNotes({ member, status, onEditing, onSaveNotes }) {
  const [value, setValue] = useState(member.notes ?? '');
  const timerRef = useRef(null);
  const valueRef = useRef(value);
  const flushedRef = useRef(member.notes ?? '');
  const saveRef = useRef(onSaveNotes);
  valueRef.current = value;
  saveRef.current = onSaveNotes;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (valueRef.current !== flushedRef.current) {
        flushedRef.current = valueRef.current;
        saveRef.current(member.id, valueRef.current);
      }
    };
  }, [member.id]);

  const statusClass =
    status === 'save failed'
      ? 'notes-status-failed'
      : status === 'saved'
        ? 'notes-status-saved'
        : 'notes-status-saving';
  const statusText =
    status === 'save failed'
      ? 'Save failed — keep typing to retry'
      : status === 'saving…'
        ? 'Saving…'
        : 'Saved on this device';

  return (
    <>
      <span className={`muted ${statusClass}`} role="status" aria-live="polite">
        {statusText}
      </span>
      <textarea
        className="member-notes"
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          setValue(next);
          onEditing();
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            flushedRef.current = next;
            onSaveNotes(member.id, next);
          }, 600);
        }}
        placeholder="A little about this person…"
        aria-label={`${member.name} notes`}
      />
    </>
  );
}

function LogList({
  logs,
  memberById,
  onSelectMember,
  onOpenDetail,
  onEdit,
  onDelete,
  selectMode = false,
  selectedIds,
  onToggleSelect,
  detailed = false,
}) {
  return (
    <div className="log-list">
      {logs.map((log) => {
        const member = memberById.get(log.memberId);
        if (!member) return null;
        return (
          <article
            className={`log-card ${detailed ? 'log-card-detailed' : ''}`}
            key={log.id}
          >
            {selectMode && (
              <input
                type="checkbox"
                checked={selectedIds?.has(log.id) ?? false}
                onChange={() => onToggleSelect?.(log.id)}
                aria-label={`Select entry by ${member.name}`}
                onClick={(event) => event.stopPropagation()}
              />
            )}
            <button
              type="button"
              className="log-card-main"
              onClick={() => {
                if (selectMode) {
                  onToggleSelect?.(log.id);
                  return;
                }
                if (onOpenDetail) onOpenDetail(log.id);
                else onSelectMember?.(member.id);
              }}
            >
              <Avatar member={member} />
              <span className="log-copy">
                {detailed && (
                  <small className="log-date">
                    {formatDate(log.timestamp)} · {formatTime(log.timestamp)}
                  </small>
                )}
                <strong>{member.name}</strong>
                <span className="log-preview">{log.notes || '(no notes)'}</span>
                {detailed && log.tags.length > 0 && (
                  <span className="log-tags">
                    {log.tags.map((tag) => `#${tag}`).join('  ')}
                  </span>
                )}
              </span>
              {!detailed && (
                <small className="log-time">{formatTime(log.timestamp)}</small>
              )}
              {!detailed && (
                <span className="chevron" aria-hidden="true">
                  <Icon name="chevronRight" size={18} />
                </span>
              )}
            </button>
            {detailed && !selectMode && (
              <div className="log-card-actions">
                <button
                  type="button"
                  onClick={() => onEdit(log)}
                  aria-label={`Edit journal entry by ${member.name}`}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="danger-action"
                  onClick={() => onDelete(log.id)}
                  aria-label={`Delete journal entry by ${member.name}`}
                >
                  Delete
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

function EmptyState({ title, text, action, onClick }) {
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

function FrontEntryModal({
  members,
  selectedMemberId,
  initialEntry,
  mode = 'live',
  frontingMode = 'multiple',
  frontingMemberIds = [],
  onClose,
  onSave,
  onStartLive,
}) {
  const available = members.filter((member) => !member.deletedAt);
  const editing = Boolean(initialEntry);
  const live = mode === 'live' && !editing;
  const [memberIds, setMemberIds] = useState(() => {
    if (initialEntry?.memberId) return [initialEntry.memberId];
    if (
      selectedMemberId &&
      available.some((member) => member.id === selectedMemberId)
    ) {
      return [selectedMemberId];
    }
    return [];
  });
  const [startedAt, setStartedAt] = useState(
    () => toLocalInputValue(initialEntry?.startedAt) || '',
  );
  const [endedAt, setEndedAt] = useState(() =>
    toLocalInputValue(initialEntry?.endedAt),
  );
  const [error, setError] = useState('');
  const [baseline] = useState(() => ({ memberIds, startedAt, endedAt }));
  const dirty =
    !live &&
    (memberIds.join('|') !== baseline.memberIds.join('|') ||
      startedAt !== baseline.startedAt ||
      endedAt !== baseline.endedAt);
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);
  const askConfirm = useContext(ConfirmContext);
  const single = frontingMode === 'single';
  const replacing = live && single && frontingMemberIds.length > 0;

  function toggleMember(memberId) {
    setMemberIds((current) => {
      if (editing || live) return [memberId];
      if (single) return current.includes(memberId) ? [] : [memberId];
      return current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId];
    });
  }

  async function submit(event) {
    event.preventDefault();
    try {
      if (memberIds.length === 0) {
        throw new Error('Choose who is fronting.');
      }
      if (live) {
        if (single && frontingMemberIds.length > 0) {
          const confirmed = await askConfirm({
            title: 'Switch front?',
            message: `Start fronting as ${available.find((m) => m.id === memberIds[0])?.name ?? 'this member'}? This ends the current fronting session.`,
            confirmLabel: 'Switch front',
          });
          if (!confirmed) return;
        }
        onStartLive(memberIds, undefined, 'live');
        return;
      }
      onSave(
        memberIds,
        startedAt ? fromLocalInputValue(startedAt) : undefined,
        endedAt ? fromLocalInputValue(endedAt) : '',
        initialEntry?.id ?? null,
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
                ? 'Edit front entry'
                : live
                  ? 'Who is fronting right now?'
                  : 'Add a past session'}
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
              <button
                type="button"
                className="primary-button"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <fieldset className="member-picker">
              <legend>
                {editing
                  ? 'Member'
                  : live
                    ? single
                      ? 'Choose one member'
                      : 'Choose one or more members'
                    : single
                      ? 'Member'
                      : 'Members'}
              </legend>
              <div className="member-picker-grid">
                {available.map((member) => {
                  const selected = memberIds.includes(member.id);
                  return (
                    <button
                      type="button"
                      key={member.id}
                      className={
                        selected ? 'member-pick active' : 'member-pick'
                      }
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
            {live ? (
              replacing ? (
                <p className="form-note" role="status">
                  Starting a new session ends who is currently fronting.
                </p>
              ) : null
            ) : (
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
              <button
                type="button"
                className="pill-button"
                onClick={requestClose}
              >
                Cancel
              </button>
              <button className="primary-button" type="submit">
                {editing
                  ? 'Save changes'
                  : live
                    ? replacing
                      ? 'Switch front'
                      : 'Start fronting'
                    : 'Add session'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

function FrontTimeline({ groups, onOpenMember, onEdit, onDelete, onAddNew }) {
  if (groups.length === 0) {
    return (
      <EmptyState
        title="No fronting sessions yet"
        text="Sessions you start from the top bar, or add by hand, will appear here grouped by day."
        action="Add a past session"
        onClick={onAddNew}
      />
    );
  }
  const dayGroups = new Map();
  for (const entry of groups) {
    const key = formatLocalDateKey(entry.startedAt);
    if (!dayGroups.has(key)) dayGroups.set(key, []);
    dayGroups.get(key).push(entry);
  }
  const keys = [...dayGroups.keys()].sort((a, b) =>
    a === 'unknown' ? 1 : b === 'unknown' ? -1 : b.localeCompare(a),
  );
  return (
    <div className="front-timeline">
      {keys.map((key) => {
        const group = dayGroups.get(key);
        const dayLabel =
          key === 'unknown'
            ? 'Unknown date'
            : new Date(`${key}T12:00:00`).toLocaleDateString([], {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
        return (
          <section className="timeline-day" key={key}>
            <h3>{dayLabel}</h3>
            <ol className="timeline-list">
              {group.map((entry) => {
                const members = (entry.members ?? []).filter((m) => m.member);
                const names = members.map((m) => m.member.name);
                const first = members[0];
                return (
                  <li
                    key={entry.id}
                    className={
                      entry.ongoing ? 'timeline-item ongoing' : 'timeline-item'
                    }
                    style={{
                      '--member-color': first?.member?.color ?? '#895bfa',
                    }}
                  >
                    <span className="timeline-rail" aria-hidden="true" />
                    <div className="timeline-avatars">
                      {members.length > 0 ? (
                        members
                          .slice(0, 3)
                          .map((item) => (
                            <Avatar key={item.memberId} member={item.member} />
                          ))
                      ) : (
                        <span className="avatar" aria-hidden="true">
                          ✦
                        </span>
                      )}
                    </div>
                    <div className="timeline-body">
                      <div className="timeline-names">
                        {members.length > 0 ? (
                          members.map((item) => (
                            <button
                              key={item.memberId}
                              type="button"
                              className="timeline-name"
                              onClick={() => onOpenMember(item.memberId)}
                            >
                              {item.member.name}
                            </button>
                          ))
                        ) : (
                          <span className="timeline-name">
                            (unknown member)
                          </span>
                        )}
                      </div>
                      <small>
                        {entry.startedAt
                          ? `${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)}`
                          : 'start time unknown'}
                        {entry.endedAt
                          ? ` → ${formatDate(entry.endedAt)} · ${formatTime(entry.endedAt)}`
                          : ''}
                      </small>
                      <span className="timeline-duration">
                        {entry.ongoing
                          ? `Ongoing · ${formatDuration(entry.durationMs)}`
                          : formatDuration(entry.durationMs)}
                      </span>
                    </div>
                    <div className="timeline-actions">
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => onEdit(entry)}
                        aria-label={`Edit front entry for ${names.join(', ') || 'member'}`}
                        title="Edit"
                      >
                        <Icon name="pencil" size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-button danger-action"
                        onClick={() => onDelete(entry.id)}
                        aria-label={`Delete front entry for ${names.join(', ') || 'member'}`}
                        title="Delete"
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

function JournalModal({
  members,
  selectedMemberId,
  frontingMemberIds = [],
  initialJournal,
  onClose,
  onSave,
}) {
  const activeMembers = members.filter((member) => !member.deletedAt);
  const defaultMemberId = (() => {
    if (initialJournal?.memberId) return initialJournal.memberId;
    if (
      selectedMemberId &&
      activeMembers.some((member) => member.id === selectedMemberId)
    ) {
      return selectedMemberId;
    }
    const fronting = activeMembers.filter((member) =>
      frontingMemberIds.includes(member.id),
    );
    if (fronting.length === 1) return fronting[0].id;
    return '';
  })();
  const [memberId, setMemberId] = useState(defaultMemberId);
  const [notes, setNotes] = useState(initialJournal?.notes ?? '');
  const [tags, setTags] = useState(initialJournal?.tags.join(', ') ?? '');
  const [linkedMemberIds, setLinkedMemberIds] = useState(
    initialJournal?.linkedMemberIds ?? [],
  );
  const [when, setWhen] = useState(() =>
    toLocalInputValue(initialJournal?.timestamp),
  );
  const [error, setError] = useState('');
  const [baseline] = useState(() => ({
    memberId,
    notes,
    tags,
    when,
    linkedMemberIds: [...linkedMemberIds],
  }));
  const dirty =
    memberId !== baseline.memberId ||
    notes !== baseline.notes ||
    tags !== baseline.tags ||
    linkedMemberIds.join('|') !== baseline.linkedMemberIds.join('|') ||
    when !== baseline.when;
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);

  function submit(event) {
    event.preventDefault();
    try {
      if (!memberId) throw new Error('Choose whose journal entry this is.');
      onSave(
        memberId,
        notes,
        tags.split(','),
        linkedMemberIds,
        when ? fromLocalInputValue(when) : undefined,
      );
    } catch (caught) {
      setError(caught.message);
    }
  }

  function toggleLinkedMember(id) {
    setLinkedMemberIds((current) =>
      current.includes(id)
        ? current.filter((memberId) => memberId !== id)
        : [...current, id],
    );
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <form
        className="modal-card"
        onSubmit={submit}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="journal-dialog-title"
      >
        <div className="modal-heading">
          <div className="modal-title-group">
            <h2 id="journal-dialog-title">
              {initialJournal ? 'Edit journal entry' : 'Write a journal entry'}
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
        {activeMembers.length === 0 ? (
          <>
            <p>Add a member before writing a journal entry.</p>
            <div className="modal-footer">
              <button
                type="button"
                className="primary-button"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <label>
              <span>Whose entry is this?</span>
              <select
                value={memberId}
                onChange={(event) => setMemberId(event.target.value)}
                data-autofocus="true"
              >
                <option value="" disabled>
                  Choose a member…
                </option>
                {activeMembers.map((member) => (
                  <option value={member.id} key={member.id}>
                    {member.name}
                    {frontingMemberIds.includes(member.id) ? ' (fronting)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="linked-fieldset">
              <legend>Linked members (optional)</legend>
              <div className="linked-alter-chips">
                {activeMembers
                  .filter((member) => member.id !== memberId)
                  .map((member) => (
                    <button
                      type="button"
                      key={member.id}
                      className={
                        linkedMemberIds.includes(member.id)
                          ? 'linked-chip active'
                          : 'linked-chip'
                      }
                      style={{ '--member-color': member.color }}
                      onClick={() => toggleLinkedMember(member.id)}
                      aria-pressed={linkedMemberIds.includes(member.id)}
                      aria-label={`Link ${member.name}`}
                    >
                      {member.name}
                    </button>
                  ))}
              </div>
            </fieldset>
            <label>
              <span>Date and time</span>
              <input
                type="datetime-local"
                value={when}
                onChange={(event) => setWhen(event.target.value)}
                aria-label="Journal entry date and time"
              />
            </label>
            <label>
              <span>Entry</span>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="What would you like to remember?"
                rows="4"
              />
            </label>
            <label>
              <span>Tags (comma separated)</span>
              <input
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="e.g. school, home"
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="modal-footer">
              <button
                type="button"
                className="pill-button"
                onClick={requestClose}
              >
                Cancel
              </button>
              <button className="primary-button" type="submit">
                {initialJournal ? 'Save changes' : 'Save journal entry'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

function MemberModal({ onClose, onSave, memberTerm = 'member' }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [frontNow, setFrontNow] = useState(false);
  const [error, setError] = useState('');
  const dirty = name.trim() !== '' || role.trim() !== '' || frontNow;
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);

  function submit(event) {
    event.preventDefault();
    try {
      onSave(name, role, { startFronting: frontNow });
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
        className="modal-card"
        onSubmit={submit}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-dialog-title"
      >
        <div className="modal-heading">
          <div className="modal-title-group">
            <h2 id="member-dialog-title">Add a {memberTerm}</h2>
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
        <label>
          <span>Name</span>
          <input
            autoFocus
            data-autofocus="true"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={`${memberTerm} name`}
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
          Start fronting right away
        </label>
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
            Add to system
          </button>
        </div>
      </form>
    </div>
  );
}

function HexColorInput({ label, value, onChange }) {
  const [hex, setHex] = useState(value);
  useEffect(() => {
    setHex(value);
  }, [value]);
  const valid = /^#[0-9a-f]{6}$/i.test(hex);
  return (
    <div className="hex-input-wrap">
      <input
        type="text"
        className="hex-color-input"
        value={hex}
        aria-label={`${label} hex value`}
        aria-invalid={!valid}
        aria-describedby={!valid ? `hex-error-${label}` : undefined}
        spellCheck={false}
        onChange={(event) => {
          const next = event.target.value;
          setHex(next);
          if (/^#[0-9a-f]{6}$/i.test(next)) onChange(next.toLowerCase());
        }}
        onBlur={() => {
          if (!valid) setHex(value);
        }}
      />
      {!valid && (
        <small className="hex-error" id={`hex-error-${label}`} role="alert">
          Not a valid hex color. Use the format #rrggbb — your last valid color
          is still applied.
        </small>
      )}
    </div>
  );
}

function ColorField({ label, id, value, onChange }) {
  return (
    <div className="profile-editor-color color-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="color"
        value={value}
        aria-label={`Choose ${label.toLowerCase()} color`}
        onChange={(event) => onChange(event.target.value)}
      />
      <HexColorInput label={label} value={value} onChange={onChange} />
    </div>
  );
}

function ProfilePreview({
  name,
  pronouns,
  role,
  color,
  appearance,
  layout = 'centered',
}) {
  const previewAppearance = appearance ?? {};
  const avatarSize = Math.max(
    28,
    Math.min(previewAppearance.avatarSize ?? 48, 72),
  );
  return (
    <div
      className={`profile-preview profile-preview-${layout}`}
      style={{
        backgroundColor: previewAppearance.backgroundColor,
        borderColor: color,
        color: previewAppearance.textColor,
        borderRadius: 16,
      }}
    >
      {layout === 'banner' && (
        <div
          className="preview-banner-color"
          style={{
            background: `linear-gradient(180deg, ${color} 0%, ${previewAppearance.surfaceColor} 100%)`,
          }}
          aria-hidden="true"
        />
      )}
      <div className="preview-hero-head">
        <div
          className="avatar avatar-large"
          style={{
            width: avatarSize,
            height: avatarSize,
            backgroundColor: color,
            fontSize: avatarSize * 0.52,
            borderColor: previewAppearance.surfaceColor,
          }}
          aria-hidden="true"
        >
          ✦
        </div>
        <div className="preview-identity">
          <h2
            style={{
              color: previewAppearance.nameColor,
              fontSize: Math.min(previewAppearance.nameSize ?? 21, 28),
            }}
          >
            {name || 'Name'}
          </h2>
          {pronouns && (
            <p
              className="preview-pronouns"
              style={{ color: previewAppearance.roleColor }}
            >
              {pronouns}
            </p>
          )}
          <p
            className="preview-role"
            style={{
              color: previewAppearance.roleColor,
              fontSize: Math.min(previewAppearance.roleSize ?? 12, 16),
            }}
          >
            {role || 'role'}
          </p>
        </div>
      </div>
      <div
        className="preview-card"
        style={{
          backgroundColor: previewAppearance.surfaceColor,
          borderColor: color,
        }}
      >
        <span style={{ color: previewAppearance.textColor }}>
          Cards use the card background and body text color.
        </span>
      </div>
    </div>
  );
}

const profileAppearanceColorFields = [
  ['Profile background', 'backgroundColor'],
  ['Card background', 'surfaceColor'],
  ['Body text', 'textColor'],
  ['Secondary text', 'mutedColor'],
  ['Name', 'nameColor'],
  ['Role', 'roleColor'],
];

const profileAppearanceRangeFields = [
  ['Avatar size', 'avatarSize', 48, 240],
  ['Name size', 'nameSize', 12, 48],
  ['Role size', 'roleSize', 8, 32],
  ['section spacing', 'spacing', 0, 48],
];

function ProfileAppearanceFields({
  appearance,
  onAppearanceChange,
  layout,
  onLayoutChange,
}) {
  return (
    <>
      <div className="editor-section">
        <h3>appearance colors</h3>
        <div className="profile-appearance-editor">
          {profileAppearanceColorFields.map(([label, key]) => (
            <ColorField
              key={key}
              label={label}
              id={`appearance-${key}`}
              value={appearance[key]}
              onChange={(value) => onAppearanceChange(key, value)}
            />
          ))}
        </div>
      </div>
      <div className="editor-section">
        <h3>appearance</h3>
        <div className="profile-appearance-editor">
          {profileAppearanceRangeFields.map(([label, key, min, max]) => (
            <div className="profile-range-control" key={key}>
              <label htmlFor={`appearance-range-${key}`}>{label}</label>
              <input
                id={`appearance-range-${key}`}
                type="range"
                min={min}
                max={max}
                value={appearance[key]}
                aria-valuetext={`${label} ${appearance[key]} pixels`}
                onChange={(event) =>
                  onAppearanceChange(key, Number(event.target.value))
                }
              />
              <output htmlFor={`appearance-range-${key}`}>
                {appearance[key]} px
              </output>
            </div>
          ))}
        </div>
      </div>
      <fieldset className="layout-picker">
        <legend>profile layout</legend>
        {profileLayouts.map((option) => (
          <label key={option} className={layout === option ? 'selected' : ''}>
            <input
              type="radio"
              name="profile-layout"
              value={option}
              checked={layout === option}
              onChange={(event) => onLayoutChange(event.target.value)}
            />
            {option}
          </label>
        ))}
      </fieldset>
    </>
  );
}

const defaultAppearanceColors = {
  backgroundColor: '#090812',
  surfaceColor: '#171524',
  textColor: '#eeeaff',
  mutedColor: '#918ba8',
  nameColor: '#eeeaff',
  roleColor: '#918ba8',
};

function ProfileModal({ member, onClose, onSave }) {
  const [name, setName] = useState(member.name);
  const [role, setRole] = useState(member.role);
  const [pronouns, setPronouns] = useState(member.pronouns ?? '');
  const [birthday, setBirthday] = useState(member.birthday ?? '');
  const [color, setColor] = useState(member.color);
  const [symbolColor, setSymbolColor] = useState(member.symbolColor);
  const [layout, setLayout] = useState(member.layout);
  const [appearance, setAppearance] = useState(member.appearance);
  const [fields, setFields] = useState(member.fields);
  const [error, setError] = useState('');
  const contrastWarning = getContrastWarning(
    appearance.backgroundColor,
    appearance.textColor,
    appearance.mutedColor,
    appearance.surfaceColor,
    appearance.nameColor,
    appearance.roleColor,
  );
  const dirty =
    name !== member.name ||
    role !== member.role ||
    pronouns !== (member.pronouns ?? '') ||
    birthday !== (member.birthday ?? '') ||
    color !== member.color ||
    symbolColor !== member.symbolColor ||
    layout !== member.layout ||
    JSON.stringify(appearance) !== JSON.stringify(member.appearance) ||
    JSON.stringify(fields) !== JSON.stringify(member.fields);
  const { cardRef, requestClose } = useModalDialog(onClose, dirty);

  function resetColors() {
    setColor('#895bfa');
    setSymbolColor('#895bfa');
    setAppearance((current) => ({
      ...current,
      ...defaultAppearanceColors,
    }));
  }

  function submit(event) {
    event.preventDefault();
    try {
      if (!name.trim()) throw new Error('Enter a name.');
      onSave({
        name: name.trim(),
        role: role.trim() || 'member',
        pronouns: pronouns.trim(),
        birthday: birthday.trim(),
        color,
        symbolColor,
        layout,
        appearance,
        fields,
      });
    } catch (caught) {
      setError(caught.message);
    }
  }

  function updateField(fieldId, updates) {
    setFields((current) =>
      current.map((field) =>
        field.id === fieldId ? { ...field, ...updates } : field,
      ),
    );
  }

  function moveField(index, direction) {
    setFields((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[target]] = [
        reordered[target],
        reordered[index],
      ];
      return reordered;
    });
  }

  function addField() {
    setFields((current) => [...current, createProfileField('New field')]);
    setError('');
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <form
        className="modal-card profile-editor"
        onSubmit={submit}
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
      >
        <div className="modal-heading">
          <div className="modal-title-group">
            <h2 id="profile-dialog-title">Edit profile</h2>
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
        {contrastWarning && (
          <div className="contrast-warning" role="alert">
            {contrastWarning}
            <button type="button" className="text-button" onClick={resetColors}>
              Reset colors
            </button>
          </div>
        )}
        <ProfilePreview
          name={name}
          pronouns={pronouns}
          role={role}
          color={color}
          appearance={appearance}
          layout={layout}
        />
        <section className="editor-section">
          <h3>Basics</h3>
          <label>
            <span>Name</span>
            <input
              data-autofocus="true"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label>
            <span>Role</span>
            <input
              value={role}
              onChange={(event) => setRole(event.target.value)}
            />
          </label>
          <label>
            <span>Pronouns</span>
            <input
              value={pronouns}
              onChange={(event) => setPronouns(event.target.value)}
              placeholder="e.g. they/them"
            />
          </label>
          <label>
            <span>Birthday</span>
            <input
              type="date"
              value={birthday}
              onChange={(event) => setBirthday(event.target.value)}
            />
          </label>
        </section>
        <section className="editor-section">
          <h3>Colors</h3>
          <ColorField
            id="profile-color"
            label="Member color"
            value={color}
            onChange={setColor}
          />
          <ColorField
            id="profile-symbol-color"
            label="Symbol color"
            value={symbolColor}
            onChange={setSymbolColor}
          />
        </section>
        <ProfileAppearanceFields
          appearance={appearance}
          onAppearanceChange={(key, value) =>
            setAppearance((current) => ({ ...current, [key]: value }))
          }
          layout={layout}
          onLayoutChange={setLayout}
        />
        <section className="editor-section custom-fields-editor">
          <div className="section-heading">
            <span>Custom fields</span>
            <button type="button" className="inline-link" onClick={addField}>
              Add field +
            </button>
          </div>
          {fields.map((field, index) => (
            <div className="custom-field-editor" key={field.id}>
              <div className="custom-field-main">
                <input
                  aria-label="Field name"
                  value={field.label}
                  onChange={(event) =>
                    updateField(field.id, { label: event.target.value })
                  }
                />
                <input
                  aria-label={`${field.label || 'Custom'} field value`}
                  value={field.value}
                  onChange={(event) =>
                    updateField(field.id, { value: event.target.value })
                  }
                  placeholder="Value"
                />
                <div className="field-order-controls">
                  <button
                    type="button"
                    aria-label={`Move ${field.label} up`}
                    title={`Move ${field.label} up`}
                    disabled={index === 0}
                    onClick={() => moveField(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${field.label} down`}
                    title={`Move ${field.label} down`}
                    disabled={index === fields.length - 1}
                    onClick={() => moveField(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="remove-field"
                    aria-label={`Remove ${field.label} field`}
                    title={`Remove ${field.label} field`}
                    onClick={() =>
                      setFields((current) =>
                        current.filter((item) => item.id !== field.id),
                      )
                    }
                  >
                    ×
                  </button>
                </div>
              </div>
              <div className="field-style-controls">
                <label>
                  <span>Text</span>
                  <input
                    type="color"
                    aria-label={`${field.label || 'Field'} text color`}
                    value={field.style.color}
                    onChange={(event) =>
                      updateField(field.id, {
                        style: { ...field.style, color: event.target.value },
                      })
                    }
                  />
                </label>
                <label>
                  <span>Background</span>
                  <input
                    type="color"
                    aria-label={`${field.label || 'Field'} background color`}
                    value={field.style.backgroundColor}
                    onChange={(event) =>
                      updateField(field.id, {
                        style: {
                          ...field.style,
                          backgroundColor: event.target.value,
                        },
                      })
                    }
                  />
                </label>
                <label>
                  <span>Font size</span>
                  <input
                    type="range"
                    min="10"
                    max="48"
                    value={field.style.fontSize}
                    aria-label={`${field.label || 'Field'} font size`}
                    aria-valuetext={`${field.style.fontSize} pixels`}
                    onChange={(event) =>
                      updateField(field.id, {
                        style: {
                          ...field.style,
                          fontSize: Number(event.target.value),
                        },
                      })
                    }
                  />
                  <output>{field.style.fontSize} px</output>
                </label>
                <label>
                  <span>Height</span>
                  <input
                    type="range"
                    min="48"
                    max="500"
                    value={field.style.minHeight}
                    aria-label={`${field.label || 'Field'} minimum height`}
                    aria-valuetext={`${field.style.minHeight} pixels`}
                    onChange={(event) =>
                      updateField(field.id, {
                        style: {
                          ...field.style,
                          minHeight: Number(event.target.value),
                        },
                      })
                    }
                  />
                  <output>{field.style.minHeight} px</output>
                </label>
                <label>
                  <span>Width</span>
                  <select
                    value={field.style.width}
                    aria-label={`${field.label || 'Field'} width`}
                    onChange={(event) =>
                      updateField(field.id, {
                        style: { ...field.style, width: event.target.value },
                      })
                    }
                  >
                    <option value="full">Full</option>
                    <option value="half">Half</option>
                  </select>
                </label>
              </div>
            </div>
          ))}
          {fields.length === 0 && (
            <p className="muted">
              Add labels like pronouns, interests, or notes.
            </p>
          )}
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
            Save profile
          </button>
        </div>
      </form>
    </div>
  );
}

function TutorialModal({ step, onBack, onNext, onSkip }) {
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

function OnboardingModal({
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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

function SettingsSection({
  id,
  label,
  description,
  count,
  open,
  onToggle,
  children,
}) {
  const panelId = `settings-panel-${id}`;
  const buttonId = `settings-button-${id}`;
  return (
    <div className={`settings-accordion-item ${open ? 'open' : ''}`}>
      <button
        type="button"
        id={buttonId}
        className="settings-accordion-trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="settings-accordion-text">
          <span className="settings-accordion-label">
            {label}
            {typeof count === 'number' ? (
              <span className="settings-count">{count}</span>
            ) : null}
          </span>
          <small className="settings-accordion-desc">{description}</small>
        </span>
        <span className="settings-accordion-chevron" aria-hidden="true">
          <Icon name="chevronDown" size={18} />
        </span>
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!open}
        className="settings-accordion-panel"
      >
        {open ? children : null}
      </div>
    </div>
  );
}

function SettingsPanel({
  data,
  deletedMembers,
  undoCount,
  accentHex,
  setAccentHex,
  openSection,
  setOpenSection,
  onUpdateSettings,
  onUpdateSystemProfile,
  onRestoreMember,
  onPermanentlyDeleteArchived,
  onRestoreDeleted,
  onPermanentlyDeleteDeleted,
  onUndo,
  onExport,
  onImport,
  onClear,
  onReplayTour,
  storageBroken,
  lastBackupAt,
  importInputRef,
}) {
  const toggle = (id) => setOpenSection(openSection === id ? null : id);
  const s = data.settings;
  const memberTerm = s.memberTerm || 'member';
  const memberTermPlural = memberTerm.endsWith('s')
    ? memberTerm
    : `${memberTerm}s`;
  const accentValid = /^#[0-9a-f]{6}$/i.test(accentHex);
  const backupAgeLabel = lastBackupAt
    ? `Last backup: ${formatDate(lastBackupAt)} · ${formatTime(lastBackupAt)}`
    : 'Last backup: never';

  return (
    <>
      <Header title="Settings" />
      <p className="settings-intro">
        Changes in this panel are saved automatically. Choose a section to open
        it.
      </p>
      {storageBroken && (
        <div className="contrast-warning" role="alert">
          Local saving failed. Export a backup from Data & backups before you
          close the app so your changes are not lost.
        </div>
      )}
      <div className="settings-accordion">
        <SettingsSection
          id="appearance"
          label="Appearance"
          description="Theme, colors, contrast, and text size."
          open={openSection === 'appearance'}
          onToggle={() => toggle('appearance')}
        >
          <div className="settings-card">
            <div className="settings-row">
              <label htmlFor="setting-dark-mode">Dark mode</label>
              <button
                id="setting-dark-mode"
                className={`toggle ${s.darkMode ? 'on' : ''}`}
                role="switch"
                aria-checked={s.darkMode}
                aria-label="Dark mode"
                onClick={() =>
                  onUpdateSettings((c) => ({ darkMode: !c.darkMode }))
                }
              >
                <i />
              </button>
            </div>
            <div className="settings-row">
              <span className="settings-text">
                <span>Accent color</span>
                <small className="settings-desc">
                  Used for buttons and highlights. Pick a swatch or enter a hex
                  value like #895bfa.
                </small>
              </span>
              <div className="accent-picker">
                <input
                  type="color"
                  aria-label="Choose accent color"
                  value={s.accent}
                  onChange={(event) => {
                    setAccentHex(event.target.value);
                    onUpdateSettings(() => ({ accent: event.target.value }));
                  }}
                />
                <input
                  type="text"
                  aria-label="Accent color hex value"
                  aria-invalid={accentValid ? undefined : 'true'}
                  aria-describedby={
                    accentValid ? undefined : 'accent-hex-error'
                  }
                  value={accentHex}
                  maxLength={7}
                  onBlur={() => {
                    if (!accentValid) {
                      setAccentHex(s.accent);
                    }
                  }}
                  onChange={(event) => {
                    const value = event.target.value;
                    setAccentHex(value);
                    if (!/^#[0-9a-f]{6}$/i.test(value)) return;
                    onUpdateSettings(() => ({ accent: value.toLowerCase() }));
                  }}
                />
              </div>
              {!accentValid && (
                <small id="accent-hex-error" className="hex-error" role="alert">
                  Not a valid hex color. Use #rrggbb — your last valid color is
                  still applied.
                </small>
              )}
              <div className="accent-swatches">
                {profileColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={
                      s.accent.toLowerCase() === color
                        ? 'accent-swatch selected'
                        : 'accent-swatch'
                    }
                    style={{ backgroundColor: color }}
                    aria-label={`Use accent ${color}`}
                    aria-pressed={s.accent.toLowerCase() === color}
                    onClick={() => {
                      setAccentHex(color);
                      onUpdateSettings(() => ({ accent: color }));
                    }}
                  />
                ))}
              </div>
            </div>
            <div className="settings-row">
              <span className="settings-text">
                <span>High contrast</span>
                <small className="settings-desc">
                  Stronger borders, solid surfaces, and brighter text for easier
                  reading.
                </small>
              </span>
              <button
                className={`toggle ${s.highContrast ? 'on' : ''}`}
                role="switch"
                aria-checked={s.highContrast}
                aria-label="High contrast"
                onClick={() =>
                  onUpdateSettings((c) => ({ highContrast: !c.highContrast }))
                }
              >
                <i />
              </button>
            </div>
            <div className="settings-row">
              <label htmlFor="global-font-size" className="settings-text">
                <span>Text size</span>
                <small className="settings-desc">
                  Scales text across the app, from 12 px to 24 px.
                </small>
              </label>
              <div className="range-control">
                <input
                  id="global-font-size"
                  type="range"
                  min="12"
                  max="24"
                  step="1"
                  value={s.fontSize}
                  aria-valuetext={`${s.fontSize} pixels`}
                  onChange={(event) =>
                    onUpdateSettings(() => ({
                      fontSize: Number(event.target.value),
                    }))
                  }
                />
                <output htmlFor="global-font-size">{s.fontSize} px</output>
              </div>
            </div>
            <div className="settings-row">
              <label htmlFor="font-choice">Font</label>
              <select
                id="font-choice"
                value={s.fontChoice}
                onChange={(event) =>
                  onUpdateSettings(() => ({ fontChoice: event.target.value }))
                }
              >
                {fontChoices.map((choice) => (
                  <option key={choice} value={choice}>
                    {choice === 'system-ui'
                      ? 'System UI'
                      : choice.split(',')[0]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </SettingsSection>

        <SettingsSection
          id="fronting"
          label="Fronting"
          description="Fronting style and gentle check-in prompts."
          open={openSection === 'fronting'}
          onToggle={() => toggle('fronting')}
        >
          <div className="settings-card">
            <div className="settings-row">
              <label htmlFor="fronting-mode" className="settings-text">
                <span>Fronting style</span>
                <small className="settings-desc">
                  {s.frontingMode === 'single'
                    ? 'Single front: starting a new session ends the current one. Use Switch to on the front bar.'
                    : 'Multiple co-fronts: several people can front at the same time — the default.'}
                </small>
              </label>
              <select
                id="fronting-mode"
                value={s.frontingMode ?? 'multiple'}
                onChange={(event) =>
                  onUpdateSettings(() => ({
                    frontingMode: event.target.value,
                  }))
                }
              >
                <option value="single">Single front</option>
                <option value="multiple">Multiple co-fronts</option>
              </select>
            </div>
            <div className="settings-row">
              <span className="settings-text">
                <span>Check-in prompt</span>
                <small className="settings-desc">
                  Show a gentle check-in prompt on Home after a period without
                  activity (while the app is open).
                </small>
              </span>
              <button
                className={`toggle ${s.checkInReminders ? 'on' : ''}`}
                role="switch"
                aria-checked={s.checkInReminders === true}
                aria-label="Show check-in prompt on Home"
                onClick={() =>
                  onUpdateSettings((c) => ({
                    checkInReminders: !c.checkInReminders,
                  }))
                }
              >
                <i />
              </button>
            </div>
            {s.checkInReminders && (
              <div className="settings-row">
                <label htmlFor="checkin-interval">Remind after</label>
                <select
                  id="checkin-interval"
                  value={s.checkInIntervalHours ?? 24}
                  onChange={(event) =>
                    onUpdateSettings(() => ({
                      checkInIntervalHours: Number(event.target.value),
                    }))
                  }
                >
                  <option value="6">6 hours</option>
                  <option value="12">12 hours</option>
                  <option value="24">24 hours</option>
                  <option value="48">2 days</option>
                  <option value="168">7 days</option>
                </select>
              </div>
            )}
          </div>
        </SettingsSection>

        <SettingsSection
          id="system"
          label="System profile"
          description="Your system name, avatar, pronouns, and terminology."
          open={openSection === 'system'}
          onToggle={() => toggle('system')}
        >
          <div className="settings-card system-settings">
            <label>
              <span>System avatar image link</span>
              <input
                value={data.systemProfile.avatarUrl}
                maxLength={2048}
                onChange={(event) =>
                  onUpdateSystemProfile({ avatarUrl: event.target.value })
                }
                placeholder="https://… or a data: image"
              />
              <small className="muted">
                Shown on Home when set. Image links load from the network, so
                they do not work offline. Leave empty to use the ✦ symbol.
              </small>
            </label>
            {data.systemProfile.avatarUrl && (
              <div className="system-avatar-preview">
                <img
                  src={data.systemProfile.avatarUrl}
                  alt={`${data.systemProfile.name || 'System'} avatar preview`}
                />
                <button
                  type="button"
                  className="text-button"
                  onClick={() => onUpdateSystemProfile({ avatarUrl: '' })}
                >
                  Remove avatar
                </button>
              </div>
            )}
            <label>
              <span>{s.systemTerm || 'system'} name</span>
              <input
                value={data.systemProfile.name}
                maxLength={120}
                onChange={(event) =>
                  onUpdateSystemProfile({ name: event.target.value })
                }
                placeholder="System name"
              />
            </label>
            <label>
              <span>Pronouns</span>
              <input
                value={data.systemProfile.pronouns}
                maxLength={80}
                onChange={(event) =>
                  onUpdateSystemProfile({ pronouns: event.target.value })
                }
                placeholder="they/them"
              />
            </label>
            <label>
              <span>
                System tag ({data.systemProfile.tag.length}/
                {MAX_SYSTEM_TAG_LENGTH})
              </span>
              <input
                maxLength={MAX_SYSTEM_TAG_LENGTH}
                value={data.systemProfile.tag}
                onChange={(event) =>
                  onUpdateSystemProfile({
                    tag: event.target.value.slice(0, MAX_SYSTEM_TAG_LENGTH),
                  })
                }
                placeholder={`Up to ${MAX_SYSTEM_TAG_LENGTH} characters`}
              />
            </label>
            <label>
              <span>Description</span>
              <textarea
                rows="3"
                maxLength={400}
                value={data.systemProfile.description}
                onChange={(event) =>
                  onUpdateSystemProfile({ description: event.target.value })
                }
                placeholder="A little about your system"
              />
            </label>
            <div className="settings-row">
              <span className="settings-text">
                <span>System color</span>
                <small className="settings-desc">
                  Used for the system symbol on Home.
                </small>
              </span>
              <div className="accent-picker">
                <input
                  type="color"
                  aria-label="Choose system color"
                  value={data.systemProfile.color}
                  onChange={(event) =>
                    onUpdateSystemProfile({ color: event.target.value })
                  }
                />
              </div>
            </div>
            <label>
              <span>Term for people in your system</span>
              <small className="settings-desc">
                Used across the app, such as “member”, “alter”, or “headmate”.
              </small>
              <input
                value={s.memberTerm}
                maxLength={24}
                onChange={(event) =>
                  onUpdateSettings(() => ({
                    memberTerm: event.target.value.slice(0, 24) || 'member',
                  }))
                }
              />
            </label>
            <label>
              <span>Term for your system</span>
              <small className="settings-desc">
                Used in the greeting when no system name is set.
              </small>
              <input
                value={s.systemTerm}
                maxLength={24}
                onChange={(event) =>
                  onUpdateSettings(() => ({
                    systemTerm: event.target.value.slice(0, 24) || 'system',
                  }))
                }
              />
            </label>
          </div>
        </SettingsSection>

        <SettingsSection
          id="archived"
          label={`Archived ${memberTermPlural}`}
          description={`Restore or permanently delete archived ${memberTermPlural}.`}
          count={data.archivedMembers.length}
          open={openSection === 'archived'}
          onToggle={() => toggle('archived')}
        >
          <div className="settings-card archived-members">
            {data.archivedMembers.length === 0 ? (
              <p className="muted">No archived {memberTermPlural}.</p>
            ) : (
              data.archivedMembers.map((member) => (
                <div className="archived-member-row" key={member.id}>
                  <span>
                    <strong>{member.name}</strong>
                    <small>
                      {member.archivedAt
                        ? `Archived ${formatDate(member.archivedAt)}`
                        : 'Archived'}
                    </small>
                  </span>
                  <div>
                    <button
                      type="button"
                      onClick={() => onRestoreMember(member.id)}
                    >
                      Restore
                    </button>
                    <button
                      className="danger-action"
                      type="button"
                      onClick={() => onPermanentlyDeleteArchived(member.id)}
                    >
                      Delete permanently
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SettingsSection>

        <SettingsSection
          id="deleted"
          label="Recently deleted"
          description={`Restore or permanently delete recently deleted ${memberTermPlural}.`}
          count={deletedMembers.length}
          open={openSection === 'deleted'}
          onToggle={() => toggle('deleted')}
        >
          <div className="settings-card archived-members">
            {deletedMembers.length === 0 ? (
              <p className="muted">
                No recently deleted {memberTermPlural}. Deleted{' '}
                {memberTermPlural} keep their journal entries until permanently
                deleted.
              </p>
            ) : (
              deletedMembers.map((member) => (
                <div className="archived-member-row" key={member.id}>
                  <span>
                    <strong>{member.name}</strong>
                    <small>
                      {member.deletedAt
                        ? `Deleted ${formatDate(member.deletedAt)} · ${formatTime(member.deletedAt)}`
                        : 'Deleted'}
                    </small>
                  </span>
                  <div>
                    <button
                      type="button"
                      onClick={() => onRestoreDeleted(member.id)}
                    >
                      Restore
                    </button>
                    <button
                      className="danger-action"
                      type="button"
                      onClick={() => onPermanentlyDeleteDeleted(member)}
                    >
                      Delete permanently
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SettingsSection>

        <SettingsSection
          id="data"
          label="Data & backups"
          description="Export, import, undo, or clear local data."
          open={openSection === 'data'}
          onToggle={() => toggle('data')}
        >
          <p className="settings-note backup-warning">
            Backup privacy: export and import files are plaintext and may
            contain sensitive member names, notes, and journal entries. Anyone
            with the file can read it — keep backups private and only import
            backups you trust.
          </p>
          <p className="settings-note">{backupAgeLabel}</p>
          <div className="settings-card settings-actions">
            {undoCount > 0 && (
              <button type="button" onClick={onUndo}>
                <Icon name="undo" size={18} />
                <span>
                  <strong>Undo last change</strong>
                  <small>Works until you close or reload the app.</small>
                </span>
              </button>
            )}
            <button type="button" onClick={onExport}>
              <Icon name="download" size={18} />
              <span>
                <strong>Export a backup</strong>
                <small>Choose where to save a plaintext JSON file.</small>
              </span>
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              aria-describedby="import-help"
            >
              <Icon name="upload" size={18} />
              <span>
                <strong>Import a backup</strong>
                <small id="import-help">
                  Replaces everything on this device after you confirm.
                </small>
              </span>
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={onImport}
              hidden
              aria-label="Choose a backup file to import"
            />
            <button type="button" className="danger-action" onClick={onClear}>
              <Icon name="trash" size={18} />
              <span>
                <strong>Clear local data</strong>
                <small>
                  Deletes {memberTermPlural}, journal entries, and your system
                  profile. Undo works only until you close the app.
                </small>
              </span>
            </button>
          </div>
        </SettingsSection>

        <SettingsSection
          id="about"
          label="About & tour"
          description="Version info, privacy, and replay the quick tour."
          open={openSection === 'about'}
          onToggle={() => toggle('about')}
        >
          <div className="settings-card version-row">
            <span>Stellarlink · version 1.0</span>
            <small>Offline by design</small>
          </div>
          <div className="settings-card about-card">
            <p>
              <strong>No accounts. No cloud. No analytics.</strong> Everything
              stays on this device and nothing is sent over the network.
            </p>
            <p>
              Backups are plaintext JSON files — anyone who can open one can
              read it. Keep them private.
            </p>
            <p>
              Sync with other apps (such as PluralKit) is intentionally not
              included. Data is not encrypted by the app; your device lock and
              file permissions protect it.
            </p>
          </div>
          <button
            type="button"
            className="inline-link replay-tutorial"
            onClick={onReplayTour}
          >
            Take the quick tour
          </button>
        </SettingsSection>
      </div>
    </>
  );
}
