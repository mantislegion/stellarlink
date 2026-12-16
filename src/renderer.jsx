import {
  StrictMode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createRoot } from 'react-dom/client';
import { version as APP_VERSION } from '../package.json';
import {
  addMemberLink,
  archiveMember as applyArchiveMember,
  bulkAddTag,
  bulkArchiveMembers,
  bulkDeleteJournals,
  bulkDeleteMembers,
  buildBackupPayload,
  buildDiagnostics,
  createClearedState,
  createFrontEntry,
  convertSimplyPluralExport,
  hashPin,
  isSimplyPluralExport,
  makePinSalt,
  splitFrontEntry,
  createInitialState,
  createJournal,
  createMember,
  createProfileTemplate,
  deleteFrontEntry,
  deleteProfileTemplate,
  deleteTag,
  dismissCheckIn,
  filterMembers,
  findDuplicateMembers,
  formatDuration,
  getCheckInStatus,
  getFrontOverview,
  getFrontTimeline,
  getGreeting,
  getMemberStats,
  getReadableAccent,
  groupFrontEntries,
  LEGACY_STORAGE_KEYS,
  listMemberRoles,
  listProfileTemplates,
  listTags,
  MAX_BACKUP_BYTES,
  mergeFrontEntries,
  mergeMembers,
  migrateState,
  normalizeLockSecret,
  paginate,
  permanentlyDeleteMember,
  profileColors,
  reconcileFronting,
  removeFront,
  removeMemberLink,
  renameTag,
  restoreArchivedMember as applyRestoreArchivedMember,
  restoreDeletedMember,
  saveProfileTemplate,
  searchJournals,
  setFront,
  setMapNodePosition,
  setPrimaryFronter,
  softDeleteMember,
  sortJournals,
  STORAGE_KEY,
  togglePinned,
  updateFrontSessionGroup,
  updateJournalEntry,
  updateMemberLink,
  updateMemberNotes,
  updateMemberProfile,
  validateState,
  verifyBackupChecksum,
} from './domain.js';
import { Icon } from './components/Icon.jsx';
import { AppLockScreen } from './components/AppLockScreen.jsx';
import { TutorialModal, tutorialSteps } from './components/TutorialModal.jsx';
import { ConfirmContext, ConfirmDialog } from './components/ConfirmDialog.jsx';
import { Avatar } from './components/Avatar.jsx';
import { Header } from './components/Header.jsx';
import { ShortcutsHelp } from './components/ShortcutsHelp.jsx';
import { EmptyState } from './components/EmptyState.jsx';
import { FrontWeekStats } from './components/FrontWeekStats.jsx';
import { JournalMarkdown } from './components/JournalMarkdown.jsx';
import { HexColorInput } from './components/ColorInputs.jsx';
import { GlobalSearch, navigation } from './components/GlobalSearch.jsx';
import { MemberProfile } from './components/MemberProfile.jsx';
import { LogList } from './components/LogList.jsx';
import { FrontEntryModal } from './components/FrontEntryModal.jsx';
import { FrontTimeline } from './components/FrontTimeline.jsx';
import { JournalModal } from './components/JournalModal.jsx';
import { MemberModal } from './components/MemberModal.jsx';
import {
  ProfileModal,
  ProfileAppearanceModal,
} from './components/ProfileModal.jsx';
import { OnboardingModal } from './components/OnboardingModal.jsx';
import { SettingsPanel } from './components/SettingsPanel.jsx';
import { SystemMapBoard } from './components/SystemMapBoard.jsx';
import { HomeDashboard, HomeSlot } from './components/HomeDashboard.jsx';
import { loadHomeLayout, saveHomeLayout } from './homeDashboard.js';
import {
  downloadBlob,
  formatBytes,
  formatDate,
  formatTime,
} from './helpers.js';
import { useSystemStore } from './useSystemStore.js';
import { logError } from './logger.js';
import './styles/01-foundation.css';
import './styles/02-layout-overview.css';
import './styles/03-responsive-forms-members.css';
import './styles/04-settings-modals.css';
import './styles/05-light-theme.css';
import './styles/06-high-contrast.css';
import './styles/07-front-timeline.css';
import './styles/08-motion-profile-overrides.css';
import './styles/09-home-front-card.css';
import './styles/10-home-dashboard.css';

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

function readAppLock() {
  try {
    const raw = localStorage.getItem('stellarlink.appLock');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function writeAppLock(lock) {
  try {
    if (lock) localStorage.setItem('stellarlink.appLock', JSON.stringify(lock));
    else localStorage.removeItem('stellarlink.appLock');
  } catch {
    // Storage failures are surfaced by the main persistence path.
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

function memberCardText(member) {
  const lines = [member.name || 'Member'];
  lines.push(
    member.symbol
      ? `${member.symbol} ${member.role || 'member'}`
      : member.role || 'member',
  );
  if (member.pronouns) lines.push(member.pronouns);
  const statusParts = [member.status, member.mood, member.energy].filter(
    Boolean,
  );
  if (statusParts.length) lines.push(statusParts.join(' · '));
  if (member.birthday) lines.push(`Birthday: ${member.birthday}`);
  for (const field of member.fields ?? []) {
    if (field.label && field.value)
      lines.push(`${field.label}: ${field.value}`);
  }
  if (member.notes?.trim()) lines.push('', member.notes.trim());
  lines.push('', '— Stellarlink member card');
  return lines.join('\n');
}

function loadCardImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function drawMemberCardImage(member) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  const appearance = member.appearance ?? {};
  const background = appearance.backgroundColor || '#171524';
  const accent = member.color || '#895bfa';
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, canvas.width, 14);
  ctx.beginPath();
  ctx.arc(150, 190, 86, 0, Math.PI * 2);
  ctx.fill();
  const avatar = await loadCardImage(member.avatarUrl);
  ctx.save();
  ctx.beginPath();
  ctx.arc(150, 190, 86, 0, Math.PI * 2);
  ctx.clip();
  if (avatar) {
    const scale = Math.max(172 / avatar.width, 172 / avatar.height);
    const width = avatar.width * scale;
    const height = avatar.height * scale;
    ctx.drawImage(avatar, 150 - width / 2, 190 - height / 2, width, height);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 72px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      member.symbol || (member.name || '?').trim().charAt(0).toUpperCase(),
      150,
      196,
    );
  }
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const textColor = appearance.textColor || '#eeeaff';
  const mutedColor = appearance.mutedColor || '#918ba8';
  const nameColor = appearance.nameColor || textColor;
  let x = 280;
  let y = 140;
  ctx.fillStyle = nameColor;
  ctx.font = '700 52px system-ui, sans-serif';
  ctx.fillText(member.name || 'Member', x, y, 580);
  y += 44;
  ctx.fillStyle = textColor;
  ctx.font = '400 28px system-ui, sans-serif';
  const roleLine = [member.symbol, member.role || 'member', member.pronouns]
    .filter(Boolean)
    .join(' · ');
  ctx.fillText(roleLine, x, y, 580);
  const statusParts = [member.status, member.mood, member.energy].filter(
    Boolean,
  );
  if (statusParts.length) {
    y += 44;
    ctx.fillStyle = mutedColor;
    ctx.font = '400 26px system-ui, sans-serif';
    ctx.fillText(statusParts.join(' · '), x, y, 580);
  }
  if (member.birthday) {
    y += 40;
    ctx.fillStyle = mutedColor;
    ctx.fillText(`Birthday: ${member.birthday}`, x, y, 580);
  }
  y += 56;
  ctx.font = '400 24px system-ui, sans-serif';
  for (const field of (member.fields ?? []).slice(0, 6)) {
    if (!field.label || !field.value) continue;
    ctx.fillStyle = mutedColor;
    ctx.fillText(
      `${field.label}: ${String(field.value).slice(0, 60)}`,
      x,
      y,
      580,
    );
    y += 36;
    if (y > 480) break;
  }
  ctx.fillStyle = mutedColor;
  ctx.font = '400 20px system-ui, sans-serif';
  ctx.fillText('Stellarlink member card', 56, 500);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error('Could not create card image.')),
      'image/png',
    );
  });
}

function LoadedTime() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return new Date(now);
}

function App() {
  const [startup] = useState(getStartupState);
  const [initialData] = useState(() => {
    const initial = startup.data;
    if (!initial) return initial;
    try {
      return validateState(initial);
    } catch {
      return initial;
    }
  });
  const {
    data,
    setData,
    dataRef,
    pushAndSet,
    burstAndSet,
    undoLast: undoLastFromStore,
    undoCount,
    undoDismissed,
    setUndoDismissed,
  } = useSystemStore(initialData, {
    validateOnSet: import.meta.env.DEV ? validateState : undefined,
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
  }, []);
  const [modal, setModal] = useState(null);
  const [onboardStep, setOnboardStep] = useState(null);
  const [memberQuery, setMemberQuery] = useState('');
  const [journalQuery, setJournalQuery] = useState('');

  const [notice, setNotice] = useState(null);
  const [tutorialStep, setTutorialStep] = useState(null);
  const [editingFrontId, setEditingFrontId] = useState(null);
  const [frontMode, setFrontMode] = useState('live');
  const [editingJournalId, setEditingJournalId] = useState(null);
  // The undo bar auto-dismisses so it does not sit over content indefinitely;
  // each new undoable change resets the timer via the undoCount dep.
  useEffect(() => {
    if (undoCount === 0 || undoDismissed) return undefined;
    const timer = setTimeout(() => setUndoDismissed(true), 10_000);
    return () => clearTimeout(timer);
  }, [undoCount, undoDismissed]);
  const scrollPositionsRef = useRef(new Map());
  const [confirmRequest, setConfirmRequest] = useState(null);
  const confirmResolverRef = useRef(null);
  const [memberSort, setMemberSort] = useState('name');
  const [memberRole, setMemberRole] = useState('all');
  const [frontingOnly, setFrontingOnly] = useState(false);
  const [frontMergeSelection, setFrontMergeSelection] = useState(
    () => new Set(),
  );
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [memberSelectMode, setMemberSelectMode] = useState(false);
  const [recolorMemberId, setRecolorMemberId] = useState(null);
  const [recolorDraft, setRecolorDraft] = useState('#895bfa');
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
  const [appLock, setAppLock] = useState(() => readAppLock());
  const [locked, setLocked] = useState(() => Boolean(readAppLock()));
  const [homeLayout, setHomeLayout] = useState(() => loadHomeLayout());
  useEffect(() => {
    saveHomeLayout(homeLayout);
  }, [homeLayout]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('stellarlink.sidebarCollapsed') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(
        'stellarlink.sidebarCollapsed',
        sidebarCollapsed ? '1' : '0',
      );
    } catch {
      // Non-critical UI preference; ignore storage errors.
    }
  }, [sidebarCollapsed]);
  useEffect(() => {
    if (data?.settings?.fontSize) {
      document.documentElement.style.fontSize = `${data.settings.fontSize}px`;
    }
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [data?.settings?.fontSize]);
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

  function undoLast() {
    if (!undoLastFromStore()) return;
    setSelectedMemberIds(new Set());
    setSelectedJournalIds(new Set());
    showNotice('Undone.');
  }

  function persistNow(snapshot) {
    if (!snapshot) return;
    try {
      const saved = JSON.stringify(snapshot);
      try {
        validateState(JSON.parse(saved));
      } catch (error) {
        logError('persist-invalid', {
          errorName: error?.constructor?.name ?? 'Error',
        });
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
      logError('persist-failed', {
        errorName: error?.constructor?.name ?? 'Error',
      });
      notesPendingRef.current = false;
      setNotesSaveStatus('save failed');
      setStorageBroken(true);
      setNotice({
        text: `Could not save local data: ${error instanceof Error ? error.message : 'storage unavailable'}. Your latest changes are still in this window — export a backup from Settings before closing.`,
        kind: 'error',
      });
    }
  }

  const persistTimerRef = useRef(null);

  // Debounced persistence: bursts of typing/recoloring coalesce into one
  // validate+write per quiet period instead of one per keystroke-state.
  useEffect(() => {
    if (!data) return;
    persistTimerRef.current = setTimeout(() => persistNow(data), 250);
    return () => clearTimeout(persistTimerRef.current);
  }, [data]);

  // Flush a pending write when the window closes or hides so the debounce
  // can never lose the last edit.
  useEffect(() => {
    function flush() {
      if (persistTimerRef.current) {
        clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
        persistNow(dataRef.current);
      }
    }
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') flush();
    }
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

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
          member: memberById.get(journal.linkedMemberIds?.[0]),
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

  function setAppPin(pin) {
    const secret = normalizeLockSecret(pin);
    const salt = makePinSalt();
    const lock = { salt, hash: hashPin(secret, salt) };
    writeAppLock(lock);
    setAppLock(lock);
    setLocked(false);
  }

  function clearAppPin() {
    writeAppLock(null);
    setAppLock(null);
    setLocked(false);
  }

  function unlockWithPin(pin) {
    if (!appLock) return true;
    if (hashPin(normalizeLockSecret(pin), appLock.salt) === appLock.hash) {
      setLocked(false);
      return true;
    }
    return false;
  }

  function verifyAppPin(pin) {
    return (
      Boolean(appLock) &&
      hashPin(normalizeLockSecret(pin), appLock.salt) === appLock.hash
    );
  }

  function closeOnboarding() {
    setOnboardStep(null);
  }

  function onboardingAddMember(name, role, frontNow) {
    const created = createMember(name, role);
    const ts = new Date().toISOString();
    pushAndSet((current) => {
      const next = { ...current, members: [...current.members, created] };
      return frontNow ? setFront(next, created.id, ts) : next;
    });
    setOnboardStep(2);
  }

  function onboardingSetFront(memberId) {
    pushAndSet((current) => setFront(current, memberId));
  }

  function onboardingClearFront(memberId) {
    pushAndSet((current) => removeFront(current, memberId));
  }

  function onboardingNameSystem(name) {
    pushAndSet((current) => ({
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

  function saveScrollPosition(index = navIndex) {
    scrollPositionsRef.current.set(index, window.scrollY);
  }

  function restoreScrollPosition(index) {
    requestAnimationFrame(() => {
      window.scrollTo(0, scrollPositionsRef.current.get(index) ?? 0);
    });
  }

  function pushNav(entry) {
    saveScrollPosition();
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
    requestAnimationFrame(() => window.scrollTo(0, 0));
  }

  function goBack() {
    if (navIndex <= 0) return;
    saveScrollPosition();
    const target = navIndex - 1;
    setNavState((current) =>
      current.index > 0 ? { ...current, index: current.index - 1 } : current,
    );
    restoreScrollPosition(target);
  }

  function goForward() {
    if (navIndex >= navHistory.length - 1) return;
    saveScrollPosition();
    const target = navIndex + 1;
    setNavState((current) =>
      current.index < current.history.length - 1
        ? { ...current, index: current.index + 1 }
        : current,
    );
    restoreScrollPosition(target);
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
    const currentMember = (dataRef.current?.members ?? []).find(
      (member) => member.id === memberId,
    );
    if (!currentMember || currentMember.notes === notes) return;
    notesPendingRef.current = true;
    pushAndSet((current) => updateMemberNotes(current, memberId, notes));
  }

  function togglePinnedMember(member) {
    pushAndSet((current) => togglePinned(current, member.id));
    showNotice(
      member.pinned
        ? `${member.name} removed from pinned.`
        : `${member.name} added to pinned.`,
    );
  }

  function saveFrontEntry(
    memberIds,
    startedAt,
    endedAt,
    entryId = null,
    meta = {},
  ) {
    try {
      const current = dataRef.current ?? data;
      const next =
        entryId !== null
          ? updateFrontSessionGroup(current, entryId, {
              memberId: memberIds[0],
              startedAt,
              endedAt,
              note: meta.note ?? '',
              tags: meta.tags ?? [],
              approximate: meta.approximate === true,
            })
          : createFrontEntry(current, memberIds, startedAt, endedAt, meta);
      validateState(next);
      pushAndSet(next);
      if (entryId === null) {
        showNotice(
          endedAt
            ? 'Past fronting session added.'
            : 'Fronting session started.',
        );
      }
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
    pushAndSet((current) => deleteFrontEntry(current, sessionId));
    showNotice('Front entry deleted.');
  }

  function toggleFrontMerge(entry) {
    setFrontMergeSelection((current) => {
      const next = new Set(current);
      if (next.has(entry.id)) next.delete(entry.id);
      else next.add(entry.id);
      return next;
    });
  }

  async function mergeSelectedFrontEntries() {
    const ids = memberFrontGroups
      .filter((group) => frontMergeSelection.has(group.id))
      .flatMap((group) => group.sessionIds ?? [group.id]);
    if (ids.length < 2) return;
    const confirmed = await askConfirm({
      title: 'Merge sessions?',
      message:
        'The selected sessions will be combined into one session spanning the earliest start to the latest end. Members, notes, and tags are combined. You can undo this right away with undo, until you close the app.',
      confirmLabel: 'Merge sessions',
    });
    if (!confirmed) return;
    try {
      pushAndSet((current) => mergeFrontEntries(current, ids));
      setFrontMergeSelection(new Set());
      showNotice('Sessions merged.');
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : 'Could not merge sessions.',
        'error',
      );
    }
  }

  function splitFrontEntryById(sessionId, splitAt) {
    const next = splitFrontEntry(dataRef.current ?? data, sessionId, splitAt);
    validateState(next);
    pushAndSet(next);
    setModal(null);
    setEditingFrontId(null);
    showNotice('Front session split.');
  }

  function makeFrontPrimary(entry, memberId) {
    pushAndSet((current) => setPrimaryFronter(current, entry.id, memberId));
    const member = (dataRef.current?.members ?? []).find(
      (item) => item.id === memberId,
    );
    showNotice(`${member?.name ?? 'Member'} is now the primary fronter.`);
  }

  async function endFronting() {
    const confirmed = await askConfirm({
      title: 'End fronting?',
      message:
        'End fronting for everyone who is fronting? Open sessions will be closed now.',
      confirmLabel: 'End fronting',
    });
    if (!confirmed) return;
    pushAndSet((current) => reconcileFronting(current, []));
    showNotice('Fronting ended.');
  }

  function applyFrontingChange(updater, message) {
    pushAndSet(updater);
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
    applyFrontingChange(
      (current) => setFront(current, memberId),
      `${member.name} is now fronting.`,
    );
  }

  function saveJournal(authorIds, notes, tags, title = '', timestamp) {
    const wasEditing = editingJournalId;
    const base = dataRef.current ?? data;
    try {
      let next;
      if (wasEditing) {
        next = {
          ...base,
          journals: base.journals.map((journal) =>
            journal.id === wasEditing
              ? updateJournalEntry(journal, {
                  linkedMemberIds: authorIds,
                  title,
                  notes,
                  tags,
                  ...(timestamp ? { timestamp } : {}),
                })
              : journal,
          ),
        };
      } else {
        const journal = createJournal(notes, tags, authorIds, {
          title,
          timestamp,
        });
        next = { ...base, journals: [journal, ...base.journals] };
      }
      validateState(next);
      pushAndSet(next);
      setModal(null);
      setEditingJournalId(null);
      if (!wasEditing) showNotice('Journal entry saved on this device.');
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
      pushAndSet(next);
      setModal(null);
      if (options.startFronting) {
        showNotice(`${member.name} was added and is fronting.`);
      }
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

  function filterJournalsByTag(tag) {
    setJournalTagFilter(tag);
    setJournalPage(1);
    pushNav({
      screen: 'journal',
      memberId: null,
      journalId: null,
      frontFilter: 'all',
    });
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
    pushAndSet((current) => ({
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
    pushAndSet((current) => applyArchiveMember(current, member.id));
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
    pushAndSet((current) => softDeleteMember(current, member.id));
    pushNav({
      screen: 'members',
      memberId: null,
      journalId: null,
      frontFilter: 'all',
    });
    showNotice(`${member.name} was moved to recently deleted.`);
  }

  function restoreMember(memberId) {
    pushAndSet((current) => applyRestoreArchivedMember(current, memberId));
    showNotice('Member restored.');
  }

  function restoreDeleted(memberId) {
    pushAndSet((current) => restoreDeletedMember(current, memberId));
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
    pushAndSet((current) => permanentlyDeleteMember(current, memberId));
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
    pushAndSet((current) => permanentlyDeleteMember(current, member.id));
    showNotice('Member permanently deleted.');
  }

  function saveProfile(memberId, updates) {
    const nextState = updateMemberProfile(
      dataRef.current ?? data,
      memberId,
      updates,
    );
    validateState(nextState);
    pushAndSet(nextState);
    setModal(null);
  }

  function saveNewProfileTemplate(template) {
    try {
      const base = dataRef.current ?? data;
      const created = createProfileTemplate(template.name, {
        layout: template.layout,
        color: template.color,
        symbolColor: template.symbolColor,
        appearance: template.appearance,
      });
      const nextState = saveProfileTemplate(base, created);
      validateState(nextState);
      pushAndSet(nextState);
      showNotice(`Template "${created.name}" saved.`);
      return created;
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : 'Could not save template.',
        'error',
      );
      return null;
    }
  }

  function removeProfileTemplate(templateId) {
    try {
      const base = dataRef.current ?? data;
      const nextState = deleteProfileTemplate(base, templateId);
      validateState(nextState);
      pushAndSet(nextState);
      showNotice('Template deleted.');
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : 'Could not delete template.',
        'error',
      );
    }
  }

  const profileTemplates = useMemo(
    () => listProfileTemplates(data),
    [data?.profileTemplates],
  );

  function changeSystemMap(updater) {
    const base = dataRef.current ?? data;
    try {
      const nextState = updater(base);
      validateState(nextState);
      burstAndSet('systemMap', nextState);
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : 'Could not update the map.',
        'error',
      );
    }
  }

  const mapHandlers = {
    onAddLink: (from, to, label) =>
      changeSystemMap((state) => addMemberLink(state, from, to, label)),
    onUpdateLink: (linkId, label) =>
      changeSystemMap((state) => updateMemberLink(state, linkId, label)),
    onRemoveLink: (linkId) =>
      changeSystemMap((state) => removeMemberLink(state, linkId)),
    onMoveNode: (memberId, x, y) =>
      changeSystemMap((state) => setMapNodePosition(state, memberId, x, y)),
  };

  function openRecolor(member) {
    setRecolorDraft(member.color);
    setRecolorMemberId(member.id);
  }

  function applyMemberColor(member, color) {
    try {
      const nextState = updateMemberProfile(
        dataRef.current ?? data,
        member.id,
        {
          color,
        },
      );
      validateState(nextState);
      pushAndSet(nextState);
      setRecolorMemberId(null);
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : 'Could not update color.',
        'error',
      );
    }
  }

  function updateSystemProfile(updates) {
    burstAndSet('systemProfile', (current) => ({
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
        buildBackupPayload(data, {
          appVersion: APP_VERSION,
          platform: 'desktop',
        }),
        null,
        2,
      );
      if (!json || json.length < 10) {
        throw new Error('The backup came out empty, so nothing was saved.');
      }
      // NOTE: do not use window.showSaveFilePicker here — in Electron its
      // createWritable().write(blob) silently produces empty files. The
      // anchor download + main-process will-download dialog is reliable.
      const file = new Blob([json], { type: 'application/json' });
      const fileName = `stellarlink-backup-${new Date().toISOString().slice(0, 10)}.json`;
      downloadBlob(file, fileName);
      recordBackup();
      showNotice('A backup was saved to your device.');
    } catch (error) {
      showNotice(
        `Could not export backup: ${error instanceof Error ? error.message : 'unknown error'}`,
        'error',
      );
    }
  }

  async function exportDiagnostics() {
    try {
      const json = JSON.stringify(
        buildDiagnostics(data, {
          appVersion: APP_VERSION,
          platform: 'desktop',
        }),
        null,
        2,
      );
      downloadBlob(
        new Blob([json], { type: 'application/json' }),
        `stellarlink-diagnostics-${new Date().toISOString().slice(0, 10)}.json`,
      );
      showNotice('Diagnostics file saved. It contains no names or notes.');
    } catch (error) {
      showNotice(
        `Could not export diagnostics: ${error instanceof Error ? error.message : 'unknown error'}`,
        'error',
      );
    }
  }

  async function exportMember(member, format) {
    try {
      const slug =
        (member.name || 'member')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'member';
      if (format === 'image') {
        const blob = await drawMemberCardImage(member);
        downloadBlob(blob, `${slug}-member-card.png`);
        showNotice('Member card image saved.');
      } else {
        downloadBlob(
          new Blob([memberCardText(member)], {
            type: 'text/plain;charset=utf-8',
          }),
          `${slug}-member-card.txt`,
        );
        showNotice('Member card text saved.');
      }
    } catch (error) {
      showNotice(
        error instanceof Error
          ? `Could not export member card: ${error.message}`
          : 'Could not export member card.',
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
      const rawImported = JSON.parse(await file.text());
      const simplyPlural = isSimplyPluralExport(rawImported)
        ? convertSimplyPluralExport(rawImported)
        : null;
      const checksumOk = simplyPlural
        ? null
        : verifyBackupChecksum(rawImported);
      if (checksumOk === false) {
        throw new Error(
          'This backup\u2019s integrity check failed \u2014 the file may have been altered or corrupted. Import cancelled.',
        );
      }
      const imported = simplyPlural ?? validateState(migrateState(rawImported));
      const backupMeta = rawImported?.backupMeta;
      const metaLine =
        !simplyPlural && backupMeta && typeof backupMeta === 'object'
          ? ` Exported ${backupMeta.exportedAt ?? rawImported.exportedAt ?? 'at an unknown time'} from Stellarlink ${backupMeta.appVersion || 'an older version'} (${backupMeta.platform || 'unknown platform'})${checksumOk ? '. Integrity check passed' : ''}.`
          : '';
      const confirmed = await askConfirm({
        title: simplyPlural ? 'Import from Simply Plural?' : 'Import a backup?',
        message: simplyPlural
          ? `This Simply Plural export contains ${imported.members.length} ${memberTermPlural} and ${imported.frontingSessions?.length ?? 0} fronting sessions. Importing replaces all current data on this device. Undo is available right away, until you close the app.`
          : `This backup contains ${imported.members.length} ${memberTermPlural}, ${imported.journals.length} journal entries and ${imported.frontingSessions?.length ?? 0} fronting sessions.${metaLine} Importing replaces all current data on this device. Undo is available right away, until you close the app.`,
        confirmLabel: simplyPlural ? 'Import and replace' : 'Import a backup',
        danger: true,
      });
      if (!confirmed) return;
      pushAndSet(imported);
      showNotice(
        simplyPlural
          ? 'Simply Plural data imported on this device.'
          : 'Backup imported on this device.',
      );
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
    pushAndSet(createClearedState(data));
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
      if (modal || onboardStep !== null || tutorialStep !== null) return;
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
      if (event.altKey && event.key === 'ArrowLeft') {
        event.preventDefault();
        goBack();
        return;
      }
      if (event.altKey && event.key === 'ArrowRight') {
        event.preventDefault();
        goForward();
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
      } else if (key >= '1' && key <= '6') {
        const targetScreen = [
          'home',
          'members',
          'fronting',
          'journal',
          'map',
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

  useEffect(() => {
    const blocked = Boolean(
      modal || confirmRequest || onboardStep !== null || tutorialStep !== null,
    );
    const els = document.querySelectorAll('.sidebar, .main-area, .mobile-nav');
    els.forEach((el) => {
      el.inert = blocked;
    });
    return () =>
      els.forEach((el) => {
        el.inert = false;
      });
  }, [modal, confirmRequest, onboardStep, tutorialStep]);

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
      pushAndSet(bulkArchiveMembers(data, ids));
      showNotice(`${ids.length} members archived.`);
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
      pushAndSet(bulkDeleteMembers(data, ids));
      showNotice(
        `${ids.length} ${memberTermPlural} moved to recently deleted.`,
      );
    } else if (action === 'pinned') {
      let next = data;
      for (const id of ids) {
        const member = next.members.find((m) => m.id === id);
        if (member && member.pinned !== true) next = togglePinned(next, id);
      }
      pushAndSet(next);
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
      pushAndSet(bulkDeleteJournals(data, ids));
      showNotice(`${ids.length} journal entries deleted.`);
      setJournalPage(1);
    } else if (action === 'tag') {
      const tag = bulkTagName.trim();
      if (!tag) {
        showNotice('Enter a tag to add.', 'error');
        return;
      }
      pushAndSet(bulkAddTag(data, { journalIds: ids }, tag));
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
    let next = data;
    for (const mergeId of restIds) next = mergeMembers(next, keepId, mergeId);
    pushAndSet(next);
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
    pushAndSet(renameTag(data, from, to));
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
    pushAndSet(deleteTag(data, from));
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
        <p role="alert">{loadError || 'Local data is not available.'}</p>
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

  if (locked && appLock) {
    return (
      <AppLockScreen
        onUnlock={unlockWithPin}
        systemName={data.systemProfile.name.trim() || 'Stellarlink'}
      />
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
  const greeting = getGreeting(data.settings, data.systemProfile.name, now);
  const activeScreenId =
    screen === 'member'
      ? 'members'
      : screen === 'journal-detail'
        ? 'journal'
        : screen;

  function startFrontSession(memberIds, startedAt, mode, meta = {}) {
    const base = dataRef.current ?? data;
    try {
      let next;
      if (mode === 'live' && startedAt === undefined) {
        const alreadyFronting = new Set(base.frontingMemberIds ?? []);
        const fresh = memberIds.filter((id) => !alreadyFronting.has(id));
        next = fresh.length
          ? createFrontEntry(base, fresh, undefined, '', meta)
          : base;
      } else {
        next = createFrontEntry(base, memberIds, startedAt, '', meta);
      }
      validateState(next);
      pushAndSet(next);
      if (
        mode !== 'live' ||
        memberIds.some((id) => !(base.frontingMemberIds ?? []).includes(id))
      ) {
        showNotice(
          mode === 'live'
            ? memberIds.length === 1
              ? `${memberById.get(memberIds[0])?.name ?? 'Member'} is now fronting.`
              : 'Fronting session started.'
            : 'Past fronting session added.',
        );
      }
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
      } ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}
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
          <div className="sidebar-head">
            <button
              className="brand-lockup"
              onClick={() => navigate('home')}
              aria-label="Stellarlink home"
            >
              <span className="brand-star" aria-hidden="true">
                ✦
              </span>
              <span className="brand-name">Stellarlink</span>
            </button>
            <button
              type="button"
              className="icon-button sidebar-toggle"
              onClick={() => setSidebarCollapsed((value) => !value)}
              aria-label={
                sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
              }
              aria-pressed={sidebarCollapsed}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <Icon name="sidebar" size={18} />
            </button>
          </div>
          <p className="sidebar-caption">Your private system space</p>
          <nav className="side-nav" aria-label="Main navigation">
            {navigation.map(([id, icon, label]) => (
              <button
                className={activeScreenId === id ? 'active' : ''}
                key={id}
                aria-current={activeScreenId === id ? 'page' : undefined}
                aria-label={label}
                title={sidebarCollapsed ? label : undefined}
                onClick={() => navigate(id)}
              >
                <Icon name={icon} size={20} />
                <span className="nav-label">{label}</span>
              </button>
            ))}
          </nav>
          <div className="sidebar-foot">
            <span className="privacy-dot" aria-hidden="true" />
            <span className="sidebar-foot-label">
              Stored only on this device
            </span>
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

          {notice?.kind === 'error' && (
            <div className="notice notice-error" role="alert">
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
              <span>Change saved</span>
              <button type="button" onClick={undoLast}>
                Undo
              </button>
              <button
                type="button"
                aria-label="Dismiss undo"
                title="Dismiss"
                onClick={() => setUndoDismissed(true)}
              >
                <Icon name="close" size={14} />
              </button>
            </div>
          )}

          {screen === 'home' && (
            <>
              <Header
                title={
                  <>
                    <span className="muted">{greeting.line1}</span>
                    <br />
                    {greeting.line2}
                  </>
                }
              />
              <HomeDashboard
                layout={homeLayout}
                onLayoutChange={setHomeLayout}
                showToolbar={data.members.length > 0}
              >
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
                          onClick={() => setOnboardStep(0)}
                        >
                          Set up your system
                        </button>
                      </div>
                    </div>
                  </section>
                ) : (
                  <>
                    <HomeSlot id="overview">
                      <section className="overview-card">
                        {data.systemProfile.avatarUrl ? (
                          <img
                            className="system-avatar"
                            src={data.systemProfile.avatarUrl}
                            alt=""
                            style={{
                              borderColor:
                                data.systemProfile.color ||
                                data.settings.accent,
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
                      </section>
                    </HomeSlot>
                    <HomeSlot id="currentFront">
                      <section
                        className="overview-card current-front-card"
                        aria-labelledby="current-front-heading"
                      >
                        <div className="current-front">
                          <strong id="current-front-heading">
                            Current front
                          </strong>
                          {frontingMembers.length > 0 ? (
                            <div className="fronting-list">
                              {frontOverview.ongoing.map((entry) => (
                                <div
                                  className="fronting-row"
                                  key={entry.memberId}
                                >
                                  <Avatar member={entry.member} />
                                  <span>
                                    <strong>{entry.member.name}</strong>
                                    <small>
                                      {entry.startedAt
                                        ? `since ${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)} · ${formatDuration(entry.durationMs)}`
                                        : 'fronting'}
                                    </small>
                                  </span>
                                  <button
                                    type="button"
                                    className="icon-button"
                                    aria-label={`Stop ${entry.member.name} fronting`}
                                    title={`Stop ${entry.member.name} fronting`}
                                    onClick={() =>
                                      changeFrontingMember(entry.memberId)
                                    }
                                  >
                                    <Icon name="stop" size={14} />
                                  </button>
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
                    </HomeSlot>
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
                          pushAndSet((current) => dismissCheckIn(current));
                          showNotice('Check-in reminder reset for next time.');
                        }}
                      >
                        Dismiss
                      </button>
                    </div>
                  </section>
                )}
                {pinnedMembers.length > 0 && (
                  <HomeSlot id="pinned">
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
                            <Icon name="pin" size={14} /> {member.name}
                          </button>
                        ))}
                      </div>
                    </section>
                  </HomeSlot>
                )}
                {data.members.length > 0 && (
                  <HomeSlot id="shortcuts">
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
                  </HomeSlot>
                )}
                {data.members.length > 0 && (
                  <HomeSlot id="recentJournals">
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
                            <article
                              className="log-card"
                              key={entry.journal.id}
                            >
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
                                  <span className="log-preview">
                                    {entry.journal.notes || '(no notes)'}
                                  </span>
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
                          variant="journal"
                          title="No journal entries yet"
                          text="Journal entries you write will appear here."
                          action="Write a journal entry"
                          onClick={() => setModal('journal')}
                        />
                      )}
                    </section>
                  </HomeSlot>
                )}
              </HomeDashboard>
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
                        <Icon name="pin" size={14} /> {member.name}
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
                      style={{
                        '--member-color': member.color,
                        '--row-text': getReadableAccent(member.color, isLight),
                      }}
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
                          {(member.status || member.mood || member.energy) && (
                            <small className="member-status-line">
                              {[member.mood, member.energy, member.status]
                                .filter(Boolean)
                                .join(' · ')}
                            </small>
                          )}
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
                      {!memberSelectMode && (
                        <button
                          type="button"
                          className="recolor-button"
                          style={{ '--member-color': member.color }}
                          aria-label={`Change color for ${member.name}`}
                          aria-haspopup="dialog"
                          aria-expanded={recolorMemberId === member.id}
                          title="Change color"
                          onClick={() => openRecolor(member)}
                        >
                          <span className="recolor-dot" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        className="pinned-icon"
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
                          name="pin"
                          size={18}
                          className={member.pinned ? 'pin-filled' : ''}
                        />
                      </button>
                      {recolorMemberId === member.id && (
                        <>
                          <button
                            type="button"
                            className="recolor-backdrop"
                            aria-label="Close color picker"
                            onClick={() => setRecolorMemberId(null)}
                          />
                          <div
                            className="recolor-popover"
                            role="dialog"
                            aria-label={`Change color for ${member.name}`}
                          >
                            <div className="recolor-swatches">
                              {profileColors.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  className={
                                    member.color.toLowerCase() === preset
                                      ? 'accent-swatch selected'
                                      : 'accent-swatch'
                                  }
                                  style={{ backgroundColor: preset }}
                                  aria-label={`Use color ${preset}`}
                                  aria-pressed={
                                    member.color.toLowerCase() === preset
                                  }
                                  onClick={() =>
                                    applyMemberColor(member, preset)
                                  }
                                />
                              ))}
                            </div>
                            <div className="recolor-custom">
                              <input
                                type="color"
                                aria-label={`Custom color for ${member.name}`}
                                value={recolorDraft}
                                onChange={(event) =>
                                  setRecolorDraft(event.target.value)
                                }
                              />
                              <HexColorInput
                                label={`Color for ${member.name}`}
                                value={recolorDraft}
                                onChange={setRecolorDraft}
                              />
                            </div>
                            <button
                              type="button"
                              className="primary-button recolor-apply"
                              onClick={() =>
                                applyMemberColor(member, recolorDraft)
                              }
                            >
                              Apply color
                            </button>
                          </div>
                        </>
                      )}
                      <span className="chevron" aria-hidden="true">
                        <Icon name="chevronRight" size={18} />
                      </span>
                    </article>
                  );
                })}
                {visibleMembers.length === 0 && (
                  <EmptyState
                    variant={
                      memberQuery ||
                      frontingOnly ||
                      pinnedOnly ||
                      memberRole !== 'all'
                        ? 'search'
                        : 'members'
                    }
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
                onEditAppearance={() => setModal('appearance')}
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
                onExportMember={exportMember}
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
                onTagClick={(tag) => {
                  setJournalTagFilter(tag);
                  setJournalPage(1);
                }}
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
                  variant={
                    journalQuery || journalTagFilter ? 'search' : 'journal'
                  }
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
                      {selectedJournal.title ||
                        (selectedJournal.linkedMemberIds ?? [])
                          .map(
                            (id) =>
                              memberById.get(id)?.name ??
                              `(unknown ${memberTerm})`,
                          )
                          .join(', ')}
                    </h2>
                    {(selectedJournal.linkedMemberIds ?? []).length > 0 && (
                      <div className="linked-members">
                        <span>
                          {(selectedJournal.linkedMemberIds ?? []).length > 1
                            ? 'Authors:'
                            : 'Author:'}
                        </span>
                        {(selectedJournal.linkedMemberIds ?? []).map((id) => {
                          const author = memberById.get(id);
                          if (!author) return null;
                          return (
                            <button
                              key={id}
                              type="button"
                              className="pill-button"
                              onClick={() => openMember(id)}
                            >
                              {author.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {selectedJournal.tags.length > 0 && (
                      <div className="log-tags-row">
                        {selectedJournal.tags.map((tag) => (
                          <button
                            type="button"
                            key={tag}
                            className="log-tag-button"
                            onClick={() => filterJournalsByTag(tag)}
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {selectedJournal.notes ? (
                    <JournalMarkdown text={selectedJournal.notes} />
                  ) : (
                    <p className="journal-notes">(no notes)</p>
                  )}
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
                </div>
                <div className="danger-zone-row">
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
              <FrontWeekStats data={data} now={now} />
              <div className="journal-controls">
                <label>
                  <span>Show</span>
                  <select
                    value={
                      data.members.some((m) => m.id === frontMemberFilter)
                        ? frontMemberFilter
                        : 'all'
                    }
                    onChange={(event) => {
                      setFrontFilter(event.target.value);
                      setFrontMergeSelection(new Set());
                    }}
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
                    onClick={() => {
                      setFrontFilter('all');
                      setFrontMergeSelection(new Set());
                    }}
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
                {frontMergeSelection.size > 0 && (
                  <span className="merge-actions">
                    <span className="journal-count">
                      {frontMergeSelection.size} selected
                    </span>
                    <button
                      type="button"
                      className="pill-button"
                      disabled={frontMergeSelection.size < 2}
                      onClick={mergeSelectedFrontEntries}
                    >
                      Merge sessions
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setFrontMergeSelection(new Set())}
                    >
                      Clear
                    </button>
                  </span>
                )}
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
                mergeSelection={frontMergeSelection}
                onToggleMerge={toggleFrontMerge}
                onMakePrimary={makeFrontPrimary}
              />
            </>
          )}

          {screen === 'map' && <SystemMapBoard data={data} {...mapHandlers} />}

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
              appLockEnabled={Boolean(appLock)}
              onSetAppPin={setAppPin}
              onVerifyAppPin={verifyAppPin}
              onClearAppPin={clearAppPin}
              onLockNow={() => appLock && setLocked(true)}
              importInputRef={importInputRef}
              onUpdateSettings={(updater) => {
                burstAndSet('settings', (current) => ({
                  ...current,
                  settings: {
                    ...current.settings,
                    ...updater(current.settings),
                  },
                }));
              }}
              onUpdateSystemProfile={updateSystemProfile}
              onRestoreMember={restoreMember}
              onPermanentlyDeleteArchived={permanentlyDeleteArchivedMember}
              onRestoreDeleted={restoreDeleted}
              onPermanentlyDeleteDeleted={permanentlyDeleteDeletedMember}
              onUndo={undoLast}
              onExport={exportData}
              onExportDiagnostics={exportDiagnostics}
              onImport={importData}
              onClear={clearData}
              onReplayTour={() => {
                navigate('home');
                setTutorialStep(0);
              }}
              profileTemplates={profileTemplates}
              onSaveProfileTemplate={(template) => {
                saveNewProfileTemplate(template);
              }}
              onDeleteProfileTemplate={removeProfileTemplate}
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
            onClose={() => {
              setModal(null);
              setEditingFrontId(null);
            }}
            onSave={saveFrontEntry}
            onStartLive={startFrontSession}
            onSplit={splitFrontEntryById}
          />
        )}
        {modal === 'journal' && (
          <JournalModal
            members={data.members}
            selectedMemberId={selectedMemberId}
            frontingMemberIds={data.frontingMemberIds}
            allTags={allTags}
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
        {modal === 'appearance' && selectedMember && (
          <ProfileAppearanceModal
            member={selectedMember}
            templates={profileTemplates}
            onClose={() => setModal(null)}
            onSave={(updates) => saveProfile(selectedMember.id, updates)}
            onSaveTemplate={(template) => {
              const created = saveNewProfileTemplate(template);
              if (created) {
                const nextState = updateMemberProfile(
                  dataRef.current ?? data,
                  selectedMember.id,
                  { templateId: created.id },
                );
                validateState(nextState);
                pushAndSet(nextState);
              }
            }}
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
            setStep={setOnboardStep}
            onNameSystem={onboardingNameSystem}
            onAddMember={onboardingAddMember}
            onSetFront={onboardingSetFront}
            onClearFront={onboardingClearFront}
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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
