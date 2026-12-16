import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import {
  archiveMember as applyArchiveMember,
  bulkAddTag,
  bulkArchiveMembers,
  bulkDeleteJournals,
  bulkDeleteMembers,
  createClearedState,
  createInitialState,
  convertSimplyPluralExport,
  hashPin,
  isSimplyPluralExport,
  makePinSalt,
  splitFrontEntry,
  getFrontStats,
  createFrontEntry,
  createJournal,
  createMember,
  createProfileField,
  deleteFrontEntry,
  deleteTag,
  dismissCheckIn,
  filterMembers,
  findDuplicateMembers,
  formatDuration,
  fontChoices,
  fromLocalInputValue,
  getCheckInStatus,
  getFrontOverview,
  getFrontTimeline,
  groupFrontEntries,
  getMemberStats,
  getPrimaryFronterId,
  getRelatedMembers,
  isValidAvatarValue,
  LEGACY_STORAGE_KEYS,
  listMemberRoles,
  listTags,
  localDayKey,
  MAX_AVATAR_DATA_LENGTH,
  MAX_BACKUP_BYTES,
  mergeFrontEntries,
  mergeMembers,
  migrateState,
  profileColors,
  parseJournalMarkdown,
  permanentlyDeleteMember,
  popUndo,
  profileLayouts,
  pushUndo,
  reconcileFronting,
  removeFront,
  renameTag,
  restoreArchivedMember as applyRestoreArchivedMember,
  restoreDeletedMember,
  searchJournals,
  setPrimaryFronter,
  softDeleteMember,
  sortJournals,
  STORAGE_KEY,
  toLocalInputValue,
  togglePinned,
  switchFront,
  toggleFront,
  updateFrontSessionGroup,
  updateJournalEntry,
  updateMemberProfile,
  validateState,
} from '../src/domain.js';
import { buildStyles } from './styles.js';
import { COLORS as DESIGN_COLORS } from '../src/designTokens.js';

const STARTED_KEY = 'stellarlink.started';
const tabs = [
  ['home', '⌂', 'Home'],
  ['members', '✣', 'Members'],
  ['fronts', '◐', 'Fronts'],
  ['journal', '▥', 'Journal'],
  ['settings', '⚙', 'Settings'],
];
const DEFAULT_APPEARANCE = {
  backgroundColor: '#090812',
  surfaceColor: '#171524',
  textColor: '#eeeaff',
  mutedColor: '#918ba8',
  nameColor: '#eeeaff',
  roleColor: '#918ba8',
  avatarSize: 112,
  nameSize: 21,
  roleSize: 11,
  spacing: 16,
};
const tutorialSteps = [
  {
    title: 'Your home',
    text: 'Start here for a quick overview and shortcuts to log activity.',
  },
  {
    title: 'Profiles',
    text: 'Create members, personalize their profiles, and add your own fields. Tap below to add your first member.',
  },
  {
    title: 'Journal',
    text: 'Review and filter your entries. Your records stay on this device.',
  },
  {
    title: 'Your settings',
    text: 'Choose an appearance, manage backups, or replay this tour at any time.',
  },
];

const THEME_PRESETS = [
  { name: 'Midnight', darkMode: true, accent: '#895bfa' },
  { name: 'Forest', darkMode: true, accent: '#46b17c' },
  { name: 'Ocean', darkMode: true, accent: '#3f8fd2' },
  { name: 'Sunset', darkMode: true, accent: '#e07a5f' },
  { name: 'Paper', darkMode: false, accent: '#5b439e' },
  { name: 'Meadow', darkMode: false, accent: '#2e7d4f' },
  { name: 'Blush', darkMode: false, accent: '#b23a5e' },
];

async function readStoredState() {
  const [saved, ...values] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEY),
    ...LEGACY_STORAGE_KEYS.map((key) => AsyncStorage.getItem(key)),
    AsyncStorage.getItem(STARTED_KEY),
  ]);
  const didStart = values.pop();
  const legacy = values.find(Boolean);
  const raw = saved || legacy;
  if (raw && raw.length > MAX_BACKUP_BYTES) {
    throw new Error('Saved data is too large to load.');
  }
  return {
    data: raw
      ? validateState(migrateState(JSON.parse(raw)))
      : createInitialState(),
    started: didStart === 'yes',
  };
}

const palette = {
  background: DESIGN_COLORS.background,
  surface: DESIGN_COLORS.surface,
  surfaceRaised: DESIGN_COLORS.surfaceRaised,
  border: DESIGN_COLORS.border,
  text: DESIGN_COLORS.text,
  muted: DESIGN_COLORS.muted,
  accent: DESIGN_COLORS.accent,
  purpleText: DESIGN_COLORS.purpleText,
  dangerText: DESIGN_COLORS.dangerText,
  success: DESIGN_COLORS.success,
  danger: DESIGN_COLORS.danger,
};

function Avatar({ member, large = false, customSize }) {
  const avatarUrl = member?.avatarUrl;
  const showImage = Boolean(avatarUrl) && isValidAvatarValue(avatarUrl);
  return (
    <View
      style={[
        styles.avatar,
        large && styles.avatarLarge,
        customSize && {
          width: customSize,
          height: customSize,
          borderRadius: customSize / 2,
        },
        member && { borderColor: member.color },
      ]}
    >
      {showImage ? (
        <Image
          source={{ uri: avatarUrl }}
          style={
            customSize
              ? {
                  width: customSize,
                  height: customSize,
                  borderRadius: customSize / 2,
                }
              : large
                ? styles.avatarImageLarge
                : styles.avatarImage
          }
          accessibilityLabel=""
        />
      ) : (
        <Text
          style={[
            styles.avatarText,
            large && styles.avatarTextLarge,
            customSize && { fontSize: customSize * 0.5 },
            member && { color: member.symbolColor },
          ]}
        >
          {member?.symbol ?? '✦'}
        </Text>
      )}
    </View>
  );
}

function ActionButton({
  children,
  onPress,
  style,
  textStyle,
  textColor,
  accessibilityLabel,
  disabled,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={disabled ? { disabled: true } : undefined}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, style]}
    >
      <Text
        style={[
          styles.buttonText,
          textColor && { color: textColor },
          textStyle,
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
}

function Header({ title, action, theme = palette }) {
  return (
    <View style={styles.header}>
      <Text style={[styles.headerTitle, { color: theme.text }]}>{title}</Text>
      {action}
    </View>
  );
}

function SectionTitle({ children, action, theme = palette }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>
        {children}
      </Text>
      {action}
    </View>
  );
}

function AppLockScreen({ onUnlock, systemName, theme }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  function submit() {
    if (onUnlock(pin)) {
      setPin('');
      setError('');
    } else {
      setError('Incorrect PIN. Try again.');
      setPin('');
    }
  }
  return (
    <View style={[styles.welcome, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={
          theme.background === '#090812' ? 'light-content' : 'dark-content'
        }
      />
      <Text style={[styles.welcomeStar, { color: theme.accent }]}>✦</Text>
      <Text style={[styles.brandTitle, { color: theme.text }]}>
        {systemName}
      </Text>
      <Text style={[styles.muted, { color: theme.muted, textAlign: 'center' }]}>
        Stellarlink is locked. Enter your PIN to continue.
      </Text>
      <TextInput
        style={[
          styles.formInput,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            color: theme.text,
            minWidth: 220,
            textAlign: 'center',
          },
        ]}
        value={pin}
        onChangeText={setPin}
        keyboardType="number-pad"
        secureTextEntry
        autoFocus
        accessibilityLabel="App PIN"
        placeholder="PIN"
        placeholderTextColor={theme.muted}
        onSubmitEditing={submit}
      />
      {error ? (
        <Text style={[styles.errorText, { color: theme.dangerText }]}>
          {error}
        </Text>
      ) : null}
      <ActionButton
        style={[styles.welcomeButton, { opacity: pin ? 1 : 0.5 }]}
        textColor="#fff"
        disabled={!pin}
        onPress={submit}
        accessibilityLabel="Unlock"
      >
        Unlock
      </ActionButton>
      <Text style={[styles.muted, { color: theme.muted, textAlign: 'center' }]}>
        Data stays on this device and is not app-encrypted. Protect your device
        with its screen lock.
      </Text>
    </View>
  );
}

function MobileSystemMap({ member, related, theme, onOpen }) {
  const centerX = 165;
  const centerY = 80;
  const radiusX = 112;
  const radiusY = 52;
  return (
    <View
      style={{ height: 170, position: 'relative', marginBottom: 10 }}
      accessibilityLabel={`Relationship map for ${member.name}`}
    >
      {related.map((entry, index) => {
        const angle =
          related.length === 1
            ? -Math.PI / 2
            : -Math.PI / 2 + (index / related.length) * Math.PI * 2;
        const x = centerX + Math.cos(angle) * radiusX;
        const y = centerY + Math.sin(angle) * radiusY;
        const distance = Math.hypot(x - centerX, y - centerY);
        return (
          <View
            key={entry.memberId}
            style={{
              position: 'absolute',
              left: centerX,
              top: centerY,
              width: distance,
              height: 2,
              backgroundColor: entry.member.color,
              opacity: 0.55,
              transform: [
                { translateX: -distance / 2 },
                { rotate: `${angle}rad` },
              ],
            }}
          />
        );
      })}
      <View
        style={{ position: 'absolute', left: centerX - 22, top: centerY - 22 }}
      >
        <Avatar member={member} customSize={44} />
      </View>
      {related.map((entry, index) => {
        const angle =
          related.length === 1
            ? -Math.PI / 2
            : -Math.PI / 2 + (index / related.length) * Math.PI * 2;
        const x = centerX + Math.cos(angle) * radiusX;
        const y = centerY + Math.sin(angle) * radiusY;
        return (
          <Pressable
            key={entry.memberId}
            style={{ position: 'absolute', left: x - 20, top: y - 20 }}
            accessibilityRole="button"
            accessibilityLabel={`View ${entry.member.name} profile`}
            onPress={() => onOpen(entry.memberId)}
          >
            <Avatar member={entry.member} customSize={40} />
          </Pressable>
        );
      })}
      <Text
        style={{
          position: 'absolute',
          left: centerX - 60,
          top: centerY + 26,
          width: 120,
          textAlign: 'center',
          color: theme.muted,
          fontSize: 12,
        }}
        numberOfLines={1}
      >
        {member.name}
      </Text>
    </View>
  );
}

function MobileFrontWeekStats({ data, now, theme }) {
  const stats = getFrontStats(data, now);
  const maxDayMs = Math.max(...stats.week.map((day) => day.totalMs), 1);
  const totalMs = stats.week.reduce((sum, day) => sum + day.totalMs, 0);
  return (
    <View
      style={[
        styles.settingsCard,
        { backgroundColor: theme.surface, padding: 13, gap: 10 },
      ]}
    >
      <Text style={[styles.muted, { color: theme.muted }]}>
        Fronting this week ·{' '}
        {totalMs > 0 ? formatDuration(totalMs) : 'no fronting yet'}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: 8,
          height: 56,
        }}
      >
        {stats.week.map((day) => (
          <View
            key={day.dayMs}
            style={{ flex: 1, alignItems: 'center', gap: 4 }}
          >
            <View
              style={{
                width: 18,
                height: Math.max(4, Math.round((day.totalMs / maxDayMs) * 40)),
                borderRadius: 4,
                backgroundColor: theme.accent,
                opacity: day.totalMs > 0 ? 1 : 0.25,
              }}
            />
            <Text style={[styles.muted, { color: theme.muted, fontSize: 11 }]}>
              {new Date(day.dayMs).toLocaleDateString([], {
                weekday: 'narrow',
              })}
            </Text>
          </View>
        ))}
      </View>
      {stats.members.length > 0 ? (
        <Text style={{ color: theme.text, fontSize: 13 }}>
          {stats.members
            .slice(0, 3)
            .map(
              ({ member, totalMs: memberMs }) =>
                `${member.name} ${formatDuration(memberMs)}`,
            )
            .join(' · ')}
        </Text>
      ) : null}
    </View>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [started, setStarted] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(null);
  const [onboardingStep, setOnboardingStep] = useState(null);
  const [screen, setScreen] = useState('home');
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [modal, setModal] = useState(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [journalSearch, setJournalSearch] = useState('');
  const [journalTagFilter, setJournalTagFilter] = useState(null);
  const [frontModal, setFrontModal] = useState(null);
  const [frontMergeSelection, setFrontMergeSelection] = useState(
    () => new Set(),
  );
  const [recolorMemberId, setRecolorMemberId] = useState(null);
  const [journalMemberFilter, setJournalMemberFilter] = useState(null);
  const [frontsMemberFilter, setFrontsMemberFilter] = useState('all');
  const [journalDefaultMemberId, setJournalDefaultMemberId] = useState(null);
  const [notice, setNoticeState] = useState('');
  const [noticeKind, setNoticeKind] = useState('info');
  const [accentHex, setAccentHex] = useState('');
  const [systemColorHex, setSystemColorHex] = useState('');
  const [selectedJournalId, setSelectedJournalId] = useState(null);
  const [editingJournalId, setEditingJournalId] = useState(null);
  const [undoCount, setUndoCount] = useState(0);
  const undoPastRef = useRef([]);
  const burstUndoRef = useRef({});
  const navStackRef = useRef(['home']);
  const navSuppressedRef = useRef(false);
  const [memberSort, setMemberSort] = useState('name');
  const [memberRole, setMemberRole] = useState('all');
  const [frontingOnly, setFrontingOnly] = useState(false);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [memberSelectMode, setMemberSelectMode] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState(() => new Set());
  const [journalSort, setJournalSort] = useState('newest');
  const [journalVisibleCount, setJournalVisibleCount] = useState(10);
  const [journalSelectMode, setJournalSelectMode] = useState(false);
  const [selectedJournalIds, setSelectedJournalIds] = useState(() => new Set());
  const [tagName, setTagName] = useState('');
  const [tagNewName, setTagNewName] = useState('');
  const [bulkTagName, setBulkTagName] = useState('');
  const notesDraftRef = useRef('');
  const notesMemberRef = useRef(null);
  const notesTimerRef = useRef(null);
  const [appLock, setAppLock] = useState(null);
  const [locked, setLocked] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState('');
  const [lockPin, setLockPin] = useState('');
  const [lockPinConfirm, setLockPinConfirm] = useState('');
  const [lockCurrentPin, setLockCurrentPin] = useState('');
  const [lockError, setLockError] = useState('');
  const [lockNotice, setLockNotice] = useState('');

  function cloneState(snapshot) {
    return snapshot ? JSON.parse(JSON.stringify(snapshot)) : snapshot;
  }

  function pushUndoSnapshot(snapshot) {
    undoPastRef.current = pushUndo(
      undoPastRef.current,
      cloneState(snapshot ?? data),
    );
    setUndoCount(undoPastRef.current.length);
  }

  function pushBurstUndo(key) {
    const now = Date.now();
    if (now - (burstUndoRef.current[key] || 0) > 1500) {
      burstUndoRef.current[key] = now;
      pushUndoSnapshot();
    }
  }

  // Single entry point for state mutations: always snapshot for undo
  // BEFORE applying the change, so no call site can forget (or misorder)
  // the undo push. Burst variants collapse rapid repeats into one entry.
  function pushAndSet(next) {
    pushUndoSnapshot();
    setData(next);
  }

  function burstAndSet(key, next) {
    pushBurstUndo(key);
    setData(next);
  }

  function showNotice(text, kind = 'info') {
    setNoticeState(text);
    setNoticeKind(kind);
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

  function applyFrontingChange(nextState, message) {
    pushAndSet(nextState);
    showNotice(message);
  }

  function saveFrontEntry(
    memberIds,
    startedAt,
    endedAt,
    entryId = null,
    meta = {},
  ) {
    try {
      let next;
      if (entryId !== null) {
        next = updateFrontSessionGroup(data, entryId, {
          memberId: memberIds[0],
          startedAt,
          endedAt,
          note: meta.note ?? '',
          tags: meta.tags ?? [],
          approximate: meta.approximate === true,
        });
      } else if (!endedAt && startedAt === undefined) {
        const alreadyFronting = new Set(data.frontingMemberIds ?? []);
        const fresh = memberIds.filter((id) => !alreadyFronting.has(id));
        if (fresh.length === 0) {
          setFrontModal(null);
          showNotice('Those members are already fronting.');
          return;
        }
        next = createFrontEntry(data, fresh, undefined, '', meta);
      } else {
        next = createFrontEntry(data, memberIds, startedAt, endedAt, meta);
      }
      validateState(next);
      pushAndSet(next);
      setFrontModal(null);
      showNotice(
        entryId !== null
          ? 'Front entry updated.'
          : endedAt
            ? 'Past fronting session added.'
            : memberIds.length === 1
              ? `${memberById.get(memberIds[0])?.name ?? 'Member'} is now fronting.`
              : 'Fronting session started.',
      );
    } catch (saveError) {
      showNotice(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save front entry.',
        'error',
      );
    }
  }

  function splitFrontEntryById(sessionId, splitAt) {
    const next = splitFrontEntry(data, sessionId, splitAt);
    validateState(next);
    pushAndSet(next);
    setFrontModal(null);
    showNotice('Front session split.');
  }

  function toggleFrontMerge(group) {
    setFrontMergeSelection((current) => {
      const next = new Set(current);
      const selected = group.sessionIds.every((id) => next.has(id));
      group.sessionIds.forEach((id) =>
        selected ? next.delete(id) : next.add(id),
      );
      return next;
    });
  }

  function mergeSelectedFrontEntries() {
    if (frontMergeSelection.size < 2) return;
    Alert.alert(
      'Merge sessions?',
      `Merge ${frontMergeSelection.size} selected sessions into one?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Merge',
          onPress: () => {
            try {
              const next = mergeFrontEntries(data, [...frontMergeSelection]);
              validateState(next);
              pushAndSet(next);
              setFrontMergeSelection(new Set());
              showNotice('Front sessions merged.');
            } catch (mergeError) {
              showNotice(
                mergeError instanceof Error
                  ? mergeError.message
                  : 'Could not merge sessions.',
                'error',
              );
            }
          },
        },
      ],
    );
  }

  function makeFrontPrimary(group, memberId) {
    try {
      const next = setPrimaryFronter(data, group.sessionIds[0], memberId);
      validateState(next);
      pushAndSet(next);
      showNotice(
        `${memberById.get(memberId)?.name ?? 'Member'} is now primary.`,
      );
    } catch (primaryError) {
      showNotice(
        primaryError instanceof Error
          ? primaryError.message
          : 'Could not update primary.',
        'error',
      );
    }
  }

  function switchToFront(memberId) {
    const name = memberById.get(memberId)?.name ?? 'Member';
    applyFrontingChange(
      switchFront(data, memberId),
      `${name} is now fronting.`,
    );
  }

  async function setAppPin(pin) {
    const salt = makePinSalt();
    const lock = { salt, hash: hashPin(pin, salt) };
    setAppLock(lock);
    setLocked(false);
    await AsyncStorage.setItem('stellarlink.appLock', JSON.stringify(lock));
  }

  async function clearAppPin() {
    setAppLock(null);
    setLocked(false);
    await AsyncStorage.removeItem('stellarlink.appLock');
  }

  function verifyAppPin(pin) {
    return Boolean(appLock) && hashPin(pin, appLock.salt) === appLock.hash;
  }

  function unlockWithPin(pin) {
    if (!appLock) return true;
    if (verifyAppPin(pin)) {
      setLocked(false);
      return true;
    }
    return false;
  }

  async function recordBackup() {
    const stamp = new Date().toISOString();
    setLastBackupAt(stamp);
    try {
      await AsyncStorage.setItem('stellarlink.lastBackupAt', stamp);
    } catch {
      // Best-effort reminder only.
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [lockRaw, backupStamp] = await Promise.all([
          AsyncStorage.getItem('stellarlink.appLock'),
          AsyncStorage.getItem('stellarlink.lastBackupAt'),
        ]);
        if (!active) return;
        if (backupStamp) setLastBackupAt(backupStamp);
        if (lockRaw) {
          const parsed = JSON.parse(lockRaw);
          if (
            parsed &&
            typeof parsed.salt === 'string' &&
            typeof parsed.hash === 'string'
          ) {
            setAppLock(parsed);
            setLocked(true);
          }
        }
      } catch {
        // Lock settings are best-effort; data loading continues below.
      }
    })();
    readStoredState()
      .then(({ data: loadedData, started: didStart }) => {
        if (!active) return;
        setData(loadedData);
        setStarted(didStart);
        setReady(true);
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          error instanceof Error ? error.message : 'Unable to read local data.',
        );
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (notesTimerRef.current) clearTimeout(notesTimerRef.current);
      flushNotesDraft();
    };
  }, []);

  useEffect(() => {
    if (!ready || !data || loadError) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data))
      .then(() => AsyncStorage.multiRemove(LEGACY_STORAGE_KEYS))
      .catch((error) => {
        showNotice(`Could not save local data: ${error.message}`, 'error');
      });
  }, [data, ready, loadError]);

  const memberById = useMemo(
    () => new Map((data?.members ?? []).map((member) => [member.id, member])),
    [data?.members],
  );
  function journalAuthors(journal) {
    return (journal?.linkedMemberIds ?? [])
      .map((id) => memberById.get(id))
      .filter(Boolean);
  }
  const recentJournals = useMemo(
    () =>
      [...(data?.journals ?? [])]
        .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
        .map((journal) => ({
          journal,
          member: memberById.get(journal.linkedMemberIds?.[0]),
        }))
        .filter((entry) => entry.member)
        .slice(0, 4),
    [data?.journals, memberById],
  );
  const selectedMember = selectedMemberId
    ? memberById.get(selectedMemberId)
    : null;
  const selectedJournal = selectedJournalId
    ? (data?.journals ?? []).find((journal) => journal.id === selectedJournalId)
    : null;
  const frontOverview = useMemo(
    () => (data ? getFrontOverview(data) : { ongoing: [], entries: [] }),
    [data],
  );
  const memberFrontTimeline = useMemo(() => {
    if (!selectedMemberId || !data) return [];
    return getFrontTimeline(data, selectedMemberId);
  }, [selectedMemberId, data]);
  const frontGroups = useMemo(
    () => (data ? groupFrontEntries(frontOverview.entries) : []),
    [data, frontOverview],
  );
  const ongoingGroups = frontGroups.filter((group) => group.ongoing);
  const frontsFiltered =
    frontsMemberFilter === 'all'
      ? frontGroups.filter((group) => !group.ongoing)
      : frontGroups.filter(
          (group) =>
            !group.ongoing && group.memberIds.includes(frontsMemberFilter),
        );
  const frontsGrouped = useMemo(
    () => groupEntriesByDay(frontsFiltered),
    [frontsFiltered],
  );
  const memberTimelineGrouped = useMemo(
    () =>
      groupEntriesByDay(
        [...memberFrontTimeline].sort(
          (a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt),
        ),
      ),
    [memberFrontTimeline],
  );
  useMemo(() => {
    styles = buildStyles(
      palette,
      data?.settings?.accent || palette.accent,
      (data?.settings?.fontSize || 16) / 16,
      fontFamilyForChoice(data?.settings?.fontChoice),
    );
    return styles;
  }, [
    data?.settings?.accent,
    data?.settings?.fontSize,
    data?.settings?.fontChoice,
  ]);
  const selectedStats =
    selectedMember && data ? getMemberStats(data, selectedMember.id) : null;
  const selectedOpenSession = selectedMember
    ? (data?.frontingSessions ?? []).find(
        (s) => s.memberId === selectedMember.id && !s.endedAt,
      )
    : null;

  function navigate(nextScreen) {
    setScreen(nextScreen);
    setSelectedMemberId(null);
    setSelectedJournalId(null);
    setMemberSearch('');
    setJournalSearch('');
    setJournalMemberFilter(null);
    setFrontsMemberFilter('all');
    showNotice('');
  }

  function goBack() {
    const stack = navStackRef.current;
    if (stack.length <= 1) return false;
    stack.pop();
    const destination = stack[stack.length - 1] || 'home';
    navSuppressedRef.current = true;
    setScreen(destination);
    if (destination !== 'member') setSelectedMemberId(null);
    if (destination !== 'journal-detail') setSelectedJournalId(null);
    return true;
  }

  useEffect(() => {
    if (navSuppressedRef.current) {
      navSuppressedRef.current = false;
      return;
    }
    const stack = navStackRef.current;
    if (stack[stack.length - 1] !== screen) {
      stack.push(screen);
      if (stack.length > 30) stack.shift();
    }
  }, [screen]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (tutorialStep !== null) {
          setTutorialStep(null);
          return true;
        }
        if (modal) return false;
        return goBack();
      },
    );
    return () => subscription.remove();
  }, [tutorialStep, modal, screen, selectedMemberId, selectedJournalId]);

  function openJournalModal(memberId = null) {
    setJournalDefaultMemberId(memberId);
    setModal('journal');
  }

  function openJournal(journalId) {
    setSelectedJournalId(journalId);
    setScreen('journal-detail');
  }

  function filterJournalsByTag(tag) {
    setJournalTagFilter(tag);
    setJournalVisibleCount(10);
    navigate('journal');
  }

  function flushNotesDraft() {
    const memberId = notesMemberRef.current;
    const draft = notesDraftRef.current;
    if (!memberId) return;
    notesMemberRef.current = null;
    if (notesTimerRef.current) {
      clearTimeout(notesTimerRef.current);
      notesTimerRef.current = null;
    }
    burstAndSet('notes', (current) => ({
      ...current,
      members: current.members.map((member) =>
        member.id === memberId ? { ...member, notes: draft } : member,
      ),
    }));
  }

  function updateSystemProfile(updates) {
    burstAndSet('systemProfile', (current) => ({
      ...current,
      systemProfile: {
        ...current.systemProfile,
        ...updates,
        ...(updates.tag !== undefined
          ? { tag: String(updates.tag).slice(0, 12) }
          : {}),
      },
    }));
  }

  function updateSettings(updates) {
    burstAndSet('settings', (current) => ({
      ...current,
      settings: { ...current.settings, ...updates },
    }));
  }

  function saveJournal(authorIds, notes, tagsText, title = '', when) {
    const timestamp = when ? fromLocalInputValue(when) : undefined;
    const tags = String(tagsText ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
    const wasEditing = editingJournalId;
    try {
      const next = wasEditing
        ? {
            ...data,
            journals: data.journals.map((journal) =>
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
          }
        : {
            ...data,
            journals: [
              createJournal(notes, tags, authorIds, { title, timestamp }),
              ...data.journals,
            ],
          };
      validateState(next);
      pushAndSet(next);
    } catch (saveError) {
      showNotice(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save journal entry.',
        'error',
      );
      return;
    }
    setModal(null);
    setEditingJournalId(null);
    showNotice(
      wasEditing ? 'Journal updated.' : 'Journal saved on this device.',
    );
  }

  function saveMember(name, role) {
    const member = createMember(name, role);
    pushAndSet((current) => ({
      ...current,
      members: [...current.members, member],
    }));
    setModal(null);
    showNotice(`${member.name} was added.`);
  }

  function saveProfile(memberId, updates) {
    const nextState = updateMemberProfile(data, memberId, updates);
    validateState(nextState);
    pushAndSet(nextState);
    setModal(null);
    showNotice('Profile saved on this device.');
  }

  function applyMemberColor(member, color) {
    try {
      const nextState = updateMemberProfile(data, member.id, { color });
      validateState(nextState);
      pushAndSet(nextState);
      setRecolorMemberId(null);
      showNotice(`${member.name}'s color updated.`);
    } catch (colorError) {
      showNotice(
        colorError instanceof Error
          ? colorError.message
          : 'Could not update color.',
        'error',
      );
    }
  }

  function archiveSelectedMember(member) {
    Alert.alert(
      'Archive member',
      `Move ${member.name} to archived members? You can restore them from Settings, and Undo is available right after archiving.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          onPress: () => {
            pushAndSet((current) => applyArchiveMember(current, member.id));
            navigate('members');
            showNotice(`${member.name} was archived.`);
          },
        },
      ],
    );
  }

  function softDeleteSelectedMember(member) {
    Alert.alert(
      'Delete member',
      `Move ${member.name} to recently deleted? You can restore them from Settings, and Undo is available right after deleting.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            pushAndSet((current) => softDeleteMember(current, member.id));
            navigate('members');
            showNotice(`${member.name} was moved to recently deleted.`);
          },
        },
      ],
    );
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

  function runBulkMembers(action) {
    const ids = [...selectedMemberIds];
    if (ids.length === 0) return;
    const finish = (nextState, message) => {
      pushAndSet(nextState);
      showNotice(message);
      setSelectedMemberIds(new Set());
      setMemberSelectMode(false);
    };
    if (action === 'archive') {
      Alert.alert(
        'Archive members',
        `Archive ${ids.length} selected members? You can restore them from Settings, and Undo is available right after archiving.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Archive',
            onPress: () =>
              finish(
                bulkArchiveMembers(data, ids),
                `${ids.length} members archived.`,
              ),
          },
        ],
      );
    } else if (action === 'delete') {
      Alert.alert(
        'Delete members',
        `Move ${ids.length} selected members to recently deleted? You can restore them from Settings, and Undo is available right after deleting.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () =>
              finish(
                bulkDeleteMembers(data, ids),
                `${ids.length} members moved to recently deleted.`,
              ),
          },
        ],
      );
    } else if (action === 'pinned') {
      let next = data;
      for (const id of ids) {
        const member = next.members.find((m) => m.id === id);
        if (member && member.pinned !== true) next = togglePinned(next, id);
      }
      finish(next, `${ids.length} members pinned.`);
    }
  }

  function runBulkJournals(action) {
    const ids = [...selectedJournalIds];
    if (ids.length === 0) return;
    if (action === 'delete') {
      Alert.alert(
        'Delete journal entries',
        `Delete ${ids.length} selected journal entries? This permanently deletes them. Undo is available right after deleting.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => {
              pushAndSet(bulkDeleteJournals(data, ids));
              showNotice(`${ids.length} journal entries deleted.`);
              setSelectedJournalIds(new Set());
              setJournalSelectMode(false);
            },
          },
        ],
      );
    } else if (action === 'tag') {
      const tag = bulkTagName.trim();
      if (!tag) {
        Alert.alert('Add tag', 'Enter a tag to add.');
        return;
      }
      pushAndSet(bulkAddTag(data, { journalIds: ids }, tag));
      setBulkTagName('');
      showNotice(`Tag added to ${ids.length} entries.`);
      setSelectedJournalIds(new Set());
      setJournalSelectMode(false);
    }
  }

  function mergeDuplicateGroup(group) {
    const [keepId, ...restIds] = group.memberIds;
    const keep = data.members.find((m) => m.id === keepId);
    const others = restIds
      .map((id) => data.members.find((m) => m.id === id)?.name)
      .filter(Boolean)
      .join(', ');
    Alert.alert(
      'Merge duplicates',
      `Merge ${others} into ${keep?.name}? Their logs, journal entries, and fronting history move to ${keep.name}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Merge',
          onPress: () => {
            let next = data;
            for (const mergeId of restIds)
              next = mergeMembers(next, keepId, mergeId);
            pushAndSet(next);
            if (restIds.includes(selectedMemberId)) setSelectedMemberId(keepId);
            showNotice('Duplicate members merged.');
          },
        },
      ],
    );
  }

  function applyTagRename() {
    const from = tagName.trim();
    const to = tagNewName.trim();
    if (!from || !to) {
      Alert.alert(
        'Rename tag',
        'Choose a tag and enter its new name or an existing tag to merge into.',
      );
      return;
    }
    pushAndSet(renameTag(data, from, to));
    setTagName('');
    setTagNewName('');
    showNotice('Tag updated across logs and journal entries.');
  }

  function applyTagDelete() {
    const from = tagName.trim();
    if (!from) {
      Alert.alert('Delete tag', 'Choose a tag to delete.');
      return;
    }
    Alert.alert(
      'Delete tag',
      `Remove the "${from}" tag from all entries? Undo is available right after deleting.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            pushAndSet(deleteTag(data, from));
            setTagName('');
            showNotice('Tag deleted.');
          },
        },
      ],
    );
  }

  function addMemberFromOnboarding(name, role) {
    const member = createMember(name, role);
    pushAndSet((current) => ({
      ...current,
      members: [...current.members, member],
    }));
    return member;
  }

  function setFrontingFromOnboarding(ids) {
    if (!ids.length) return;
    pushAndSet((current) => createFrontEntry(current, ids, undefined, ''));
  }

  async function startApp(showTutorial = false) {
    try {
      await AsyncStorage.setItem(STARTED_KEY, 'yes');
      setStarted(true);
      if (showTutorial) {
        setTutorialStep(0);
      } else if ((data?.members ?? []).length === 0) {
        setOnboardingStep(0);
      }
    } catch (error) {
      showNotice(`Could not save this setting: ${error.message}`);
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

  async function retryLoad() {
    setReady(false);
    setLoadError('');
    try {
      const result = await readStoredState();
      setData(result.data);
      setStarted(result.started);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Unable to read local data.',
      );
    } finally {
      setReady(true);
    }
  }

  function clearUnreadableData() {
    Alert.alert(
      'Clear unreadable local data?',
      'This cannot be undone. Export or copy your data first if you can still access it.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear data',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove([
                STORAGE_KEY,
                ...LEGACY_STORAGE_KEYS,
                STARTED_KEY,
              ]);
              setData(createInitialState());
              setLoadError('');
              setStarted(false);
            } catch (error) {
              setLoadError(`Could not clear local data: ${error.message}`);
            }
          },
        },
      ],
    );
  }

  async function exportData() {
    try {
      const uri = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory}stellarlink-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const json = JSON.stringify(
        { ...data, exportedAt: new Date().toISOString() },
        null,
        2,
      );
      if (!json || json.length < 10) {
        throw new Error('The backup came out empty, so nothing was saved.');
      }
      await FileSystem.writeAsStringAsync(uri, json);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: 'Export Stellarlink backup',
          UTI: 'public.json',
        });
        await recordBackup();
        showNotice('Backup shared. Keep it private — it is plaintext.');
      } else {
        Alert.alert(
          'Sharing is not available',
          'A backup file was saved to the app’s private storage. Sharing is not available on this device, so you may not be able to reach the file. Use the desktop app to export a backup.',
        );
      }
    } catch (error) {
      showNotice(`Could not export backup: ${error.message}`, 'error');
    }
  }

  async function exportMember(member) {
    try {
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
        if (field.label && field.value) {
          lines.push(`${field.label}: ${field.value}`);
        }
      }
      if (member.notes?.trim()) lines.push('', member.notes.trim());
      lines.push('', '— Stellarlink member card');
      const slug =
        (member.name || 'member')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'member';
      const uri = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory}${slug}-member-card.txt`;
      await FileSystem.writeAsStringAsync(uri, lines.join('\n'));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'text/plain',
          dialogTitle: 'Share member card',
        });
        showNotice('Member card shared.');
      } else {
        showNotice('Member card saved, but sharing is not available.', 'error');
      }
    } catch (error) {
      showNotice(
        `Could not export member card: ${error instanceof Error ? error.message : 'unknown error'}`,
        'error',
      );
    }
  }

  async function importData() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (asset.size && asset.size > MAX_BACKUP_BYTES) {
        throw new Error(
          `That file is too large. Backups must be smaller than ${Math.round(MAX_BACKUP_BYTES / (1024 * 1024))} MB.`,
        );
      }
      const contents = await FileSystem.readAsStringAsync(asset.uri);
      if (contents.length > MAX_BACKUP_BYTES) {
        throw new Error('That backup is too large to import.');
      }
      const rawImported = JSON.parse(contents);
      const simplyPlural = isSimplyPluralExport(rawImported)
        ? convertSimplyPluralExport(rawImported)
        : null;
      const imported = simplyPlural ?? validateState(migrateState(rawImported));
      Alert.alert(
        simplyPlural ? 'Import from Simply Plural?' : 'Replace local data?',
        simplyPlural
          ? `This Simply Plural export contains ${imported.members.length} members and ${imported.frontingSessions?.length ?? 0} fronting sessions. Importing replaces all current data on this device.`
          : 'This will replace all current members and journal entries on this device.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: simplyPlural ? 'Import and replace' : 'Replace data',
            style: 'destructive',
            onPress: () => {
              pushAndSet(imported);
              showNotice(
                simplyPlural
                  ? 'Simply Plural data imported on this device.'
                  : 'Backup imported on this device.',
              );
            },
          },
        ],
      );
    } catch (error) {
      Alert.alert(
        'Could not import backup',
        error instanceof Error ? error.message : 'Could not import backup.',
      );
    }
  }

  function clearData() {
    Alert.alert(
      'Clear local data?',
      'This deletes all members, journal entries, archived and deleted members, and resets your system profile from this device. Your appearance settings are kept. Undo works only until you close the app.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear data',
          style: 'destructive',
          onPress: () => {
            pushAndSet(createClearedState(data));
            navigate('home');
            showNotice('Local data cleared.');
          },
        },
      ],
    );
  }

  if (!ready) {
    return <SkeletonLoader />;
  }

  if (loadError || !data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.brandTitle}>stellarlink</Text>
        <Text style={styles.errorText}>Local data could not be opened.</Text>
        <Text style={styles.muted}>{loadError}</Text>
        <Text style={styles.muted}>Your saved data has not been replaced.</Text>
        <ActionButton style={styles.recoveryButton} onPress={retryLoad}>
          Try again
        </ActionButton>
        <Pressable onPress={clearUnreadableData} style={styles.textButton}>
          <Text style={styles.dangerText}>Clear unreadable local data</Text>
        </Pressable>
      </View>
    );
  }

  const baseTheme = data.settings.darkMode
    ? palette
    : {
        ...palette,
        background: '#f5f3fa',
        surface: '#fff',
        surfaceRaised: '#eeebf5',
        border: 'rgba(83,64,130,0.13)',
        text: '#302a43',
        muted: '#766f8e',
        purpleText: '#6943c7',
      };
  const themeWithContrast = data.settings.highContrast
    ? data.settings.darkMode
      ? {
          ...baseTheme,
          background: '#000',
          surface: '#000',
          surfaceRaised: '#000',
          border: '#fff',
          text: '#fff',
          muted: '#fff',
          purpleText: '#ffd23f',
          dangerText: '#fff',
        }
      : {
          ...baseTheme,
          background: '#fff',
          surface: '#fff',
          surfaceRaised: '#fff',
          border: '#000',
          text: '#000',
          muted: '#000',
          purpleText: '#000',
          dangerText: '#000',
        }
    : baseTheme;
  const theme = {
    ...themeWithContrast,
    accent: data.settings.accent || palette.accent,
  };
  const profileTheme = selectedMember
    ? {
        ...theme,
        text: selectedMember.appearance.textColor,
        muted: selectedMember.appearance.mutedColor,
        surface: selectedMember.appearance.surfaceColor,
      }
    : theme;

  if (locked && appLock) {
    return (
      <AppLockScreen
        onUnlock={unlockWithPin}
        systemName={data.systemProfile.name.trim() || 'Stellarlink'}
        theme={theme}
      />
    );
  }

  if (!started) {
    return (
      <View style={[styles.welcome, { backgroundColor: theme.background }]}>
        <StatusBar
          barStyle={data.settings.darkMode ? 'light-content' : 'dark-content'}
        />
        <Text style={styles.welcomeStar}>✦</Text>
        <Text style={[styles.brandTitle, { color: theme.text }]}>
          stellarlink
        </Text>
        <Text style={[styles.muted, { color: theme.muted }]}>
          Plural system tracker
        </Text>
        <View style={styles.welcomeRule} />
        <Text style={[styles.welcomeCaption, { color: theme.muted }]}>
          log · organize · understand
        </Text>
        <ActionButton
          style={styles.welcomeButton}
          textColor="#fff"
          onPress={() => startApp()}
        >
          Get started
        </ActionButton>
        <Pressable onPress={() => startApp(true)} style={styles.textButton}>
          <Text style={[styles.purpleText, { color: theme.purpleText }]}>
            Take a quick tour
          </Text>
        </Pressable>
      </View>
    );
  }

  const filteredMembers = filterMembers(data, {
    query: memberSearch,
    role: memberRole,
    frontingOnly,
    pinnedOnly,
    sort: memberSort,
  });
  const memberRoles = listMemberRoles(data);
  const duplicateGroups = findDuplicateMembers(data);
  const allTags = listTags(data);
  const deletedMembers = data.members.filter((m) => m.deletedAt);
  const pinnedMembers = data.members.filter((m) => m.pinned && !m.deletedAt);
  const checkIn = getCheckInStatus(data);
  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning,';
    if (hour < 18) return 'Good afternoon,';
    return 'Good evening,';
  })();
  const systemDisplayName =
    data.systemProfile.name.trim() || data.settings.systemTerm || 'system';

  const searchedJournals = searchJournals(data, journalSearch)
    .filter(
      (journal) =>
        !journalMemberFilter ||
        (journal.linkedMemberIds ?? []).includes(journalMemberFilter),
    )
    .filter(
      (journal) =>
        !journalTagFilter || (journal.tags ?? []).includes(journalTagFilter),
    );
  const sortedJournals = sortJournals(
    searchedJournals,
    memberById,
    journalSort,
  );
  const visibleJournals = sortedJournals.slice(0, journalVisibleCount);

  return (
    <View style={[styles.app, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={data.settings.darkMode ? 'light-content' : 'dark-content'}
      />
      {notice ? (
        <Pressable
          style={[styles.notice, noticeKind === 'error' && styles.noticeError]}
          onPress={() => showNotice('')}
          accessibilityLiveRegion={
            noticeKind === 'error' ? 'assertive' : 'polite'
          }
        >
          <Text
            style={styles.noticeText}
            accessibilityRole={noticeKind === 'error' ? 'alert' : undefined}
          >
            {notice}
          </Text>
          <Text style={styles.noticeClose}>×</Text>
        </Pressable>
      ) : null}
      {undoCount > 0 ? (
        <Pressable style={styles.notice} onPress={undoLast}>
          <Text style={styles.noticeText}>You can undo your last change.</Text>
          <Text style={[styles.purpleText, { color: theme.purpleText }]}>
            Undo
          </Text>
        </Pressable>
      ) : null}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {screen === 'home' && (
          <>
            <Header
              title={`${greeting}\n${systemDisplayName}.`}
              action={<Text style={styles.headerStar}>✦</Text>}
              theme={theme}
            />
            <View
              style={[styles.overviewCard, { backgroundColor: theme.surface }]}
            >
              {data.systemProfile.avatarUrl ? (
                <Image
                  source={{ uri: data.systemProfile.avatarUrl }}
                  style={[
                    styles.systemAvatar,
                    { borderColor: data.systemProfile.color },
                  ]}
                  accessibilityLabel={`${systemDisplayName} avatar`}
                />
              ) : (
                <Avatar large />
              )}
              <View style={styles.overviewText}>
                <Text style={[styles.overviewCount, { color: theme.text }]}>
                  {data.members.length}
                </Text>
                <Text style={[styles.muted, { color: theme.muted }]}>
                  Members in your system
                </Text>
                {data.systemProfile.tag ? (
                  <Text style={[styles.muted, { color: theme.muted }]}>
                    {data.systemProfile.tag}
                  </Text>
                ) : null}
                <Text style={[styles.muted, { color: theme.muted }]}>
                  {data.frontingMemberIds.length > 0
                    ? `Fronting: ${data.frontingMemberIds
                        .map((id) => memberById.get(id)?.name ?? '')
                        .filter(Boolean)
                        .join(', ')}`
                    : 'No one fronting'}
                </Text>
              </View>
              <View
                style={[styles.frontActivity, { borderTopColor: theme.border }]}
              >
                <View style={styles.frontActivityHeader}>
                  <Text style={[styles.muted, { color: theme.muted }]}>
                    Recent front entries
                  </Text>
                  {frontOverview.entries.length > 0 && (
                    <Pressable
                      style={styles.bareAction}
                      onPress={() => navigate('fronts')}
                    >
                      <Text
                        style={[styles.purpleText, { color: theme.purpleText }]}
                      >
                        View timeline →
                      </Text>
                    </Pressable>
                  )}
                </View>
                {frontOverview.entries.length > 0 ? (
                  <View style={styles.stack}>
                    {frontOverview.entries
                      .filter((entry) => entry.member)
                      .slice(0, 4)
                      .map((entry) => (
                        <Pressable
                          key={entry.id}
                          style={styles.frontActivityRow}
                          onPress={() => {
                            if (!entry.member) return;
                            setSelectedMemberId(entry.member.id);
                            setScreen('member');
                          }}
                        >
                          <Avatar member={entry.member} customSize={32} />
                          <View style={styles.frontActivityCopy}>
                            <Text
                              style={[
                                styles.frontActivityName,
                                { color: theme.text },
                              ]}
                              numberOfLines={1}
                            >
                              {entry.member?.name ?? '(unknown member)'}
                              {entry.ongoing ? ' is fronting' : ' fronted'}
                            </Text>
                            <Text
                              style={[styles.muted, { color: theme.muted }]}
                              numberOfLines={1}
                            >
                              {entry.startedAt
                                ? `${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)}`
                                : 'start time unknown'}
                            </Text>
                          </View>
                        </Pressable>
                      ))}
                  </View>
                ) : (
                  <Text style={[styles.muted, { color: theme.muted }]}>
                    No front entries yet. Set who is fronting from the chips
                    above.
                  </Text>
                )}
              </View>
            </View>
            {checkIn.due ? (
              <View style={styles.checkInBanner}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.memberName, { color: theme.text }]}>
                    Time for a check-in
                  </Text>
                  <Text style={[styles.muted, { color: theme.muted }]}>
                    {checkIn.lastActivityAt
                      ? `Last activity ${formatDate(checkIn.lastActivityAt)} · ${formatTime(checkIn.lastActivityAt)}.`
                      : 'No activity recorded yet.'}
                  </Text>
                </View>
                <Pressable
                  style={styles.bareAction}
                  onPress={() => openJournalModal()}
                >
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    Write entry
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.bareAction}
                  onPress={() => {
                    pushAndSet((current) => dismissCheckIn(current));
                    showNotice('Check-in snoozed for now.');
                  }}
                >
                  <Text style={[styles.purpleText, { color: theme.muted }]}>
                    Later
                  </Text>
                </Pressable>
              </View>
            ) : null}
            {pinnedMembers.length > 0 ? (
              <>
                <SectionTitle theme={theme}>Pinned</SectionTitle>
                <View style={styles.chipRow}>
                  {pinnedMembers.map((member) => (
                    <Pressable
                      key={member.id}
                      style={styles.chip}
                      onPress={() => {
                        setSelectedMemberId(member.id);
                        setScreen('member');
                      }}
                    >
                      <Text style={[styles.formText, { color: theme.text }]}>
                        📌 {member.symbol} {member.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}
            <SectionTitle theme={theme}>Quick actions</SectionTitle>
            <View style={styles.quickActions}>
              <View style={styles.fronterPickerWrap}>
                <Text style={[styles.muted, { color: theme.muted }]}>
                  Who is fronting · tap a name to add or remove them
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.fronterChips}
                >
                  {data.members.map((member) => (
                    <Pressable
                      key={member.id}
                      style={[
                        styles.fronterChip,
                        data.frontingMemberIds.includes(member.id)
                          ? styles.fronterChipActive
                          : null,
                        { borderColor: member.symbolColor },
                      ]}
                      accessibilityRole="switch"
                      accessibilityState={{
                        checked: data.frontingMemberIds.includes(member.id),
                      }}
                      accessibilityLabel={`${member.name} fronting toggle`}
                      onPress={() => {
                        const isFronting = data.frontingMemberIds.includes(
                          member.id,
                        );
                        applyFrontingChange(
                          toggleFront(data, member.id),
                          isFronting
                            ? `${member.name} is no longer fronting.`
                            : `${member.name} is now fronting.`,
                        );
                      }}
                    >
                      <Text
                        style={[
                          styles.chipSymbol,
                          { color: member.symbolColor },
                        ]}
                      >
                        {member.symbol}
                      </Text>
                      <Text
                        style={[
                          styles.chipName,
                          { color: theme.text },
                          data.frontingMemberIds.includes(member.id) &&
                            styles.chipNameActive,
                        ]}
                        numberOfLines={1}
                      >
                        {member.name}
                      </Text>
                      {data.frontingMemberIds.includes(member.id) ? (
                        <Text style={styles.chipActiveMark}>fronting</Text>
                      ) : null}
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
              <ActionButton
                style={[
                  styles.quickAction,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
                textColor={theme.text}
                onPress={() => openJournalModal()}
              >
                <Text style={styles.actionIcon}>＋</Text>
                Write journal entry
              </ActionButton>
              <ActionButton
                style={[
                  styles.quickAction,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
                textColor={theme.text}
                onPress={() => navigate('journal')}
              >
                <Text style={styles.actionIcon}>▤</Text>
                Open journal
              </ActionButton>
              <ActionButton
                style={[
                  styles.quickAction,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
                textColor={theme.text}
                onPress={() => navigate('members')}
              >
                <Text style={styles.actionIcon}>✣</Text>
                View members
              </ActionButton>
            </View>
            <SectionTitle
              theme={theme}
              action={
                <Pressable
                  style={styles.bareAction}
                  onPress={() => navigate('journal')}
                >
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    View all →
                  </Text>
                </Pressable>
              }
            >
              Recent journal entries
            </SectionTitle>
            <View style={styles.stack}>
              {recentJournals.slice(0, 4).map((entry) => (
                <LogCard
                  key={entry.journal.id}
                  theme={theme}
                  log={entry.journal}
                  member={entry.member}
                  authors={journalAuthors(entry.journal)}
                  onPress={() => openJournal(entry.journal.id)}
                />
              ))}
              {data.members.length === 0 && (
                <EmptyState
                  title="Your system space is ready"
                  message="Add your first member to get started."
                  action="Add a member"
                  onPress={() => setModal('member')}
                  theme={theme}
                />
              )}
            </View>
          </>
        )}

        {screen === 'members' && (
          <>
            <Header
              title={`${data.settings.memberTerm || 'member'}s`}
              theme={theme}
              action={
                <View style={styles.headerActionRow}>
                  <Pressable
                    style={styles.bareAction}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: memberSelectMode }}
                    accessibilityLabel={
                      memberSelectMode ? 'Done selecting' : 'Select members'
                    }
                    onPress={() => {
                      setMemberSelectMode((on) => !on);
                      setSelectedMemberIds(new Set());
                    }}
                  >
                    <Text
                      style={[styles.purpleText, { color: theme.purpleText }]}
                    >
                      {memberSelectMode ? 'Done' : 'Select'}
                    </Text>
                  </Pressable>
                  <ActionButton
                    style={styles.addButton}
                    textColor={theme.purpleText}
                    onPress={() => setModal('member')}
                  >
                    +
                  </ActionButton>
                </View>
              }
            />
            <TextInput
              value={memberSearch}
              onChangeText={setMemberSearch}
              placeholder="⌕  Search members…"
              placeholderTextColor={theme.muted}
              style={[
                styles.search,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
              accessibilityLabel="Search members"
            />
            <View style={styles.chipRow}>
              <Pressable
                style={styles.chip}
                onPress={() => {
                  const order = ['name', 'recent', 'logs', 'newest'];
                  const next =
                    order[(order.indexOf(memberSort) + 1) % order.length];
                  setMemberSort(next);
                }}
              >
                <Text style={[styles.formText, { color: theme.text }]}>
                  Sort: {memberSort}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.chip, frontingOnly && styles.chipActive]}
                accessibilityRole="switch"
                accessibilityState={{ checked: frontingOnly }}
                onPress={() => setFrontingOnly((on) => !on)}
              >
                <Text style={[styles.formText, { color: theme.text }]}>
                  Fronting only
                </Text>
              </Pressable>
              <Pressable
                style={[styles.chip, pinnedOnly && styles.chipActive]}
                accessibilityRole="switch"
                accessibilityState={{ checked: pinnedOnly }}
                onPress={() => setPinnedOnly((on) => !on)}
              >
                <Text style={[styles.formText, { color: theme.text }]}>
                  📌 pinned
                </Text>
              </Pressable>
            </View>
            {memberRoles.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipRow}>
                  <Pressable
                    style={[
                      styles.chip,
                      memberRole === 'all' && styles.chipActive,
                    ]}
                    onPress={() => setMemberRole('all')}
                  >
                    <Text style={[styles.formText, { color: theme.text }]}>
                      All roles
                    </Text>
                  </Pressable>
                  {memberRoles.map((role) => (
                    <Pressable
                      key={role}
                      style={[
                        styles.chip,
                        memberRole === role && styles.chipActive,
                      ]}
                      onPress={() => setMemberRole(role)}
                    >
                      <Text style={[styles.formText, { color: theme.text }]}>
                        {role}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            )}
            {duplicateGroups.map((group) => (
              <View key={group.key} style={styles.duplicateBanner}>
                <Text style={[styles.formText, { color: theme.text, flex: 1 }]}>
                  Possible duplicates:{' '}
                  {group.members.map((m) => m.name).join(', ')}
                </Text>
                <Pressable
                  style={styles.bareAction}
                  accessibilityRole="button"
                  accessibilityLabel="Merge duplicate members"
                  onPress={() => mergeDuplicateGroup(group)}
                >
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    Merge
                  </Text>
                </Pressable>
              </View>
            ))}
            {memberSelectMode ? (
              <View style={styles.bulkBar}>
                <Text style={[styles.formText, { color: theme.text }]}>
                  {selectedMemberIds.size} selected
                </Text>
                <Pressable
                  style={styles.bareAction}
                  accessibilityRole="button"
                  accessibilityLabel="Archive selected members"
                  onPress={() => runBulkMembers('archive')}
                >
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    Archive
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.bareAction}
                  accessibilityRole="button"
                  accessibilityLabel="Delete selected members"
                  onPress={() => runBulkMembers('delete')}
                >
                  <Text style={{ color: '#df8d9f', fontSize: 11 }}>Delete</Text>
                </Pressable>
                <Pressable
                  style={styles.bareAction}
                  accessibilityRole="button"
                  accessibilityLabel="Pin selected members"
                  onPress={() => runBulkMembers('pinned')}
                >
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    Pin
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.bareAction}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel selection"
                  onPress={() => {
                    setMemberSelectMode(false);
                    setSelectedMemberIds(new Set());
                  }}
                >
                  <Text style={[styles.purpleText, { color: theme.muted }]}>
                    Cancel
                  </Text>
                </Pressable>
              </View>
            ) : null}
            <View style={styles.stack}>
              {filteredMembers.map((member) => {
                const stats = getMemberStats(data, member.id);
                return (
                  <Pressable
                    key={member.id}
                    style={[
                      styles.memberRow,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={
                      memberSelectMode
                        ? `${selectedMemberIds.has(member.id) ? 'Deselect' : 'Select'} ${member.name}`
                        : `View ${member.name} profile`
                    }
                    accessibilityState={
                      memberSelectMode
                        ? { selected: selectedMemberIds.has(member.id) }
                        : undefined
                    }
                    onPress={() => {
                      if (memberSelectMode) {
                        toggleMemberSelection(member.id);
                        return;
                      }
                      setSelectedMemberId(member.id);
                      setScreen('member');
                    }}
                  >
                    {memberSelectMode ? (
                      <Text
                        style={[
                          styles.purpleText,
                          { color: theme.purpleText, fontSize: 16 },
                        ]}
                      >
                        {selectedMemberIds.has(member.id) ? '●' : '○'}
                      </Text>
                    ) : null}
                    <Avatar member={member} />
                    <View style={styles.memberCopy}>
                      <Text style={[styles.memberName, { color: theme.text }]}>
                        {member.name}
                      </Text>
                      <Text style={[styles.memberRole, { color: theme.muted }]}>
                        {member.role}
                      </Text>
                      {(member.status || member.mood || member.energy) && (
                        <Text
                          style={[
                            styles.memberRole,
                            { color: theme.purpleText },
                          ]}
                          numberOfLines={1}
                        >
                          {[member.mood, member.energy, member.status]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                      )}
                      <Text style={[styles.lastActive, { color: theme.muted }]}>
                        Last active:{' '}
                        {stats.lastInteractionAt
                          ? `${formatDate(stats.lastInteractionAt)} · ${formatTime(stats.lastInteractionAt)}`
                          : 'not yet'}{' '}
                        · {stats.entryCount} entries
                      </Text>
                    </View>
                    {data.frontingMemberIds.includes(member.id) ? (
                      <Text style={styles.frontingBadge}>fronting</Text>
                    ) : null}
                    {!memberSelectMode && (
                      <Pressable
                        style={styles.recolorButton}
                        accessibilityRole="button"
                        accessibilityLabel={`Change color for ${member.name}`}
                        onPress={() => setRecolorMemberId(member.id)}
                      >
                        <View
                          style={[
                            styles.recolorDot,
                            { backgroundColor: member.color },
                          ]}
                        />
                      </Pressable>
                    )}
                    <Pressable
                      style={{
                        minWidth: 44,
                        minHeight: 44,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      accessibilityRole="switch"
                      accessibilityState={{ checked: member.pinned === true }}
                      accessibilityLabel={
                        member.pinned
                          ? `Remove ${member.name} from pinned`
                          : `Add ${member.name} to pinned`
                      }
                      onPress={() => {
                        pushAndSet(togglePinned(data, member.id));
                        showNotice(
                          member.pinned
                            ? `${member.name} removed from pinned.`
                            : `${member.name} added to pinned.`,
                        );
                      }}
                    >
                      <Text style={styles.pinnedStar}>
                        {member.pinned ? '📌' : '📍'}
                      </Text>
                    </Pressable>
                    <Text style={[styles.chevron, { color: theme.purpleText }]}>
                      ›
                    </Text>
                  </Pressable>
                );
              })}
              {filteredMembers.length === 0 && (
                <EmptyState
                  title={
                    memberSearch ||
                    frontingOnly ||
                    pinnedOnly ||
                    memberRole !== 'all'
                      ? 'No members found'
                      : 'No members yet'
                  }
                  message={
                    memberSearch ||
                    frontingOnly ||
                    pinnedOnly ||
                    memberRole !== 'all'
                      ? 'Try another search, role, or filter.'
                      : 'Add a member to begin.'
                  }
                  action={
                    memberSearch ||
                    frontingOnly ||
                    pinnedOnly ||
                    memberRole !== 'all'
                      ? null
                      : 'Add member'
                  }
                  onPress={() => setModal('member')}
                  theme={theme}
                />
              )}
            </View>
          </>
        )}

        {screen === 'member' && selectedMember && (
          <>
            <Header
              title="Member"
              theme={theme}
              action={
                <ActionButton
                  style={styles.addButton}
                  textColor={theme.purpleText}
                  accessibilityLabel="Back"
                  onPress={() => {
                    if (!goBack()) navigate('members');
                  }}
                >
                  ‹
                </ActionButton>
              }
            />
            <View
              style={[
                styles.profileSpace,
                {
                  backgroundColor: selectedMember.appearance.backgroundColor,
                  borderColor: selectedMember.color,
                  gap: selectedMember.appearance.spacing,
                },
              ]}
            >
              <View
                style={[
                  styles.profileHero,
                  selectedMember.layout === 'banner' && [
                    styles.profileHeroBanner,
                    {
                      borderColor: selectedMember.color,
                      backgroundColor: selectedMember.appearance.surfaceColor,
                    },
                  ],
                  selectedMember.layout === 'compact' &&
                    styles.profileHeroCompact,
                  selectedMember.layout === 'canvas' && [
                    styles.profileHeroCanvas,
                    { backgroundColor: selectedMember.appearance.surfaceColor },
                  ],
                ]}
              >
                <Avatar
                  member={selectedMember}
                  large
                  customSize={selectedMember.appearance.avatarSize}
                />
                <View
                  style={[
                    styles.profileIdentity,
                    selectedMember.layout === 'compact' &&
                      styles.profileIdentityCompact,
                  ]}
                >
                  <Text
                    style={[
                      styles.profileName,
                      selectedMember.layout === 'compact' &&
                        styles.profileNameCompact,
                      {
                        color: selectedMember.appearance.nameColor,
                        fontSize: selectedMember.appearance.nameSize,
                      },
                    ]}
                  >
                    {selectedMember.name}
                  </Text>
                  <Text
                    style={[
                      styles.memberRole,
                      {
                        color: selectedMember.appearance.roleColor,
                        fontSize: selectedMember.appearance.roleSize,
                      },
                    ]}
                  >
                    {selectedMember.role}
                  </Text>
                  {selectedMember.pronouns ? (
                    <Text
                      style={[
                        styles.memberRole,
                        {
                          color: selectedMember.appearance.roleColor,
                          fontSize: selectedMember.appearance.roleSize,
                        },
                      ]}
                    >
                      {selectedMember.pronouns}
                    </Text>
                  ) : null}
                  {selectedMember.birthday ? (
                    <Text
                      style={[
                        styles.muted,
                        { color: selectedMember.appearance.mutedColor },
                      ]}
                    >
                      🎂 {selectedMember.birthday}
                    </Text>
                  ) : null}
                  {(selectedMember.status ||
                    selectedMember.mood ||
                    selectedMember.energy) && (
                    <View style={styles.profileMoodRow}>
                      {selectedMember.status ? (
                        <Text
                          style={[
                            styles.memberRole,
                            {
                              color: selectedMember.appearance.roleColor,
                              fontSize: selectedMember.appearance.roleSize,
                            },
                          ]}
                        >
                          {selectedMember.status}
                        </Text>
                      ) : null}
                      {selectedMember.mood ? (
                        <Text
                          style={[
                            styles.moodBadge,
                            {
                              color: selectedMember.appearance.textColor,
                              borderColor: selectedMember.color,
                            },
                          ]}
                        >
                          {selectedMember.mood}
                        </Text>
                      ) : null}
                      {selectedMember.energy ? (
                        <Text
                          style={[
                            styles.moodBadge,
                            {
                              color: selectedMember.appearance.textColor,
                              borderColor: selectedMember.color,
                            },
                          ]}
                        >
                          Energy: {selectedMember.energy}
                        </Text>
                      ) : null}
                    </View>
                  )}
                </View>
              </View>
              <View
                style={[
                  styles.statusCard,
                  { backgroundColor: selectedMember.appearance.surfaceColor },
                ]}
              >
                <View>
                  <Text
                    style={[
                      styles.muted,
                      { color: selectedMember.appearance.mutedColor },
                    ]}
                  >
                    Status
                  </Text>
                  <Text
                    style={[
                      styles.statusValue,
                      {
                        color: data.frontingMemberIds.includes(
                          selectedMember.id,
                        )
                          ? '#48c991'
                          : selectedMember.appearance.textColor,
                      },
                    ]}
                  >
                    {data.frontingMemberIds.includes(selectedMember.id)
                      ? '● fronting'
                      : '● not fronting'}
                  </Text>
                  {selectedOpenSession?.startedAt ? (
                    <Text style={[styles.muted, { color: '#48c991' }]}>
                      since {formatDate(selectedOpenSession.startedAt)} ·{' '}
                      {formatTime(selectedOpenSession.startedAt)}
                    </Text>
                  ) : null}
                </View>
                <View>
                  <Text
                    style={[
                      styles.muted,
                      { color: selectedMember.appearance.mutedColor },
                    ]}
                  >
                    Last active
                  </Text>
                  <Text
                    style={[
                      styles.statusValue,
                      { color: selectedMember.appearance.textColor },
                    ]}
                  >
                    {selectedStats?.lastInteractionAt
                      ? `${formatDate(selectedStats.lastInteractionAt)} · ${formatTime(selectedStats.lastInteractionAt)}`
                      : 'not yet'}
                  </Text>
                </View>
              </View>
              {selectedStats ? (
                <View>
                  <SectionTitle theme={profileTheme}>Activity</SectionTitle>
                  <View
                    style={[
                      styles.statsCard,
                      {
                        backgroundColor: selectedMember.appearance.surfaceColor,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.formText,
                        { color: selectedMember.appearance.textColor },
                      ]}
                    >
                      {selectedStats.logCount} logs ·{' '}
                      {selectedStats.journalCount} journal entries
                    </Text>
                    <Text
                      style={[
                        styles.muted,
                        { color: selectedMember.appearance.mutedColor },
                      ]}
                    >
                      First interaction:{' '}
                      {selectedStats.firstInteractionAt
                        ? `${formatDate(selectedStats.firstInteractionAt)} · ${formatTime(selectedStats.firstInteractionAt)}`
                        : '—'}
                    </Text>
                    <Text
                      style={[
                        styles.muted,
                        { color: selectedMember.appearance.mutedColor },
                      ]}
                    >
                      Last updated:{' '}
                      {selectedStats.lastUpdatedAt
                        ? `${formatDate(selectedStats.lastUpdatedAt)} · ${formatTime(selectedStats.lastUpdatedAt)} by ${selectedStats.lastUpdatedBy || 'you'}`
                        : '—'}
                    </Text>
                  </View>
                </View>
              ) : null}
              {selectedMember.fields.length > 0 && (
                <>
                  <SectionTitle theme={profileTheme}>
                    Profile fields
                  </SectionTitle>
                  <View style={styles.profileFields}>
                    {selectedMember.fields.map((field) => (
                      <View
                        key={field.id}
                        style={[
                          styles.profileField,
                          field.style.width === 'half' &&
                            styles.profileFieldHalf,
                          {
                            minHeight: field.style.minHeight,
                            backgroundColor: field.style.backgroundColor,
                            borderColor: selectedMember.color,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.muted,
                            { color: field.style.color, fontSize: 10 },
                          ]}
                        >
                          {field.label}
                        </Text>
                        <Text
                          style={[
                            styles.settingText,
                            {
                              color: field.style.color,
                              fontSize: field.style.fontSize,
                            },
                          ]}
                        >
                          {field.value || '—'}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              )}
              {memberFrontTimeline.length > 0 && (
                <View>
                  <SectionTitle theme={profileTheme}>
                    Front timeline
                  </SectionTitle>
                  <View style={styles.stack}>
                    {memberTimelineGrouped.map((group) => (
                      <View key={group.key || 'unknown-date'}>
                        <Text
                          style={[
                            styles.muted,
                            styles.dayHeader,
                            { color: theme.muted },
                          ]}
                        >
                          {dayGroupLabel(group.key)}
                        </Text>
                        {group.entries.map((entry) => (
                          <View
                            key={entry.id}
                            style={[
                              styles.timelineEntry,
                              {
                                backgroundColor:
                                  selectedMember.appearance.surfaceColor,
                              },
                            ]}
                          >
                            <Text
                              style={[styles.muted, { color: theme.muted }]}
                            >
                              {entry.startedAt
                                ? `${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)}`
                                : 'start time unknown'}
                              {entry.endedAt
                                ? ` → ${formatDate(entry.endedAt)} · ${formatTime(entry.endedAt)}`
                                : ''}
                            </Text>
                            <Text
                              style={[
                                styles.timelineDuration,
                                { color: theme.text },
                              ]}
                            >
                              {entry.ongoing
                                ? `ongoing · ${formatDuration(entry.durationMs)}`
                                : formatDuration(entry.durationMs)}
                            </Text>
                            <Text
                              style={[styles.logNote, { color: theme.muted }]}
                              numberOfLines={1}
                            >
                              {entry.notes || 'fronting'}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ))}
                  </View>
                </View>
              )}
              {(() => {
                const related = getRelatedMembers(data, selectedMember.id);
                if (related.length === 0) return null;
                return (
                  <>
                    <SectionTitle theme={profileTheme}>
                      Frequently together
                    </SectionTitle>
                    <MobileSystemMap
                      member={selectedMember}
                      related={related}
                      theme={theme}
                      onOpen={(memberId) => {
                        setSelectedMemberId(memberId);
                        setScreen('member');
                      }}
                    />
                    <View style={styles.chipRow}>
                      {related.map((entry) => {
                        const parts = [];
                        if (entry.journalCount > 0) {
                          parts.push(
                            `${entry.journalCount} ${
                              entry.journalCount === 1 ? 'entry' : 'entries'
                            } together`,
                          );
                        }
                        if (entry.frontingCount > 0) {
                          parts.push(
                            `${entry.frontingCount} co-front${
                              entry.frontingCount === 1 ? '' : 's'
                            }`,
                          );
                        }
                        return (
                          <Pressable
                            key={entry.memberId}
                            style={styles.chip}
                            accessibilityRole="button"
                            accessibilityLabel={`View ${entry.member.name} profile`}
                            onPress={() => {
                              setSelectedMemberId(entry.memberId);
                              setScreen('member');
                            }}
                          >
                            <Text
                              style={[styles.formText, { color: theme.text }]}
                            >
                              {entry.member.symbol} {entry.member.name}
                              {parts.length > 0
                                ? ` · ${parts.join(' · ')}`
                                : ''}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </>
                );
              })()}
              <SectionTitle theme={profileTheme}>Notes</SectionTitle>
              <TextInput
                multiline
                defaultValue={selectedMember.notes ?? ''}
                key={selectedMember.id}
                onChangeText={(notes) => {
                  notesDraftRef.current = notes;
                  notesMemberRef.current = selectedMember.id;
                  if (notesTimerRef.current)
                    clearTimeout(notesTimerRef.current);
                  notesTimerRef.current = setTimeout(() => {
                    flushNotesDraft();
                  }, 600);
                }}
                placeholder="A little about this member..."
                placeholderTextColor={selectedMember.appearance.mutedColor}
                style={[
                  styles.notesInput,
                  {
                    backgroundColor: selectedMember.appearance.surfaceColor,
                    borderColor: selectedMember.color,
                    color: selectedMember.appearance.textColor,
                  },
                ]}
              />
              <SectionTitle theme={profileTheme}>Quick actions</SectionTitle>
              <View style={styles.profileActions}>
                <ActionButton
                  style={[
                    styles.pillAction,
                    {
                      backgroundColor: selectedMember.appearance.surfaceColor,
                      borderColor: selectedMember.color,
                    },
                  ]}
                  textColor={selectedMember.appearance.textColor}
                  onPress={() => setModal('profile')}
                >
                  ✦ Customize
                </ActionButton>
                <ActionButton
                  style={[
                    styles.pillAction,
                    {
                      backgroundColor: selectedMember.appearance.surfaceColor,
                      borderColor: selectedMember.color,
                    },
                  ]}
                  textColor={selectedMember.appearance.textColor}
                  onPress={() => openJournalModal(selectedMember.id)}
                >
                  ✎ Write entry
                </ActionButton>
                <ActionButton
                  style={[
                    styles.pillAction,
                    {
                      backgroundColor: selectedMember.appearance.surfaceColor,
                      borderColor: selectedMember.color,
                    },
                  ]}
                  textColor={selectedMember.appearance.textColor}
                  onPress={() => {
                    const isFronting = data.frontingMemberIds.includes(
                      selectedMember.id,
                    );
                    applyFrontingChange(
                      isFronting
                        ? removeFront(data, selectedMember.id)
                        : toggleFront(data, selectedMember.id),
                      isFronting
                        ? `${selectedMember.name} is no longer fronting.`
                        : `${selectedMember.name} is now fronting.`,
                    );
                  }}
                >
                  {data.frontingMemberIds.includes(selectedMember.id)
                    ? '▱ Remove from front'
                    : '▸ Set front'}
                </ActionButton>
                <ActionButton
                  style={[
                    styles.pillAction,
                    {
                      backgroundColor: selectedMember.appearance.surfaceColor,
                      borderColor: selectedMember.color,
                    },
                  ]}
                  textColor={selectedMember.appearance.textColor}
                  onPress={() => {
                    navigate('fronts');
                    setFrontsMemberFilter(selectedMember.id);
                  }}
                >
                  ◐ View timeline
                </ActionButton>
                <ActionButton
                  style={[
                    styles.pillAction,
                    {
                      backgroundColor: selectedMember.appearance.surfaceColor,
                      borderColor: selectedMember.color,
                    },
                  ]}
                  textColor={selectedMember.appearance.textColor}
                  onPress={() => {
                    navigate('journal');
                    setJournalMemberFilter(selectedMember.id);
                  }}
                >
                  ▥ View journal
                </ActionButton>
                {data.frontingMemberIds.length > 1 ? (
                  <ActionButton
                    style={[
                      styles.pillAction,
                      {
                        backgroundColor: selectedMember.appearance.surfaceColor,
                        borderColor: selectedMember.color,
                      },
                    ]}
                    textColor="#df8d9f"
                    onPress={() => {
                      Alert.alert(
                        'End all fronting?',
                        'End fronting for every fronting member?',
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'End all fronting',
                            style: 'destructive',
                            onPress: () =>
                              applyFrontingChange(
                                reconcileFronting(data, []),
                                'Fronting ended.',
                              ),
                          },
                        ],
                      );
                    }}
                  >
                    End all fronting
                  </ActionButton>
                ) : null}
                <ActionButton
                  style={[
                    styles.pillAction,
                    {
                      backgroundColor: selectedMember.appearance.surfaceColor,
                      borderColor: selectedMember.color,
                    },
                  ]}
                  textColor={selectedMember.appearance.textColor}
                  onPress={() => {
                    pushAndSet(togglePinned(data, selectedMember.id));
                    showNotice(
                      selectedMember.pinned
                        ? `${selectedMember.name} removed from pinned.`
                        : `${selectedMember.name} added to pinned.`,
                    );
                  }}
                >
                  {selectedMember.pinned ? '📌 Pinned' : '📍 Pin'}
                </ActionButton>
                <ActionButton
                  style={[
                    styles.pillAction,
                    {
                      backgroundColor: selectedMember.appearance.surfaceColor,
                      borderColor: selectedMember.color,
                    },
                  ]}
                  textColor={selectedMember.appearance.textColor}
                  accessibilityLabel="Export member card"
                  onPress={() => exportMember(selectedMember)}
                >
                  Export card
                </ActionButton>
              </View>
              <View style={styles.dangerZone}>
                <Text
                  style={[
                    styles.muted,
                    { color: '#df8d9f', fontWeight: '600' },
                  ]}
                >
                  Danger zone
                </Text>
                <View style={styles.profileActions}>
                  <ActionButton
                    style={[
                      styles.pillAction,
                      {
                        backgroundColor: selectedMember.appearance.surfaceColor,
                        borderColor: selectedMember.color,
                      },
                    ]}
                    textColor={selectedMember.appearance.textColor}
                    onPress={() => archiveSelectedMember(selectedMember)}
                  >
                    Archive member
                  </ActionButton>
                  <ActionButton
                    style={[
                      styles.pillAction,
                      {
                        backgroundColor: selectedMember.appearance.surfaceColor,
                        borderColor: selectedMember.color,
                      },
                    ]}
                    textColor="#df8d9f"
                    onPress={() => softDeleteSelectedMember(selectedMember)}
                  >
                    Delete member
                  </ActionButton>
                </View>
              </View>
            </View>
          </>
        )}

        {screen === 'journal' && (
          <>
            <Header title="Journal" theme={theme} />
            <View style={styles.headerActions}>
              <TextInput
                value={journalSearch}
                onChangeText={(value) => {
                  setJournalSearch(value);
                  setJournalVisibleCount(10);
                }}
                placeholder="⌕  Search journal…"
                placeholderTextColor={theme.muted}
                style={[
                  styles.search,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                accessibilityLabel="Search journal"
              />
              <Pressable
                style={styles.bareAction}
                accessibilityRole="switch"
                accessibilityState={{ checked: journalSelectMode }}
                accessibilityLabel={
                  journalSelectMode ? 'Done selecting' : 'Select entries'
                }
                onPress={() => {
                  setJournalSelectMode((on) => !on);
                  setSelectedJournalIds(new Set());
                }}
              >
                <Text style={[styles.purpleText, { color: theme.purpleText }]}>
                  {journalSelectMode ? 'Done' : 'Select'}
                </Text>
              </Pressable>
              <ActionButton
                style={styles.addButton}
                textColor={theme.purpleText}
                onPress={() => {
                  setEditingJournalId(null);
                  openJournalModal();
                }}
              >
                ＋
              </ActionButton>
            </View>
            <View style={styles.chipRow}>
              {[
                ['newest', 'Newest'],
                ['oldest', 'Oldest'],
                ['member', 'Member'],
                ['tag', 'Tag'],
              ].map(([value, label]) => (
                <Pressable
                  key={value}
                  style={[
                    styles.chip,
                    journalSort === value && styles.chipActive,
                  ]}
                  onPress={() => {
                    setJournalSort(value);
                    setJournalVisibleCount(10);
                  }}
                >
                  <Text style={[styles.formText, { color: theme.text }]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
              <Text style={[styles.muted, { color: theme.muted }]}>
                {sortedJournals.length} entries
              </Text>
            </View>
            {journalTagFilter ? (
              <View style={styles.chipRow}>
                <Pressable
                  style={styles.chip}
                  accessibilityRole="button"
                  accessibilityLabel={`Clear tag filter ${journalTagFilter}`}
                  onPress={() => setJournalTagFilter(null)}
                >
                  <Text style={[styles.formText, { color: theme.text }]}>
                    #{journalTagFilter} ×
                  </Text>
                </Pressable>
              </View>
            ) : null}
            {journalSelectMode ? (
              <View style={styles.bulkBar}>
                <Text style={[styles.formText, { color: theme.text }]}>
                  {selectedJournalIds.size} selected
                </Text>
                <TextInput
                  value={bulkTagName}
                  onChangeText={setBulkTagName}
                  placeholder="tag to add"
                  placeholderTextColor={theme.muted}
                  style={[styles.bulkTagInput, { color: theme.text }]}
                  accessibilityLabel="Tag to add to selected journal entries"
                />
                <Pressable
                  style={styles.bareAction}
                  accessibilityRole="button"
                  accessibilityLabel="Add tag to selected entries"
                  onPress={() => runBulkJournals('tag')}
                >
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    Add tag
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.bareAction}
                  accessibilityRole="button"
                  accessibilityLabel="Delete selected entries"
                  onPress={() => runBulkJournals('delete')}
                >
                  <Text style={{ color: '#df8d9f', fontSize: 11 }}>Delete</Text>
                </Pressable>
                <Pressable
                  style={styles.bareAction}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel selection"
                  onPress={() => {
                    setJournalSelectMode(false);
                    setSelectedJournalIds(new Set());
                  }}
                >
                  <Text style={[styles.purpleText, { color: theme.muted }]}>
                    Cancel
                  </Text>
                </Pressable>
              </View>
            ) : null}
            {allTags.length > 0 ? (
              <View style={styles.tagManager}>
                <Text style={[styles.formText, { color: theme.text }]}>
                  Manage tags
                </Text>
                <View style={styles.chipRow}>
                  {allTags.map(({ tag, count }) => (
                    <Pressable
                      key={tag}
                      style={[
                        styles.chip,
                        tagName === tag && styles.chipActive,
                      ]}
                      accessibilityRole="switch"
                      accessibilityState={{ checked: tagName === tag }}
                      onPress={() => setTagName(tag)}
                    >
                      <Text style={[styles.formText, { color: theme.text }]}>
                        #{tag} · {count}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={[styles.muted, { color: theme.muted }]}>
                  {tagName ? `Selected: #${tagName}` : 'Choose a tag above'}
                </Text>
                <TextInput
                  value={tagNewName}
                  onChangeText={setTagNewName}
                  placeholder="new name or existing tag to merge into"
                  placeholderTextColor={theme.muted}
                  style={[
                    styles.search,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  accessibilityLabel="New tag name or tag to merge into"
                />
                <View style={styles.chipRow}>
                  <Pressable style={styles.chip} onPress={applyTagRename}>
                    <Text style={[styles.formText, { color: theme.text }]}>
                      Rename / merge
                    </Text>
                  </Pressable>
                  <Pressable style={styles.chip} onPress={applyTagDelete}>
                    <Text style={{ color: '#df8d9f', fontSize: 11 }}>
                      Delete tag
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
            <View style={styles.stack}>
              {visibleJournals.map((journal) => (
                <View key={journal.id} style={styles.journalRow}>
                  {journalMemberFilter ? (
                    <View style={styles.chipRow}>
                      <Pressable
                        style={styles.chip}
                        accessibilityRole="button"
                        accessibilityLabel={`Clear filter for ${memberById.get(journalMemberFilter)?.name ?? 'member'}`}
                        onPress={() => setJournalMemberFilter(null)}
                      >
                        <Text style={[styles.formText, { color: theme.text }]}>
                          {memberById.get(journalMemberFilter)?.name ??
                            'Member'}{' '}
                          ×
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                  {journalSelectMode ? (
                    <Pressable
                      accessibilityRole="switch"
                      accessibilityState={{
                        checked: selectedJournalIds.has(journal.id),
                      }}
                      onPress={() => toggleJournalSelection(journal.id)}
                    >
                      <Text
                        style={[
                          styles.purpleText,
                          { color: theme.purpleText, fontSize: 16 },
                        ]}
                      >
                        {selectedJournalIds.has(journal.id) ? '●' : '○'}
                      </Text>
                    </Pressable>
                  ) : null}
                  <View style={{ flex: 1 }}>
                    <LogCard
                      detailed
                      log={journal}
                      member={journalAuthors(journal)[0]}
                      authors={journalAuthors(journal)}
                      theme={theme}
                      onTagPress={filterJournalsByTag}
                      onPress={() =>
                        journalSelectMode
                          ? toggleJournalSelection(journal.id)
                          : openJournal(journal.id)
                      }
                    />
                  </View>
                </View>
              ))}
              {visibleJournals.length < sortedJournals.length ? (
                <Pressable
                  style={styles.loadMore}
                  onPress={() => setJournalVisibleCount((count) => count + 10)}
                >
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    Load more ({sortedJournals.length - visibleJournals.length}{' '}
                    remaining)
                  </Text>
                </Pressable>
              ) : null}
              {sortedJournals.length === 0 && (
                <EmptyState
                  title="Nothing here yet"
                  message="Journal entries you write will appear here."
                  action="Write a journal entry"
                  onPress={() => openJournalModal()}
                  theme={theme}
                />
              )}
            </View>
          </>
        )}

        {screen === 'journal-detail' && selectedJournal && (
          <>
            <View
              style={[styles.header, { backgroundColor: theme.background }]}
            >
              <ActionButton
                style={styles.addButton}
                textColor={theme.purpleText}
                accessibilityLabel="Back"
                onPress={() => {
                  if (!goBack()) navigate('journal');
                }}
              >
                ‹
              </ActionButton>
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                Journal entry
              </Text>
            </View>
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
              <View
                style={[
                  styles.journalDetailCard,
                  { backgroundColor: theme.surface },
                ]}
              >
                <Text style={[styles.muted, { color: theme.muted }]}>
                  {formatDate(selectedJournal.timestamp)} ·{' '}
                  {formatTime(selectedJournal.timestamp)}
                  {selectedJournal.updatedAt
                    ? ` · edited ${formatDate(selectedJournal.updatedAt)} · ${formatTime(selectedJournal.updatedAt)}`
                    : ''}
                </Text>
                <Text style={[styles.memberName, { color: theme.text }]}>
                  {selectedJournal.title ||
                    (selectedJournal.linkedMemberIds ?? [])
                      .map(
                        (id) => memberById.get(id)?.name ?? '(unknown member)',
                      )
                      .join(', ')}
                </Text>
                {(selectedJournal.linkedMemberIds ?? []).length > 0 ? (
                  <View style={styles.chipRow}>
                    <Text style={[styles.muted, { color: theme.muted }]}>
                      {(selectedJournal.linkedMemberIds ?? []).length > 1
                        ? 'Authors:'
                        : 'Author:'}
                    </Text>
                    {(selectedJournal.linkedMemberIds ?? []).map((id) => {
                      const author = memberById.get(id);
                      if (!author) return null;
                      return (
                        <Pressable
                          key={id}
                          style={styles.chip}
                          onPress={() => {
                            setSelectedMemberId(id);
                            setScreen('member');
                          }}
                        >
                          <Text
                            style={[styles.formText, { color: theme.text }]}
                          >
                            {author.symbol} {author.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
                {selectedJournal.tags.length > 0 && (
                  <View style={styles.tagRowWrap}>
                    {selectedJournal.tags.map((tag) => (
                      <Pressable
                        key={tag}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={`Filter journal by tag ${tag}`}
                        onPress={() => filterJournalsByTag(tag)}
                      >
                        <Text
                          style={[styles.logTags, { color: theme.purpleText }]}
                        >
                          #{tag}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
                {selectedJournal.notes ? (
                  <JournalMarkdown text={selectedJournal.notes} theme={theme} />
                ) : (
                  <Text style={[styles.logNote, { color: theme.muted }]}>
                    (no notes)
                  </Text>
                )}
              </View>
              <View style={styles.profileActions}>
                <ActionButton
                  style={[
                    styles.pillAction,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  textColor={theme.text}
                  onPress={() => {
                    setEditingJournalId(selectedJournal.id);
                    setModal('journal');
                  }}
                >
                  ✦ Edit entry
                </ActionButton>
              </View>
              <View style={styles.dangerZone}>
                <ActionButton
                  style={[
                    styles.pillAction,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  textColor={theme.dangerText || '#df8d9f'}
                  onPress={() => {
                    Alert.alert(
                      'Delete this journal entry?',
                      'This permanently deletes it. Undo is available right after deleting.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: () => {
                            pushAndSet((current) => ({
                              ...current,
                              journals: current.journals.filter(
                                (j) => j.id !== selectedJournal.id,
                              ),
                            }));
                            navigate('journal');
                            showNotice('Journal entry deleted.');
                          },
                        },
                      ],
                    );
                  }}
                >
                  ▱ Delete entry
                </ActionButton>
              </View>
            </ScrollView>
          </>
        )}

        {screen === 'fronts' && (
          <>
            <View
              style={[styles.header, { backgroundColor: theme.background }]}
            >
              <ActionButton
                style={styles.addButton}
                textColor={theme.purpleText}
                accessibilityLabel="Back"
                onPress={() => {
                  if (!goBack()) navigate('home');
                }}
              >
                ‹
              </ActionButton>
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                Front timeline
              </Text>
            </View>
            <View style={styles.chipRow}>
              <Pressable
                style={styles.chip}
                accessibilityRole="button"
                accessibilityLabel="Start fronting"
                onPress={() => setFrontModal({ mode: 'live' })}
              >
                <Text style={[styles.formText, { color: theme.text }]}>
                  ＋ Start fronting
                </Text>
              </Pressable>
              <Pressable
                style={styles.chip}
                accessibilityRole="button"
                accessibilityLabel="Add past session"
                onPress={() => setFrontModal({ mode: 'past' })}
              >
                <Text style={[styles.formText, { color: theme.text }]}>
                  ＋ Add past session
                </Text>
              </Pressable>
            </View>
            <MobileFrontWeekStats data={data} now={Date.now()} theme={theme} />
            {frontOverview.ongoing.length > 0 ? (
              <View
                style={[
                  styles.settingsCard,
                  { backgroundColor: theme.surface, padding: 13, gap: 8 },
                ]}
              >
                <Text style={[styles.muted, { color: theme.muted }]}>
                  Currently fronting
                </Text>
                {ongoingGroups.map((group) => (
                  <View key={group.id} style={styles.frontActivityRow}>
                    <Avatar member={group.members[0]?.member} customSize={32} />
                    <View style={styles.frontActivityCopy}>
                      <Text
                        style={[
                          styles.frontActivityName,
                          { color: theme.text },
                        ]}
                        numberOfLines={1}
                      >
                        {group.members
                          .map(
                            (item) => item.member?.name ?? '(unknown member)',
                          )
                          .join(', ')}
                        {group.memberIds.length > 1
                          ? ` · primary: ${
                              memberById.get(group.primaryMemberId)?.name ?? ''
                            }`
                          : ''}
                      </Text>
                      <Text
                        style={[styles.muted, { color: theme.muted }]}
                        numberOfLines={1}
                      >
                        {group.startedAt
                          ? `since ${formatDate(group.startedAt)} · ${formatTime(group.startedAt)} · ${formatDuration(group.durationMs)}`
                          : 'fronting'}
                      </Text>
                      {group.note ? (
                        <Text
                          style={[styles.muted, { color: theme.muted }]}
                          numberOfLines={2}
                        >
                          {group.note}
                        </Text>
                      ) : null}
                      {group.tags?.length ? (
                        <Text
                          style={[
                            styles.purpleText,
                            { color: theme.purpleText },
                          ]}
                        >
                          {group.tags.map((tag) => `#${tag}`).join(' ')}
                        </Text>
                      ) : null}
                      {group.memberIds.length > 1 && (
                        <View style={styles.chipRow}>
                          {group.members
                            .filter(
                              (item) => item.memberId !== group.primaryMemberId,
                            )
                            .map((item) => (
                              <Pressable
                                key={item.memberId}
                                style={styles.chip}
                                accessibilityRole="button"
                                accessibilityLabel={`Make ${item.member.name} primary`}
                                onPress={() =>
                                  makeFrontPrimary(group, item.memberId)
                                }
                              >
                                <Text
                                  style={[
                                    styles.formText,
                                    { color: theme.text },
                                  ]}
                                >
                                  Make {item.member.name} primary
                                </Text>
                              </Pressable>
                            ))}
                        </View>
                      )}
                    </View>
                    <View>
                      {group.members.map((item) => (
                        <Pressable
                          key={item.memberId}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={`Stop ${item.member.name} fronting`}
                          onPress={() =>
                            applyFrontingChange(
                              removeFront(data, item.memberId),
                              `${item.member.name} is no longer fronting.`,
                            )
                          }
                        >
                          <Text
                            style={[
                              styles.purpleText,
                              {
                                color: theme.dangerText || '#df8d9f',
                              },
                            ]}
                          >
                            Stop
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ))}
                <ActionButton
                  style={styles.pillAction}
                  textColor="#df8d9f"
                  onPress={() => {
                    Alert.alert(
                      'End all fronting?',
                      'End fronting for every fronting member?',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'End all fronting',
                          style: 'destructive',
                          onPress: () =>
                            applyFrontingChange(
                              reconcileFronting(data, []),
                              'Fronting ended.',
                            ),
                        },
                      ],
                    );
                  }}
                >
                  End all fronting
                </ActionButton>
              </View>
            ) : null}
            <SectionTitle theme={theme}>
              Past sessions · {frontsFiltered.length}
            </SectionTitle>
            {frontGroups.some((group) => !group.ongoing) ? (
              <View style={styles.chipRow}>
                <Pressable
                  style={[
                    styles.chip,
                    frontsMemberFilter === 'all' && styles.chipActive,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: frontsMemberFilter === 'all',
                  }}
                  accessibilityLabel="Show all members"
                  onPress={() => {
                    setFrontsMemberFilter('all');
                    setFrontMergeSelection(new Set());
                  }}
                >
                  <Text style={[styles.formText, { color: theme.text }]}>
                    All members
                  </Text>
                </Pressable>
                {[
                  ...new Set(
                    frontGroups
                      .filter((group) => !group.ongoing)
                      .flatMap((group) => group.memberIds),
                  ),
                ].map((id) => {
                  const filterMember = memberById.get(id);
                  if (!filterMember) return null;
                  return (
                    <Pressable
                      key={id}
                      style={[
                        styles.chip,
                        frontsMemberFilter === id && styles.chipActive,
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: frontsMemberFilter === id,
                      }}
                      accessibilityLabel={`Show sessions for ${filterMember.name}`}
                      onPress={() => {
                        setFrontsMemberFilter(id);
                        setFrontMergeSelection(new Set());
                      }}
                    >
                      <Text style={[styles.formText, { color: theme.text }]}>
                        {filterMember.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            {frontsFiltered.length === 0 ? (
              <EmptyState
                title="No past sessions"
                message="Sessions will appear here once fronting ends."
                action="Back to home"
                onPress={() => navigate('home')}
                theme={theme}
              />
            ) : (
              <View style={styles.stack}>
                {frontsGrouped.map((group) => (
                  <View key={group.key || 'unknown-date'}>
                    <Text
                      style={[
                        styles.muted,
                        styles.dayHeader,
                        { color: theme.muted },
                      ]}
                    >
                      {dayGroupLabel(group.key)}
                    </Text>
                    {group.entries.map((entry) => {
                      const allSelected = entry.sessionIds.every((id) =>
                        frontMergeSelection.has(id),
                      );
                      return (
                        <View
                          key={entry.id}
                          style={[
                            styles.journalDetailCard,
                            { backgroundColor: theme.surface },
                          ]}
                        >
                          <View style={styles.frontActivityRow}>
                            <Pressable
                              hitSlop={10}
                              accessibilityRole="switch"
                              accessibilityState={{ checked: allSelected }}
                              accessibilityLabel="Select session for merging"
                              onPress={() => toggleFrontMerge(entry)}
                            >
                              <Text
                                style={[
                                  styles.purpleText,
                                  { color: theme.purpleText, fontSize: 16 },
                                ]}
                              >
                                {allSelected ? '☑' : '☐'}
                              </Text>
                            </Pressable>
                            <Avatar
                              member={entry.members[0]?.member}
                              customSize={32}
                            />
                            <View style={styles.frontActivityCopy}>
                              <Text
                                style={[
                                  styles.frontActivityName,
                                  { color: theme.text },
                                ]}
                                numberOfLines={1}
                              >
                                {entry.members
                                  .map(
                                    (item) =>
                                      item.member?.name ?? '(unknown member)',
                                  )
                                  .join(', ')}
                              </Text>
                              {entry.approximate ? (
                                <Text
                                  style={[
                                    styles.purpleText,
                                    { color: theme.purpleText },
                                  ]}
                                >
                                  approx.
                                </Text>
                              ) : null}
                              <Text
                                style={[styles.muted, { color: theme.muted }]}
                              >
                                {entry.startedAt
                                  ? `${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)}`
                                  : 'start time unknown'}
                                {entry.endedAt
                                  ? ` → ${formatDate(entry.endedAt)} · ${formatTime(entry.endedAt)}`
                                  : ''}
                              </Text>
                              <Text
                                style={[
                                  styles.purpleText,
                                  { color: theme.purpleText },
                                ]}
                              >
                                {formatDuration(entry.durationMs)}
                              </Text>
                              {entry.note ? (
                                <Text
                                  style={[styles.muted, { color: theme.muted }]}
                                  numberOfLines={2}
                                >
                                  {entry.note}
                                </Text>
                              ) : null}
                              {entry.tags?.length ? (
                                <Text
                                  style={[styles.muted, { color: theme.muted }]}
                                >
                                  {entry.tags.map((tag) => `#${tag}`).join(' ')}
                                </Text>
                              ) : null}
                            </View>
                          </View>
                          <View style={styles.chipRow}>
                            <Pressable
                              style={styles.chip}
                              accessibilityRole="button"
                              accessibilityLabel="Edit front session"
                              onPress={() =>
                                setFrontModal({ mode: 'edit', entry })
                              }
                            >
                              <Text
                                style={[styles.formText, { color: theme.text }]}
                              >
                                Edit
                              </Text>
                            </Pressable>
                            <Pressable
                              style={styles.chip}
                              accessibilityRole="button"
                              accessibilityLabel="Delete front session"
                              onPress={() =>
                                Alert.alert(
                                  'Delete front entry?',
                                  'Delete this fronting session from the timeline? You can undo this right away.',
                                  [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                      text: 'Delete',
                                      style: 'destructive',
                                      onPress: () => {
                                        pushAndSet(
                                          deleteFrontEntry(
                                            data,
                                            entry.sessionIds[0],
                                          ),
                                        );
                                        showNotice('Front entry deleted.');
                                      },
                                    },
                                  ],
                                )
                              }
                            >
                              <Text style={{ color: '#df8d9f', fontSize: 11 }}>
                                Delete
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}
            {frontMergeSelection.size > 0 && (
              <View style={styles.bulkBar}>
                <Text style={[styles.formText, { color: theme.text }]}>
                  {frontMergeSelection.size} selected
                </Text>
                <Pressable
                  style={styles.bareAction}
                  accessibilityRole="button"
                  accessibilityLabel="Merge selected sessions"
                  onPress={mergeSelectedFrontEntries}
                >
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    Merge
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.bareAction}
                  accessibilityRole="button"
                  accessibilityLabel="Clear session selection"
                  onPress={() => setFrontMergeSelection(new Set())}
                >
                  <Text style={[styles.purpleText, { color: theme.muted }]}>
                    Clear
                  </Text>
                </Pressable>
              </View>
            )}
          </>
        )}

        {screen === 'settings' && (
          <>
            <Header title="Settings" theme={theme} />
            <SectionTitle theme={theme}>System profile</SectionTitle>
            <View
              style={[styles.settingsCard, { backgroundColor: theme.surface }]}
            >
              <View style={styles.settingsForm}>
                {data.systemProfile.avatarUrl ? (
                  <Image
                    source={{ uri: data.systemProfile.avatarUrl }}
                    style={[
                      styles.systemAvatarLarge,
                      { borderColor: data.systemProfile.color },
                    ]}
                    accessibilityLabel={`${systemDisplayName} avatar preview`}
                  />
                ) : null}
                <Pressable
                  style={styles.chip}
                  accessibilityRole="button"
                  accessibilityLabel="Choose system avatar image from photos"
                  onPress={async () => {
                    try {
                      const dataUrl = await pickAvatarImage();
                      if (dataUrl) updateSystemProfile({ avatarUrl: dataUrl });
                    } catch (pickerError) {
                      showNotice(
                        pickerError instanceof Error
                          ? pickerError.message
                          : 'Could not choose that image.',
                        'error',
                      );
                    }
                  }}
                >
                  <Text style={[styles.formText, { color: theme.text }]}>
                    Choose system image…
                  </Text>
                </Pressable>
                {[
                  ['name', `${data.settings.systemTerm} name`],
                  ['pronouns', 'Pronouns'],
                  ['tag', 'Tag'],
                  ['description', 'Description'],
                  ['avatarUrl', 'Avatar URL'],
                ].map(([key, label]) => (
                  <View key={key}>
                    <Text
                      style={[
                        styles.profileControlLabel,
                        { color: theme.muted },
                      ]}
                    >
                      {label}
                    </Text>
                    <TextInput
                      value={
                        key === 'avatarUrl' &&
                        (data.systemProfile[key] ?? '').startsWith('data:')
                          ? ''
                          : (data.systemProfile[key] ?? '')
                      }
                      onChangeText={(value) =>
                        updateSystemProfile({ [key]: value })
                      }
                      placeholder={label}
                      placeholderTextColor={theme.muted}
                      autoCapitalize="none"
                      accessibilityLabel={label}
                      maxLength={
                        key === 'tag'
                          ? 12
                          : key === 'pronouns'
                            ? 80
                            : key === 'avatarUrl'
                              ? 2048
                              : undefined
                      }
                      style={[
                        styles.formInput,
                        {
                          backgroundColor: theme.background,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                    />
                    {key === 'tag' ? (
                      <Text style={[styles.muted, { color: theme.muted }]}>
                        Up to 12 characters
                      </Text>
                    ) : null}
                  </View>
                ))}
                {data.systemProfile.avatarUrl ? (
                  <Pressable
                    style={styles.bareAction}
                    accessibilityRole="button"
                    accessibilityLabel="Remove avatar"
                    onPress={() => updateSystemProfile({ avatarUrl: '' })}
                  >
                    <Text
                      style={[styles.purpleText, { color: theme.purpleText }]}
                    >
                      Remove avatar
                    </Text>
                  </Pressable>
                ) : null}
                <Text
                  style={[styles.profileControlLabel, { color: theme.muted }]}
                >
                  System color
                </Text>
                <View style={styles.swatches}>
                  {profileColors.map((color) => (
                    <Pressable
                      key={color}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected:
                          String(data.systemProfile.color).toLowerCase() ===
                          color,
                      }}
                      accessibilityLabel={`Set system color ${color}`}
                      hitSlop={14}
                      onPress={() => {
                        updateSystemProfile({ color });
                        setSystemColorHex('');
                      }}
                      style={[
                        styles.swatch,
                        { backgroundColor: color },
                        String(data.systemProfile.color).toLowerCase() ===
                          color && styles.swatchSelected,
                      ]}
                    />
                  ))}
                </View>
                <TextInput
                  value={systemColorHex}
                  onChangeText={(value) => {
                    setSystemColorHex(value);
                    if (/^#[0-9a-f]{6}$/i.test(value.trim())) {
                      updateSystemProfile({
                        color: value.trim().toLowerCase(),
                      });
                    }
                  }}
                  onBlur={() => {
                    if (
                      systemColorHex &&
                      !/^#[0-9a-f]{6}$/i.test(systemColorHex.trim())
                    ) {
                      setSystemColorHex('');
                    }
                  }}
                  placeholder={data.systemProfile.color}
                  placeholderTextColor={theme.muted}
                  autoCapitalize="none"
                  maxLength={7}
                  accessibilityLabel="System color hex"
                  style={[
                    styles.formInput,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                />
                {systemColorHex &&
                !/^#[0-9a-f]{6}$/i.test(systemColorHex.trim()) ? (
                  <Text style={styles.errorText}>Use the format #rrggbb</Text>
                ) : null}
              </View>
            </View>
            <SectionTitle theme={theme}>Appearance</SectionTitle>
            <View
              style={[styles.settingsCard, { backgroundColor: theme.surface }]}
            >
              <View style={styles.settingsRow}>
                <View>
                  <Text style={[styles.settingText, { color: theme.text }]}>
                    Theme preset
                  </Text>
                  <Text style={[styles.muted, { color: theme.muted }]}>
                    A starting point — fine-tune below.
                  </Text>
                </View>
                <View style={styles.themePresetWrap}>
                  {THEME_PRESETS.map((preset) => {
                    const selected =
                      data.settings.darkMode === preset.darkMode &&
                      data.settings.accent.toLowerCase() === preset.accent;
                    return (
                      <Pressable
                        key={preset.name}
                        style={[styles.chip, selected && styles.chipActive]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={`Use ${preset.name} theme preset`}
                        onPress={() => {
                          updateSettings({
                            darkMode: preset.darkMode,
                            accent: preset.accent,
                          });
                          setAccentHex('');
                        }}
                      >
                        <Text style={[styles.formText, { color: theme.text }]}>
                          {preset.name} · {preset.darkMode ? 'Dark' : 'Light'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  Dark mode
                </Text>
                <Switch
                  value={data.settings.darkMode}
                  onValueChange={(darkMode) => updateSettings({ darkMode })}
                  trackColor={{ false: '#4a465a', true: data.settings.accent }}
                />
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  High contrast
                </Text>
                <Switch
                  value={data.settings.highContrast === true}
                  onValueChange={(highContrast) =>
                    updateSettings({ highContrast })
                  }
                  trackColor={{ false: '#4a465a', true: data.settings.accent }}
                />
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  Accent color
                </Text>
                <View style={styles.swatches}>
                  {profileColors.map((color) => (
                    <Pressable
                      key={color}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: data.settings.accent === color,
                      }}
                      accessibilityLabel={`Set accent ${color}`}
                      hitSlop={14}
                      onPress={() => {
                        updateSettings({ accent: color });
                        setAccentHex('');
                      }}
                      style={[
                        styles.swatch,
                        { backgroundColor: color },
                        data.settings.accent === color && styles.swatchSelected,
                      ]}
                    />
                  ))}
                </View>
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  Custom accent
                </Text>
                <TextInput
                  value={accentHex}
                  onChangeText={(value) => {
                    setAccentHex(value);
                    if (/^#[0-9a-f]{6}$/i.test(value.trim())) {
                      updateSettings({ accent: value.trim().toLowerCase() });
                    }
                  }}
                  onBlur={() => {
                    if (
                      accentHex &&
                      !/^#[0-9a-f]{6}$/i.test(accentHex.trim())
                    ) {
                      setAccentHex('');
                    }
                  }}
                  placeholder={data.settings.accent}
                  placeholderTextColor={theme.muted}
                  autoCapitalize="none"
                  maxLength={7}
                  accessibilityLabel="Custom accent color hex"
                  style={[
                    styles.formInput,
                    styles.termInput,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                />
              </View>
              {accentHex && !/^#[0-9a-f]{6}$/i.test(accentHex.trim()) ? (
                <Text style={[styles.errorText, { padding: 13 }]}>
                  Use the format #rrggbb
                </Text>
              ) : null}
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  Font size
                </Text>
                <View
                  style={styles.stepperRow}
                  accessibilityRole="adjustable"
                  accessibilityLabel="Font size"
                  accessibilityValue={{
                    min: 12,
                    max: 24,
                    now: data.settings.fontSize || 16,
                    text: `${data.settings.fontSize || 16} pixels`,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Decrease font size"
                    style={styles.stepperButton}
                    onPress={() =>
                      updateSettings({
                        fontSize: Math.max(
                          12,
                          (data.settings.fontSize || 16) - 1,
                        ),
                      })
                    }
                  >
                    <Text style={styles.formText}>−</Text>
                  </Pressable>
                  <Text style={styles.stepperValue}>
                    {data.settings.fontSize || 16}px
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Increase font size"
                    style={styles.stepperButton}
                    onPress={() =>
                      updateSettings({
                        fontSize: Math.min(
                          24,
                          (data.settings.fontSize || 16) + 1,
                        ),
                      })
                    }
                  >
                    <Text style={styles.formText}>+</Text>
                  </Pressable>
                </View>
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  Font family
                </Text>
                <View style={[styles.chipRow, { marginVertical: 0 }]}>
                  {fontChoices.map((choice) => (
                    <Pressable
                      key={choice}
                      style={[
                        styles.chip,
                        data.settings.fontChoice === choice &&
                          styles.chipActive,
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: data.settings.fontChoice === choice,
                      }}
                      accessibilityLabel={`Use font ${choice.split(',')[0]}`}
                      onPress={() => updateSettings({ fontChoice: choice })}
                    >
                      <Text style={[styles.formText, { color: theme.text }]}>
                        {choice.split(',')[0]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  Term for members
                </Text>
                <TextInput
                  value={data.settings.memberTerm ?? 'member'}
                  onChangeText={(value) =>
                    updateSettings({ memberTerm: value.slice(0, 24) })
                  }
                  placeholder="member"
                  placeholderTextColor={theme.muted}
                  autoCapitalize="none"
                  maxLength={24}
                  accessibilityLabel="Term for members"
                  style={[
                    styles.formInput,
                    styles.termInput,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                />
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  Term for your system
                </Text>
                <TextInput
                  value={data.settings.systemTerm ?? 'system'}
                  onChangeText={(value) =>
                    updateSettings({ systemTerm: value.slice(0, 24) })
                  }
                  placeholder="system"
                  placeholderTextColor={theme.muted}
                  autoCapitalize="none"
                  maxLength={24}
                  accessibilityLabel="Term for your system"
                  style={[
                    styles.formInput,
                    styles.termInput,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                />
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  Check-in reminders
                </Text>
                <Switch
                  value={data.settings.checkInReminders === true}
                  onValueChange={(checkInReminders) =>
                    updateSettings({ checkInReminders })
                  }
                  trackColor={{ false: '#4a465a', true: data.settings.accent }}
                />
              </View>
              {data.settings.checkInReminders ? (
                <View style={styles.settingsRow}>
                  <Text style={[styles.settingText, { color: theme.text }]}>
                    Remind every
                  </Text>
                  <View style={styles.chipRow}>
                    {[6, 12, 24, 48, 168].map((hours) => (
                      <Pressable
                        key={hours}
                        style={[
                          styles.chip,
                          data.settings.checkInIntervalHours === hours &&
                            styles.chipActive,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected:
                            data.settings.checkInIntervalHours === hours,
                        }}
                        accessibilityLabel={`Remind every ${hours >= 48 ? `${hours / 24} days` : `${hours} hours`}`}
                        onPress={() =>
                          updateSettings({ checkInIntervalHours: hours })
                        }
                      >
                        <Text style={[styles.formText, { color: theme.text }]}>
                          {hours >= 48 ? `${hours / 24}d` : `${hours}h`}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
            <SectionTitle theme={theme}>
              Archived members · {data.archivedMembers.length}
            </SectionTitle>
            <View
              style={[styles.settingsCard, { backgroundColor: theme.surface }]}
            >
              {data.archivedMembers.length === 0 ? (
                <Text
                  style={[styles.muted, { color: theme.muted, padding: 13 }]}
                >
                  No archived members.
                </Text>
              ) : (
                data.archivedMembers.map((member) => (
                  <View key={member.id} style={styles.recoveryRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.memberName, { color: theme.text }]}>
                        {member.name}
                      </Text>
                      <Text style={[styles.muted, { color: theme.muted }]}>
                        {member.archivedAt
                          ? `archived ${formatDate(member.archivedAt)}`
                          : 'archived'}
                      </Text>
                    </View>
                    <Pressable
                      style={styles.bareAction}
                      accessibilityRole="button"
                      accessibilityLabel={`Restore ${member.name}`}
                      onPress={() => {
                        pushAndSet((current) =>
                          applyRestoreArchivedMember(current, member.id),
                        );
                        showNotice('Member restored.');
                      }}
                    >
                      <Text
                        style={[styles.purpleText, { color: theme.purpleText }]}
                      >
                        Restore
                      </Text>
                    </Pressable>
                    <Pressable
                      style={styles.bareAction}
                      accessibilityRole="button"
                      accessibilityLabel={`Permanently delete ${member.name}`}
                      onPress={() =>
                        Alert.alert(
                          'Permanently delete?',
                          `Permanently delete ${member.name} and their logs and journal entries?`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Delete permanently',
                              style: 'destructive',
                              onPress: () => {
                                pushAndSet((current) =>
                                  permanentlyDeleteMember(current, member.id),
                                );
                                showNotice(
                                  'Archived member permanently deleted.',
                                );
                              },
                            },
                          ],
                        )
                      }
                    >
                      <Text style={styles.dangerText}>Delete permanently</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </View>
            <SectionTitle theme={theme}>
              Recently deleted · {deletedMembers.length}
            </SectionTitle>
            <View
              style={[styles.settingsCard, { backgroundColor: theme.surface }]}
            >
              {deletedMembers.length === 0 ? (
                <Text
                  style={[styles.muted, { color: theme.muted, padding: 13 }]}
                >
                  No recently deleted members.
                </Text>
              ) : (
                deletedMembers.map((member) => (
                  <View key={member.id} style={styles.recoveryRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.memberName, { color: theme.text }]}>
                        {member.name}
                      </Text>
                      <Text style={[styles.muted, { color: theme.muted }]}>
                        {member.deletedAt
                          ? `deleted ${formatDate(member.deletedAt)} · ${formatTime(member.deletedAt)}`
                          : 'deleted'}
                      </Text>
                    </View>
                    <Pressable
                      style={styles.bareAction}
                      accessibilityRole="button"
                      accessibilityLabel={`Restore ${member.name}`}
                      onPress={() => {
                        pushAndSet((current) =>
                          restoreDeletedMember(current, member.id),
                        );
                        showNotice('Member restored from recently deleted.');
                      }}
                    >
                      <Text
                        style={[styles.purpleText, { color: theme.purpleText }]}
                      >
                        Restore
                      </Text>
                    </Pressable>
                    <Pressable
                      style={styles.bareAction}
                      accessibilityRole="button"
                      accessibilityLabel={`Permanently delete ${member.name}`}
                      onPress={() =>
                        Alert.alert(
                          'Permanently delete?',
                          `Permanently delete ${member.name} and their logs and journal entries?`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Delete permanently',
                              style: 'destructive',
                              onPress: () => {
                                pushAndSet((current) =>
                                  permanentlyDeleteMember(current, member.id),
                                );
                                showNotice('Member permanently deleted.');
                              },
                            },
                          ],
                        )
                      }
                    >
                      <Text style={styles.dangerText}>Delete permanently</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </View>
            <SectionTitle theme={theme}>Data</SectionTitle>
            <View
              style={[styles.settingsCard, { backgroundColor: theme.surface }]}
            >
              {undoCount > 0 ? (
                <Pressable
                  style={styles.settingAction}
                  accessibilityRole="button"
                  accessibilityLabel="Undo last change"
                  accessibilityHint="Reverts the most recent change"
                  onPress={undoLast}
                >
                  <Text style={[styles.settingText, { color: theme.text }]}>
                    Undo last change
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                style={styles.settingAction}
                accessibilityRole="button"
                accessibilityLabel="Export backup"
                accessibilityHint="Saves a backup file you can share or keep"
                onPress={exportData}
              >
                <Text style={[styles.settingText, { color: theme.text }]}>
                  Export backup
                </Text>
              </Pressable>
              <Pressable
                style={styles.settingAction}
                accessibilityRole="button"
                accessibilityLabel="Import backup"
                accessibilityHint="Restores data from a backup file"
                onPress={importData}
              >
                <Text style={[styles.settingText, { color: theme.text }]}>
                  Import backup or Simply Plural export
                </Text>
              </Pressable>
              <Text style={[styles.muted, { color: theme.muted }]}>
                {lastBackupAt
                  ? `Last backup: ${new Date(lastBackupAt).toLocaleDateString()} · ${new Date(lastBackupAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
                  : 'Last backup: never'}
              </Text>
              <Text style={[styles.settingText, { color: theme.text }]}>
                App lock · {appLock ? 'PIN on' : 'PIN off'}
              </Text>
              <Text style={[styles.muted, { color: theme.muted }]}>
                Require a PIN on launch. Data itself stays unencrypted on this
                device — device lock and filesystem protections apply.
              </Text>
              {appLock ? (
                <>
                  <TextInput
                    value={lockCurrentPin}
                    onChangeText={setLockCurrentPin}
                    keyboardType="number-pad"
                    secureTextEntry
                    placeholder="Current PIN to remove lock"
                    placeholderTextColor={theme.muted}
                    style={styles.formInput}
                    accessibilityLabel="Current PIN"
                  />
                  <Pressable
                    style={styles.settingAction}
                    accessibilityRole="button"
                    accessibilityLabel="Remove PIN"
                    onPress={async () => {
                      setLockError('');
                      setLockNotice('');
                      if (verifyAppPin(lockCurrentPin)) {
                        await clearAppPin();
                        setLockCurrentPin('');
                        setLockNotice('App lock removed.');
                      } else {
                        setLockError('Incorrect PIN.');
                      }
                    }}
                  >
                    <Text style={[styles.settingText, { color: theme.text }]}>
                      Remove PIN
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.settingAction}
                    accessibilityRole="button"
                    accessibilityLabel="Lock now"
                    onPress={() => setLocked(true)}
                  >
                    <Text style={[styles.settingText, { color: theme.text }]}>
                      Lock now
                    </Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <TextInput
                    value={lockPin}
                    onChangeText={setLockPin}
                    keyboardType="number-pad"
                    secureTextEntry
                    placeholder="New PIN (4–12 digits)"
                    placeholderTextColor={theme.muted}
                    style={styles.formInput}
                    accessibilityLabel="New PIN"
                  />
                  <TextInput
                    value={lockPinConfirm}
                    onChangeText={setLockPinConfirm}
                    keyboardType="number-pad"
                    secureTextEntry
                    placeholder="Confirm PIN"
                    placeholderTextColor={theme.muted}
                    style={styles.formInput}
                    accessibilityLabel="Confirm PIN"
                    onSubmitEditing={async () => {
                      setLockError('');
                      setLockNotice('');
                      if (!/^\d{4,12}$/.test(lockPin)) {
                        setLockError('Enter a PIN of 4 to 12 digits.');
                      } else if (lockPin !== lockPinConfirm) {
                        setLockError('PINs do not match.');
                      } else {
                        await setAppPin(lockPin);
                        setLockPin('');
                        setLockPinConfirm('');
                        setLockNotice(
                          'App lock is on. Stellarlink will ask for this PIN on launch.',
                        );
                      }
                    }}
                  />
                  <Pressable
                    style={styles.settingAction}
                    accessibilityRole="button"
                    accessibilityLabel="Turn on app lock"
                    onPress={async () => {
                      setLockError('');
                      setLockNotice('');
                      if (!/^\d{4,12}$/.test(lockPin)) {
                        setLockError('Enter a PIN of 4 to 12 digits.');
                      } else if (lockPin !== lockPinConfirm) {
                        setLockError('PINs do not match.');
                      } else {
                        await setAppPin(lockPin);
                        setLockPin('');
                        setLockPinConfirm('');
                        setLockNotice(
                          'App lock is on. Stellarlink will ask for this PIN on launch.',
                        );
                      }
                    }}
                  >
                    <Text style={[styles.settingText, { color: theme.text }]}>
                      Turn on app lock
                    </Text>
                  </Pressable>
                </>
              )}
              {lockError ? (
                <Text style={[styles.errorText, { color: theme.dangerText }]}>
                  {lockError}
                </Text>
              ) : null}
              {lockNotice ? (
                <Text style={[styles.muted, { color: theme.muted }]}>
                  {lockNotice}
                </Text>
              ) : null}
            </View>
            <SectionTitle theme={theme}>Danger zone</SectionTitle>
            <View
              style={[
                styles.settingsCard,
                styles.dangerCard,
                { backgroundColor: theme.surface },
              ]}
            >
              <Pressable
                style={styles.settingAction}
                accessibilityRole="button"
                accessibilityLabel="Clear local data"
                accessibilityHint="Deletes all local data on this device"
                onPress={clearData}
              >
                <Text style={styles.dangerText}>Clear local data</Text>
              </Pressable>
            </View>
            <SectionTitle theme={theme}>About</SectionTitle>
            <View
              style={[
                styles.settingsCard,
                styles.aboutCard,
                { backgroundColor: theme.surface },
              ]}
            >
              <Text style={[styles.settingText, { color: theme.text }]}>
                Stellarlink · version 1.0
              </Text>
              <Text style={[styles.muted, { color: theme.muted }]}>
                Offline by design. No accounts. No cloud. No analytics. Sync
                with other apps (such as PluralKit) is intentionally not
                included.
              </Text>
            </View>
            <Pressable
              onPress={() => {
                navigate('home');
                setTutorialStep(0);
              }}
              style={styles.textButton}
            >
              <Text style={[styles.purpleText, { color: theme.purpleText }]}>
                Take the quick tour →
              </Text>
            </Pressable>
            <Text style={[styles.privacyNote, { color: theme.muted }]}>
              Data stays on this device and is not app-encrypted. Protect your
              device with its screen lock.
            </Text>
          </>
        )}
      </ScrollView>

      {frontOverview.ongoing.length > 0 && (
        <View
          style={[
            styles.frontBar,
            { backgroundColor: theme.surface, borderTopColor: theme.border },
          ]}
        >
          <View style={styles.frontBarRow}>
            <Text style={[styles.muted, { color: theme.muted }]}>
              Fronting now
            </Text>
            {frontOverview.ongoing.map((entry) => (
              <View key={entry.memberId} style={styles.frontBarChip}>
                <Text style={[styles.formText, { color: theme.text }]}>
                  {entry.member.name}
                  {entry.memberId === getPrimaryFronterId(data) &&
                  frontOverview.ongoing.length > 1
                    ? ' · primary'
                    : ''}
                </Text>
                <Pressable
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Stop ${entry.member.name} fronting`}
                  onPress={() =>
                    applyFrontingChange(
                      removeFront(data, entry.memberId),
                      `${entry.member.name} is no longer fronting.`,
                    )
                  }
                >
                  <Text
                    style={[
                      styles.purpleText,
                      { color: theme.dangerText || '#df8d9f' },
                    ]}
                  >
                    Stop
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
          {data.members.some(
            (member) =>
              !member.deletedAt && !data.frontingMemberIds.includes(member.id),
          ) && (
            <View style={styles.frontBarRow}>
              <Text style={[styles.muted, { color: theme.muted }]}>
                Switch to
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.frontBarChips}
              >
                {data.members
                  .filter(
                    (member) =>
                      !member.deletedAt &&
                      !data.frontingMemberIds.includes(member.id),
                  )
                  .map((member) => (
                    <Pressable
                      key={member.id}
                      style={styles.chip}
                      accessibilityRole="button"
                      accessibilityLabel={`Switch fronting to ${member.name}`}
                      onPress={() => switchToFront(member.id)}
                    >
                      <Text style={[styles.formText, { color: theme.text }]}>
                        {member.symbol} {member.name}
                      </Text>
                    </Pressable>
                  ))}
              </ScrollView>
            </View>
          )}
        </View>
      )}

      <View
        style={[
          styles.bottomNav,
          { backgroundColor: theme.background, borderTopColor: theme.border },
        ]}
      >
        {tabs.map(([id, icon, label]) => (
          <Pressable
            key={id}
            style={styles.tab}
            onPress={() => navigate(id)}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{
              selected:
                screen === id ||
                (screen === 'member' && id === 'members') ||
                (screen === 'journal-detail' && id === 'journal') ||
                (screen === 'journal-detail' && id === 'journal'),
            }}
          >
            <Text
              style={[
                styles.tabIcon,
                screen === id ||
                (screen === 'member' && id === 'members') ||
                (screen === 'journal-detail' && id === 'journal')
                  ? { color: theme.purpleText }
                  : { color: theme.muted },
              ]}
            >
              {icon}
            </Text>
            <Text
              style={[
                styles.tabLabel,
                screen === id ||
                (screen === 'member' && id === 'members') ||
                (screen === 'journal-detail' && id === 'journal')
                  ? { color: theme.purpleText, fontWeight: '700' }
                  : { color: theme.muted },
              ]}
            >
              {label}
            </Text>
            <View
              style={[
                styles.tabIndicator,
                screen === id ||
                (screen === 'member' && id === 'members') ||
                (screen === 'journal-detail' && id === 'journal')
                  ? { backgroundColor: theme.purpleText }
                  : null,
              ]}
            />
          </Pressable>
        ))}
      </View>

      <EntryModal
        visible={Boolean(modal)}
        type={modal}
        members={data.members}
        selectedMember={selectedMember}
        selectedMemberId={selectedMemberId}
        journalMemberId={journalDefaultMemberId}
        frontingMemberIds={data.frontingMemberIds}
        allTags={allTags}
        initialJournal={
          editingJournalId
            ? (data.journals.find((j) => j.id === editingJournalId) ?? null)
            : null
        }
        onClose={() => {
          setModal(null);
          setEditingJournalId(null);
          setJournalDefaultMemberId(null);
        }}
        onSaveJournal={saveJournal}
        onSaveMember={saveMember}
        onSaveProfile={saveProfile}
      />
      <FrontModal
        visible={Boolean(frontModal)}
        mode={frontModal?.mode ?? 'live'}
        members={data.members}
        frontingMemberIds={data.frontingMemberIds}
        selectedMemberId={selectedMemberId}
        initialEntry={frontModal?.entry ?? null}
        onClose={() => setFrontModal(null)}
        onSave={saveFrontEntry}
        onSplit={splitFrontEntryById}
      />
      <RecolorModal
        visible={Boolean(recolorMemberId)}
        member={
          recolorMemberId ? (memberById.get(recolorMemberId) ?? null) : null
        }
        onClose={() => setRecolorMemberId(null)}
        onApply={applyMemberColor}
      />
      {onboardingStep !== null && (
        <OnboardingModal
          step={onboardingStep}
          members={data.members}
          systemName={data.systemProfile.name}
          onClose={() => setOnboardingStep(null)}
          onNext={() =>
            setOnboardingStep((current) =>
              current === null || current >= 2 ? null : current + 1,
            )
          }
          onSaveName={(name) => updateSystemProfile({ name })}
          onAddMember={addMemberFromOnboarding}
          onSetFronting={setFrontingFromOnboarding}
        />
      )}
      {tutorialStep !== null && (
        <TutorialModal
          step={tutorialStep}
          onNext={advanceTutorial}
          onSkip={finishTutorial}
          onAddMember={() => {
            finishTutorial();
            navigate('members');
            setModal('member');
          }}
        />
      )}
    </View>
  );
}

function SkeletonLoader() {
  return (
    <View style={styles.skeletonScreen}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.skeletonBlock, styles.skeletonTitle]} />
      <View style={[styles.skeletonBlock, styles.skeletonOverview]} />
      <View style={styles.skeletonActions}>
        <View style={[styles.skeletonBlock, styles.skeletonAction]} />
        <View style={[styles.skeletonBlock, styles.skeletonAction]} />
        <View style={[styles.skeletonBlock, styles.skeletonAction]} />
      </View>
      <View style={[styles.skeletonBlock, styles.skeletonRow]} />
      <View style={[styles.skeletonBlock, styles.skeletonRow]} />
      <View style={[styles.skeletonBlock, styles.skeletonRow]} />
    </View>
  );
}

function TutorialModal({ step, onNext, onSkip, onAddMember }) {
  const currentStep = tutorialSteps[step];
  const reducedMotion = useReducedMotion();
  return (
    <Modal
      visible
      transparent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={onSkip}
    >
      <View style={styles.tutorialBackdrop}>
        <View style={styles.tutorialCard}>
          <View style={styles.tutorialProgress}>
            {tutorialSteps.map((item, index) => (
              <View
                key={item.title}
                style={[
                  styles.tutorialSegment,
                  index <= step && styles.tutorialSegmentActive,
                ]}
              />
            ))}
          </View>
          <Text style={styles.muted}>
            {step + 1} of {tutorialSteps.length}
          </Text>
          <Text style={styles.tutorialTitle}>{currentStep.title}</Text>
          <Text style={styles.tutorialCopy}>{currentStep.text}</Text>
          {step === 1 && onAddMember ? (
            <ActionButton
              style={styles.primaryButton}
              onPress={onAddMember}
              textColor="#fff"
            >
              Add your first member
            </ActionButton>
          ) : null}
          <View style={styles.tutorialActions}>
            <Pressable onPress={onSkip} style={styles.textButton}>
              <Text style={styles.purpleText}>Skip tour</Text>
            </Pressable>
            <ActionButton
              style={styles.primaryButton}
              onPress={onNext}
              textColor="#fff"
            >
              {step === tutorialSteps.length - 1 ? 'Finish' : 'Next'}
            </ActionButton>
          </View>
        </View>
      </View>
    </Modal>
  );
}

async function pickAvatarImage() {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      'Photo access was denied. Allow it in system Settings, or paste an image link instead.',
    );
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.5,
    base64: true,
  });
  if (result.canceled || !result.assets?.[0]?.base64) return null;
  const asset = result.assets[0];
  const mime = asset.mimeType || 'image/jpeg';
  const dataUrl = `data:${mime};base64,${asset.base64}`;
  if (dataUrl.length > MAX_AVATAR_DATA_LENGTH) {
    throw new Error(
      'That image is too large. Try a smaller or more compressed one.',
    );
  }
  return dataUrl;
}

function renderMarkdownInline(segments, theme) {
  return segments.map((segment, index) => {
    const style = [
      segment.bold && styles.markdownBold,
      segment.italic && styles.markdownItalic,
      segment.code && styles.markdownCode,
      segment.href && styles.markdownLink,
      segment.href && { color: theme.purpleText },
    ];
    return (
      <Text
        key={index}
        style={style}
        accessibilityRole={segment.href ? 'link' : undefined}
        onPress={segment.href ? () => Linking.openURL(segment.href) : undefined}
      >
        {segment.text}
      </Text>
    );
  });
}

function JournalMarkdown({ text, theme = palette }) {
  const blocks = parseJournalMarkdown(text);
  return (
    <View>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <Text
              key={index}
              style={[
                styles.markdownHeading,
                block.level <= 2 && styles.markdownHeadingLarge,
                { color: theme.text },
              ]}
            >
              {renderMarkdownInline(block.segments, theme)}
            </Text>
          );
        }
        if (block.type === 'list') {
          return (
            <View key={index} style={styles.markdownList}>
              {block.items.map((item, itemIndex) => (
                <Text
                  key={itemIndex}
                  style={[styles.markdownListItem, { color: theme.muted }]}
                >
                  {'• '}
                  {renderMarkdownInline(item, theme)}
                </Text>
              ))}
            </View>
          );
        }
        return (
          <Text
            key={index}
            style={[styles.markdownParagraph, { color: theme.muted }]}
          >
            {renderMarkdownInline(block.segments, theme)}
          </Text>
        );
      })}
    </View>
  );
}

function LogCard({
  log,
  member,
  authors,
  onPress,
  onTagPress,
  detailed = false,
  theme = palette,
}) {
  if (!member) return null;
  const authorList = authors?.length ? authors : [member];
  const heading =
    log.title || authorList.map((author) => author.name).join(', ');
  const preview = log.notes
    ? log.notes
        .replace(/\*\*/g, '')
        .replace(/`/g, '')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^[-*]\s+/gm, '')
        .trim()
    : '';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${heading}: ${preview || 'journal entry'}`}
      style={[styles.logCard, detailed && styles.logCardDetailed]}
    >
      <Avatar member={member} />
      <View style={styles.logCopy}>
        {detailed && (
          <Text style={[styles.logDate, { color: theme.muted }]}>
            {formatDate(log.timestamp)} · {formatTime(log.timestamp)}
          </Text>
        )}
        <Text style={[styles.memberName, { color: theme.text }]}>
          {heading}
        </Text>
        {log.title ? (
          <Text style={[styles.muted, { color: theme.muted }]}>
            by {authorList.map((author) => author.name).join(', ')}
          </Text>
        ) : null}
        <Text
          numberOfLines={1}
          style={[styles.logNote, { color: theme.muted }]}
        >
          {preview || '(no notes)'}
        </Text>
        {detailed && log.tags.length > 0 && (
          <View style={styles.tagRowWrap}>
            {log.tags.map((tag) => (
              <Pressable
                key={tag}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Filter journal by tag ${tag}`}
                onPress={() => onTagPress?.(tag)}
              >
                <Text style={[styles.logTags, { color: theme.purpleText }]}>
                  #{tag}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
      {!detailed && (
        <Text style={[styles.logTime, { color: theme.muted }]}>
          {log.tags.includes('front') ? 'fronted' : 'logged'} ·{' '}
          {formatTime(log.timestamp)}
        </Text>
      )}
      {!detailed && (
        <Text style={[styles.chevron, { color: theme.purpleText }]}>›</Text>
      )}
    </Pressable>
  );
}

function EmptyState({ title, message, action, onPress, theme = palette }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStar}>✦</Text>
      <Text style={[styles.memberName, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.muted, { color: theme.muted }]}>{message}</Text>
      {action ? (
        <Pressable onPress={onPress} style={styles.textButton}>
          <Text style={[styles.purpleText, { color: theme.purpleText }]}>
            {action} →
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function RecolorModal({ visible, member, onClose, onApply }) {
  const reducedMotion = useReducedMotion();
  const [hex, setHex] = useState('#895bfa');
  useEffect(() => {
    if (visible && member) setHex(member.color);
  }, [visible, member]);
  if (!member) return null;
  const valid = /^#[0-9a-f]{6}$/i.test(hex.trim());
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <View style={styles.modalCard}>
          <Header
            title={`Color — ${member.name}`}
            action={
              <ActionButton
                style={styles.closeButton}
                accessibilityLabel="Close"
                onPress={onClose}
              >
                ×
              </ActionButton>
            }
          />
          <ScrollView
            contentContainerStyle={styles.modalBodyScroll}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.formLabel}>Presets</Text>
            <View style={styles.recolorSwatches}>
              {profileColors.map((preset) => (
                <Pressable
                  key={preset}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: member.color.toLowerCase() === preset,
                  }}
                  accessibilityLabel={`Use color ${preset}`}
                  hitSlop={6}
                  onPress={() => onApply(member, preset)}
                  style={[
                    styles.recolorSwatch,
                    { backgroundColor: preset },
                    member.color.toLowerCase() === preset &&
                      styles.swatchSelected,
                  ]}
                />
              ))}
            </View>
            <Text style={styles.formLabel}>Custom hex</Text>
            <View style={styles.recolorCustomRow}>
              <View
                style={[
                  styles.recolorPreview,
                  { backgroundColor: valid ? hex : member.color },
                ]}
              />
              <TextInput
                value={hex}
                onChangeText={setHex}
                placeholder="#895bfa"
                placeholderTextColor={palette.muted}
                autoCapitalize="none"
                maxLength={7}
                accessibilityLabel={`Custom color hex for ${member.name}`}
                style={[
                  styles.formInput,
                  styles.recolorHexInput,
                  !valid && styles.inputInvalid,
                ]}
              />
            </View>
            {!valid && (
              <Text style={styles.errorText}>Use the format #rrggbb</Text>
            )}
          </ScrollView>
          <View style={styles.modalFooter}>
            <ActionButton
              style={[styles.primaryButton, !valid && styles.disabledButton]}
              disabled={!valid}
              accessibilityLabel={`Apply color to ${member.name}`}
              onPress={() => onApply(member, hex.trim().toLowerCase())}
            >
              Apply color
            </ActionButton>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function OnboardingModal({
  step,
  members,
  systemName,
  onClose,
  onNext,
  onSaveName,
  onAddMember,
  onSetFronting,
}) {
  const reducedMotion = useReducedMotion();
  const [name, setName] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('');
  const [frontingIds, setFrontingIds] = useState(() => new Set());
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (step === 0) setName(systemName ?? '');
    if (step === 1) {
      setMemberName('');
      setMemberRole('');
    }
    if (step === 2) setFrontingIds(new Set());
  }, [step, systemName]);

  const titles = [
    'Name your system',
    'Add your first member',
    'Who is fronting?',
  ];
  const activeMembers = members.filter((member) => !member.deletedAt);

  function toggleFronting(id) {
    setFrontingIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <Modal
      visible
      transparent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <View style={styles.modalCard}>
          <Header
            title={titles[step] ?? 'Welcome'}
            action={
              <ActionButton
                style={styles.closeButton}
                accessibilityLabel="Skip onboarding"
                onPress={onClose}
              >
                ×
              </ActionButton>
            }
          />
          <ScrollView
            contentContainerStyle={styles.modalBodyScroll}
            keyboardShouldPersistTaps="handled"
          >
            {step === 0 && (
              <>
                <Text style={[styles.muted, { color: palette.muted }]}>
                  Give your system a name (optional). You can change everything
                  later in Settings.
                </Text>
                <Text style={styles.formLabel}>System name</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. The Aurora System"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                  accessibilityLabel="System name"
                />
              </>
            )}
            {step === 1 && (
              <>
                <Text style={[styles.muted, { color: palette.muted }]}>
                  Add the first member of your system. You can add more anytime.
                </Text>
                <Text style={styles.formLabel}>Name</Text>
                <TextInput
                  value={memberName}
                  onChangeText={setMemberName}
                  placeholder="member name"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                  accessibilityLabel="First member name"
                />
                <Text style={styles.formLabel}>Role · optional</Text>
                <TextInput
                  value={memberRole}
                  onChangeText={setMemberRole}
                  placeholder="e.g. protector"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                  accessibilityLabel="First member role"
                />
              </>
            )}
            {step === 2 && (
              <>
                <Text style={[styles.muted, { color: palette.muted }]}>
                  Pick who is fronting right now — one or more. You can change
                  this anytime.
                </Text>
                {activeMembers.length === 0 ? (
                  <Text style={[styles.muted, { color: palette.muted }]}>
                    Add a member first from the Members tab.
                  </Text>
                ) : (
                  <View style={styles.memberChoices}>
                    {activeMembers.map((member) => (
                      <Pressable
                        key={member.id}
                        accessibilityRole="switch"
                        accessibilityState={{
                          checked: frontingIds.has(member.id),
                        }}
                        accessibilityLabel={`${member.name} fronting`}
                        onPress={() => toggleFronting(member.id)}
                        style={[
                          styles.memberChoice,
                          frontingIds.has(member.id) &&
                            styles.memberChoiceSelected,
                        ]}
                      >
                        <Text style={styles.formText}>
                          {member.symbol} {member.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </>
            )}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </ScrollView>
          <View style={styles.modalFooter}>
            <Pressable
              style={styles.textButton}
              accessibilityRole="button"
              accessibilityLabel="Skip this step"
              onPress={step === 2 ? onClose : onNext}
            >
              <Text style={[styles.purpleText, { color: palette.muted }]}>
                Skip
              </Text>
            </Pressable>
            <ActionButton
              style={styles.primaryButton}
              accessibilityLabel={
                step === 0
                  ? 'Continue'
                  : step === 1
                    ? 'Add member and continue'
                    : 'Done setting up'
              }
              onPress={() => {
                if (step === 0) {
                  if (name.trim()) onSaveName(name.trim());
                  onNext();
                } else if (step === 1) {
                  if (!memberName.trim()) {
                    setError('Enter a name for this member.');
                    return;
                  }
                  onAddMember(memberName.trim(), memberRole.trim());
                  onNext();
                } else {
                  onSetFronting([...frontingIds]);
                  onClose();
                }
              }}
            >
              {step === 0 ? 'Continue' : step === 1 ? 'Add member' : 'Done'}
            </ActionButton>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function FrontModal({
  visible,
  mode: initialMode = 'live',
  members,
  frontingMemberIds = [],
  selectedMemberId,
  initialEntry,
  onClose,
  onSave,
  onSplit,
}) {
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState(initialMode);
  const [selectedIds, setSelectedIds] = useState([]);
  const [startedAt, setStartedAt] = useState('');
  const [endedAt, setEndedAt] = useState('');
  const [note, setNote] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [approximate, setApproximate] = useState(false);
  const [splitAt, setSplitAt] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setMode(initialMode);
    setSelectedIds(
      initialMode === 'edit'
        ? [...(initialEntry?.memberIds ?? [])]
        : initialMode === 'live'
          ? [...frontingMemberIds]
          : selectedMemberId
            ? [selectedMemberId]
            : [],
    );
    setStartedAt(toLocalInputValue(initialEntry?.startedAt));
    setEndedAt(toLocalInputValue(initialEntry?.endedAt));
    setNote(initialEntry?.note ?? '');
    setTagsText((initialEntry?.tags ?? []).join(', '));
    setApproximate(initialEntry?.approximate === true);
    setSplitAt('');
    setError('');
  }, [visible, initialMode, initialEntry, frontingMemberIds, selectedMemberId]);

  const activeMembers = members.filter((member) => !member.deletedAt);
  const isEdit = initialMode === 'edit';
  const title = isEdit
    ? 'Edit front entry'
    : mode === 'live'
      ? 'Start fronting'
      : 'Add past session';

  function toggleMember(id) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function submit() {
    setError('');
    try {
      if (selectedIds.length === 0) {
        setError('Choose at least one member.');
        return;
      }
      const startIso = startedAt ? fromLocalInputValue(startedAt) : undefined;
      const endIso = endedAt ? fromLocalInputValue(endedAt) : '';
      if (
        (startedAt && Number.isNaN(Date.parse(startIso))) ||
        (endedAt && Number.isNaN(Date.parse(endIso)))
      ) {
        setError('Enter times like 2026-01-15T09:30.');
        return;
      }
      if (endIso && startIso && Date.parse(endIso) < Date.parse(startIso)) {
        setError('End time must be after start time.');
        return;
      }
      const meta = { note, tags: tagsText.split(','), approximate };
      if (isEdit && initialEntry) {
        onSave(
          selectedIds,
          startIso ?? initialEntry.startedAt,
          endIso,
          initialEntry.sessionIds[0],
          meta,
        );
      } else if (mode === 'live') {
        onSave(selectedIds, startIso, '', null, meta);
      } else {
        onSave(
          selectedIds,
          startIso,
          endIso || new Date().toISOString(),
          null,
          meta,
        );
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Could not save. Please try again.',
      );
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <View style={styles.modalCard}>
          <Header
            title={title}
            action={
              <ActionButton
                style={styles.closeButton}
                accessibilityLabel="Close"
                onPress={onClose}
              >
                ×
              </ActionButton>
            }
          />
          <ScrollView
            contentContainerStyle={styles.modalBodyScroll}
            keyboardShouldPersistTaps="handled"
          >
            {activeMembers.length === 0 ? (
              <Text style={styles.muted}>
                Add a member first, then you can log fronting.
              </Text>
            ) : (
              <>
                {!isEdit && (
                  <>
                    <Text style={styles.formLabel}>Session type</Text>
                    <View style={styles.memberChoices}>
                      {[
                        ['live', 'Fronting now'],
                        ['past', 'Past session'],
                      ].map(([value, label]) => (
                        <Pressable
                          key={value}
                          accessibilityRole="button"
                          accessibilityState={{ selected: mode === value }}
                          accessibilityLabel={label}
                          onPress={() => setMode(value)}
                          style={[
                            styles.memberChoice,
                            mode === value && styles.memberChoiceSelected,
                          ]}
                        >
                          <Text style={styles.formText}>{label}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </>
                )}
                <Text style={styles.formLabel}>Members</Text>
                <Text style={[styles.muted, { color: palette.muted }]}>
                  Choose one or more members.
                </Text>
                <View style={styles.memberChoices}>
                  {activeMembers.map((member) => (
                    <Pressable
                      key={member.id}
                      accessibilityRole="switch"
                      accessibilityState={{
                        checked: selectedIds.includes(member.id),
                      }}
                      accessibilityLabel={`${member.name} fronting`}
                      onPress={() => toggleMember(member.id)}
                      style={[
                        styles.memberChoice,
                        selectedIds.includes(member.id) &&
                          styles.memberChoiceSelected,
                      ]}
                    >
                      <Text style={styles.formText}>
                        {member.symbol} {member.name}
                        {frontingMemberIds.includes(member.id)
                          ? ' (fronting)'
                          : ''}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.formLabel}>
                  Started · local, e.g. 2026-01-15T09:30
                </Text>
                <TextInput
                  value={startedAt}
                  onChangeText={setStartedAt}
                  placeholder="2026-01-15T09:30"
                  placeholderTextColor={palette.muted}
                  autoCapitalize="none"
                  style={styles.formInput}
                  accessibilityLabel="Session start date and time"
                />
                {mode === 'live' && !isEdit && !startedAt && (
                  <Text style={[styles.muted, { color: palette.muted }]}>
                    Leave empty to start now.
                  </Text>
                )}
                {(mode === 'past' || isEdit) && (
                  <>
                    <Text style={styles.formLabel}>
                      Ended · local, e.g. 2026-01-15T17:30
                    </Text>
                    <TextInput
                      value={endedAt}
                      onChangeText={setEndedAt}
                      placeholder="2026-01-15T17:30"
                      placeholderTextColor={palette.muted}
                      autoCapitalize="none"
                      style={styles.formInput}
                      accessibilityLabel="Session end date and time"
                    />
                    <Text style={[styles.muted, { color: palette.muted }]}>
                      {isEdit
                        ? 'Leave empty if still fronting.'
                        : 'Leave empty to end now.'}
                    </Text>
                  </>
                )}
                {(mode === 'past' || isEdit) && (
                  <View style={styles.approximateRow}>
                    <Text style={styles.formLabel}>Times are approximate</Text>
                    <Switch
                      value={approximate}
                      onValueChange={setApproximate}
                      trackColor={{
                        false: '#4a465a',
                        true: palette.accent,
                      }}
                      accessibilityLabel="Times are approximate"
                    />
                  </View>
                )}
                {isEdit && onSplit ? (
                  <>
                    <Text style={styles.formLabel}>Split this session at</Text>
                    <TextInput
                      value={splitAt}
                      onChangeText={setSplitAt}
                      placeholder="2026-01-15T09:30"
                      placeholderTextColor={palette.muted}
                      style={styles.formInput}
                      accessibilityLabel="Split session at"
                    />
                    <Text style={[styles.muted, { color: palette.muted }]}>
                      Ends this session at that time and starts a new one for
                      the same member(s).
                    </Text>
                    <Pressable
                      style={styles.chip}
                      accessibilityRole="button"
                      accessibilityLabel="Split session"
                      disabled={!splitAt}
                      onPress={() => {
                        try {
                          onSplit(
                            initialEntry.id,
                            splitAt ? fromLocalInputValue(splitAt) : undefined,
                          );
                        } catch (splitError) {
                          setError(
                            splitError instanceof Error
                              ? splitError.message
                              : 'Could not split session.',
                          );
                        }
                      }}
                    >
                      <Text style={styles.formText}>Split session</Text>
                    </Pressable>
                  </>
                ) : null}
                <Text style={styles.formLabel}>Note · optional</Text>
                <TextInput
                  multiline
                  value={note}
                  onChangeText={setNote}
                  maxLength={280}
                  placeholder="Anything to remember about this session?"
                  placeholderTextColor={palette.muted}
                  style={[styles.formInput, styles.formTextarea]}
                  accessibilityLabel="Session note"
                />
                <Text style={styles.formLabel}>
                  Session tags · comma separated
                </Text>
                <TextInput
                  value={tagsText}
                  onChangeText={setTagsText}
                  placeholder="e.g. school, outing"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                  accessibilityLabel="Session tags"
                />
                {error ? <Text style={styles.errorText}>{error}</Text> : null}
              </>
            )}
          </ScrollView>
          <View style={styles.modalFooter}>
            <ActionButton
              style={styles.primaryButton}
              accessibilityLabel={
                isEdit
                  ? 'Save changes'
                  : mode === 'live'
                    ? 'Start fronting'
                    : 'Add past session'
              }
              onPress={submit}
            >
              {isEdit
                ? 'Save changes'
                : mode === 'live'
                  ? 'Start fronting'
                  : 'Add past session'}
            </ActionButton>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function EntryModal({
  visible,
  type,
  members,
  selectedMember,
  selectedMemberId,
  journalMemberId = null,
  frontingMemberIds = [],
  allTags = [],
  initialJournal,
  onClose,
  onSaveJournal,
  onSaveMember,
  onSaveProfile,
}) {
  const reducedMotion = useReducedMotion();
  const [title, setTitle] = useState('');
  const [authorIds, setAuthorIds] = useState([]);
  const [authorQuery, setAuthorQuery] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [color, setColor] = useState('#895bfa');
  const [symbolColor, setSymbolColor] = useState('#895bfa');
  const [hexErrors, setHexErrors] = useState({});
  const [layout, setLayout] = useState('centered');
  const [appearance, setAppearance] = useState({});
  const [fields, setFields] = useState([]);
  const [pronouns, setPronouns] = useState('');
  const [birthday, setBirthday] = useState('');
  const [status, setStatus] = useState('');
  const [mood, setMood] = useState('');
  const [energy, setEnergy] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [when, setWhen] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    const initialAuthors = (() => {
      const existing = (initialJournal?.linkedMemberIds ?? []).filter((id) =>
        members.some((member) => member.id === id),
      );
      if (existing.length > 0) return existing;
      if (
        initialJournal?.memberId &&
        members.some((member) => member.id === initialJournal.memberId)
      ) {
        return [initialJournal.memberId];
      }
      if (
        journalMemberId &&
        members.some((member) => member.id === journalMemberId)
      ) {
        return [journalMemberId];
      }
      if (
        frontingMemberIds.length === 1 &&
        members.some((member) => member.id === frontingMemberIds[0])
      ) {
        return [frontingMemberIds[0]];
      }
      if (
        selectedMemberId &&
        members.some((member) => member.id === selectedMemberId)
      ) {
        return [selectedMemberId];
      }
      return [];
    })();
    setAuthorIds(initialAuthors);
    setAuthorQuery('');
    setTitle(initialJournal?.title ?? '');
    setNotes(initialJournal?.notes ?? '');
    setTags(initialJournal?.tags.join(', ') ?? '');
    setWhen(toLocalInputValue(initialJournal?.timestamp ?? undefined));
    setPronouns(selectedMember?.pronouns ?? '');
    setBirthday(selectedMember?.birthday ?? '');
    setStatus(selectedMember?.status ?? '');
    setMood(selectedMember?.mood ?? '');
    setEnergy(selectedMember?.energy ?? '');
    setAvatarUrl(selectedMember?.avatarUrl ?? '');
    setName(selectedMember?.name ?? '');
    setRole(selectedMember?.role ?? '');
    setColor(selectedMember?.color ?? '#895bfa');
    setSymbolColor(selectedMember?.symbolColor ?? '#895bfa');
    setLayout(selectedMember?.layout ?? 'centered');
    setAppearance({
      ...DEFAULT_APPEARANCE,
      ...selectedMember?.appearance,
    });
    setFields(selectedMember?.fields ?? []);
    setHexErrors({});
    setError('');
  }, [
    visible,
    type,
    members,
    selectedMember,
    selectedMemberId,
    journalMemberId,
    frontingMemberIds,
    initialJournal,
  ]);

  const isJournal = type === 'journal';
  const isProfile = type === 'profile';
  const hexValid = (value) => /^#[0-9a-f]{6}$/i.test(value ?? '');
  const colorFieldInvalid = (key, value) => {
    setHexErrors((current) => ({
      ...current,
      [key]: hexValid(value) ? '' : 'Use the format #rrggbb',
    }));
  };
  const appearanceColorValid = (key) => hexValid(appearance[key]);
  const profileFormValid =
    hexValid(color) &&
    hexValid(symbolColor) &&
    [
      'backgroundColor',
      'surfaceColor',
      'textColor',
      'mutedColor',
      'nameColor',
      'roleColor',
    ].every((key) => appearanceColorValid(key)) &&
    fields.every(
      (field) =>
        hexValid(field.style?.color) && hexValid(field.style?.backgroundColor),
    );

  const journalMembers = members.filter((member) => !member.deletedAt);
  const authorCandidates = journalMembers.filter(
    (member) =>
      !authorIds.includes(member.id) &&
      member.name.toLowerCase().includes(authorQuery.trim().toLowerCase()),
  );

  async function onAvatarFile() {
    try {
      const dataUrl = await pickAvatarImage();
      if (dataUrl) setAvatarUrl(dataUrl);
    } catch (pickerError) {
      setError(
        pickerError instanceof Error
          ? pickerError.message
          : 'Could not choose that image.',
      );
    }
  }

  function addProfileField() {
    setFields((current) => [...current, createProfileField('New field')]);
    setError('');
  }

  function updateProfileField(fieldId, updates) {
    setFields((current) =>
      current.map((field) =>
        field.id === fieldId ? { ...field, ...updates } : field,
      ),
    );
  }

  function moveProfileField(index, direction) {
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

  function submit() {
    setError('');
    try {
      if (isProfile && selectedMember) {
        if (!profileFormValid) {
          setError(
            'Fix the highlighted colors (use the format #rrggbb) before saving.',
          );
          return;
        }
        onSaveProfile(selectedMember.id, {
          name: name.trim(),
          role: role.trim() || 'member',
          pronouns: pronouns.trim(),
          birthday: birthday.trim(),
          status: status.trim(),
          mood: mood.trim(),
          energy: energy.trim(),
          avatarUrl: avatarUrl.trim(),
          color: color.toLowerCase(),
          symbolColor: symbolColor.toLowerCase(),
          layout,
          appearance,
          fields,
        });
      } else if (isJournal) {
        if (authorIds.length === 0) {
          setError('Choose at least one member.');
          return;
        }
        onSaveJournal(authorIds, notes, tags, title, when);
      } else {
        onSaveMember(name, role);
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Could not save. Please try again.',
      );
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <View style={styles.modalCard}>
          <Header
            title={
              isJournal
                ? initialJournal
                  ? 'Edit journal'
                  : 'New journal'
                : isProfile
                  ? 'Customize profile'
                  : 'Add member'
            }
            action={
              <ActionButton
                style={styles.closeButton}
                accessibilityLabel="Close"
                onPress={onClose}
              >
                ×
              </ActionButton>
            }
          />
          <ScrollView
            contentContainerStyle={styles.modalBodyScroll}
            keyboardShouldPersistTaps="handled"
          >
            {isProfile && selectedMember ? (
              <>
                <Text style={styles.formLabel}>Name</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  style={styles.formInput}
                />
                <Text style={styles.formLabel}>role</Text>
                <TextInput
                  value={role}
                  onChangeText={setRole}
                  style={styles.formInput}
                />
                <Text style={styles.formLabel}>Pronouns · optional</Text>
                <TextInput
                  value={pronouns}
                  onChangeText={setPronouns}
                  placeholder="e.g. she/her"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                />
                <Text style={styles.formLabel}>Birthday · optional</Text>
                <TextInput
                  value={birthday}
                  onChangeText={setBirthday}
                  placeholder="e.g. March 14"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                />
                <Text style={styles.formLabel}>Status · optional</Text>
                <TextInput
                  value={status}
                  onChangeText={setStatus}
                  maxLength={80}
                  placeholder="e.g. resting, at work, overwhelmed"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                  accessibilityLabel="Member status"
                />
                <Text style={styles.formLabel}>Mood · optional</Text>
                <TextInput
                  value={mood}
                  onChangeText={setMood}
                  maxLength={16}
                  placeholder="Short mood word or emoji"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                  accessibilityLabel="Member mood"
                />
                <Text style={styles.formLabel}>Energy · optional</Text>
                <TextInput
                  value={energy}
                  onChangeText={setEnergy}
                  maxLength={24}
                  placeholder="e.g. low, steady, wired"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                  accessibilityLabel="Member energy"
                />
                <Text style={styles.formLabel}>Avatar image</Text>
                <View style={styles.avatarPickerRow}>
                  <Avatar member={{ ...selectedMember, avatarUrl }} large />
                  <View style={styles.avatarPickerActions}>
                    <Pressable
                      style={styles.chip}
                      accessibilityRole="button"
                      accessibilityLabel="Choose avatar image from photos"
                      onPress={onAvatarFile}
                    >
                      <Text style={styles.formText}>Choose image…</Text>
                    </Pressable>
                    {avatarUrl ? (
                      <Pressable
                        style={styles.chip}
                        accessibilityRole="button"
                        accessibilityLabel="Remove avatar image"
                        onPress={() => setAvatarUrl('')}
                      >
                        <Text style={styles.formText}>Remove image</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                <TextInput
                  value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                  onChangeText={setAvatarUrl}
                  placeholder="Or paste an image link (https://…)"
                  placeholderTextColor={palette.muted}
                  autoCapitalize="none"
                  maxLength={2048}
                  style={styles.formInput}
                  accessibilityLabel="Avatar image link"
                />
                <Text style={[styles.muted, { color: palette.muted }]}>
                  Local images are stored on this device and work offline. Image
                  links load from the network.
                </Text>
                <Text style={styles.formLabel}>Profile color · hex</Text>
                <TextInput
                  value={color}
                  onChangeText={(value) => {
                    setColor(value);
                    colorFieldInvalid('color', value);
                  }}
                  placeholder="#895bfa"
                  placeholderTextColor={palette.muted}
                  style={[
                    styles.formInput,
                    !hexValid(color) && styles.inputInvalid,
                  ]}
                  autoCapitalize="none"
                  maxLength={7}
                  accessibilityLabel="Profile color hex"
                />
                {hexErrors.color ? (
                  <Text style={styles.errorText}>{hexErrors.color}</Text>
                ) : null}
                <Text style={styles.formLabel}>Symbol color · hex</Text>
                <TextInput
                  value={symbolColor}
                  onChangeText={(value) => {
                    setSymbolColor(value);
                    colorFieldInvalid('symbolColor', value);
                  }}
                  placeholder="#895bfa"
                  placeholderTextColor={palette.muted}
                  style={[
                    styles.formInput,
                    !hexValid(symbolColor) && styles.inputInvalid,
                  ]}
                  autoCapitalize="none"
                  maxLength={7}
                  accessibilityLabel="Symbol color hex"
                />
                {hexErrors.symbolColor ? (
                  <Text style={styles.errorText}>{hexErrors.symbolColor}</Text>
                ) : null}
                <Text style={styles.formLabel}>Profile appearance</Text>
                <View style={styles.profileAppearanceFields}>
                  {[
                    ['backgroundColor', 'Background'],
                    ['surfaceColor', 'Card background'],
                    ['textColor', 'Body text'],
                    ['mutedColor', 'Secondary text'],
                    ['nameColor', 'Name'],
                    ['roleColor', 'Role'],
                  ].map(([key, label]) => (
                    <View key={key} style={styles.profileColorField}>
                      <Text style={styles.profileControlLabel}>{label}</Text>
                      <TextInput
                        value={appearance[key]}
                        onChangeText={(value) =>
                          setAppearance((current) => ({
                            ...current,
                            [key]: value.toLowerCase(),
                          }))
                        }
                        autoCapitalize="none"
                        maxLength={7}
                        accessibilityLabel={`${label} color hex`}
                        style={[
                          styles.formInput,
                          !appearanceColorValid(key) && styles.inputInvalid,
                        ]}
                      />
                      {!appearanceColorValid(key) ? (
                        <Text style={styles.errorText}>Use #rrggbb</Text>
                      ) : null}
                    </View>
                  ))}
                </View>
                <View style={styles.profileAppearanceFields}>
                  {[
                    ['avatarSize', 'Avatar size', 48, 240, 8],
                    ['nameSize', 'Name size', 12, 48, 2],
                    ['roleSize', 'Role size', 8, 32, 1],
                    ['spacing', 'Section spacing', 0, 48, 2],
                  ].map(([key, label, min, max, step]) => (
                    <View key={key} style={styles.profileStepper}>
                      <Text style={styles.profileControlLabel}>{label}</Text>
                      <View
                        style={styles.stepperRow}
                        accessibilityRole="adjustable"
                        accessibilityLabel={label}
                        accessibilityValue={{
                          min,
                          max,
                          now: Number(appearance[key]) || 0,
                          text: `${appearance[key]} pixels`,
                        }}
                      >
                        <Pressable
                          accessibilityLabel={`Decrease ${label}`}
                          onPress={() =>
                            setAppearance((current) => ({
                              ...current,
                              [key]: Math.max(
                                min,
                                (Number(current[key]) || min) - step,
                              ),
                            }))
                          }
                          style={styles.stepperButton}
                        >
                          <Text style={styles.formText}>−</Text>
                        </Pressable>
                        <Text style={styles.stepperValue}>
                          {appearance[key]}px
                        </Text>
                        <Pressable
                          accessibilityLabel={`Increase ${label}`}
                          onPress={() =>
                            setAppearance((current) => ({
                              ...current,
                              [key]: Math.min(
                                max,
                                (Number(current[key]) || min) + step,
                              ),
                            }))
                          }
                          style={styles.stepperButton}
                        >
                          <Text style={styles.formText}>+</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
                <Text style={styles.formLabel}>Layout</Text>
                <View style={styles.profileLayoutChoices}>
                  {profileLayouts.map((option) => (
                    <Pressable
                      key={option}
                      accessibilityRole="button"
                      accessibilityState={{ selected: layout === option }}
                      accessibilityLabel={`${option} layout`}
                      onPress={() => setLayout(option)}
                      style={[
                        styles.memberChoice,
                        layout === option && styles.memberChoiceSelected,
                      ]}
                    >
                      <Text style={styles.formText}>
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <View style={styles.customFieldsHeading}>
                  <Text style={styles.formLabel}>Custom fields</Text>
                  <Pressable onPress={addProfileField}>
                    <Text style={styles.purpleText}>Add field +</Text>
                  </Pressable>
                </View>
                {fields.map((field, index) => (
                  <View key={field.id} style={styles.customFieldCard}>
                    <View style={styles.customFieldRow}>
                      <TextInput
                        value={field.label}
                        onChangeText={(label) =>
                          updateProfileField(field.id, { label })
                        }
                        placeholder="field name"
                        placeholderTextColor={palette.muted}
                        style={[styles.formInput, styles.customFieldLabel]}
                      />
                      <TextInput
                        value={field.value}
                        onChangeText={(value) =>
                          updateProfileField(field.id, { value })
                        }
                        placeholder="value"
                        placeholderTextColor={palette.muted}
                        style={[styles.formInput, styles.customFieldValue]}
                      />
                      <Pressable
                        accessibilityLabel={`Move ${field.label} up`}
                        disabled={index === 0}
                        onPress={() => moveProfileField(index, -1)}
                      >
                        <Text style={styles.removeField}>↑</Text>
                      </Pressable>
                      <Pressable
                        accessibilityLabel={`Move ${field.label} down`}
                        disabled={index === fields.length - 1}
                        onPress={() => moveProfileField(index, 1)}
                      >
                        <Text style={styles.removeField}>↓</Text>
                      </Pressable>
                      <Pressable
                        accessibilityLabel={`Remove ${field.label} field`}
                        onPress={() =>
                          setFields((current) =>
                            current.filter((item) => item.id !== field.id),
                          )
                        }
                      >
                        <Text style={styles.removeField}>×</Text>
                      </Pressable>
                    </View>
                    <View style={styles.profileAppearanceFields}>
                      {[
                        ['color', 'Text'],
                        ['backgroundColor', 'Background'],
                      ].map(([key, label]) => (
                        <View key={key} style={styles.profileColorField}>
                          <Text style={styles.profileControlLabel}>
                            {label}
                          </Text>
                          <TextInput
                            value={field.style[key]}
                            onChangeText={(value) =>
                              updateProfileField(field.id, {
                                style: {
                                  ...field.style,
                                  [key]: value.toLowerCase(),
                                },
                              })
                            }
                            autoCapitalize="none"
                            maxLength={7}
                            accessibilityLabel={`${field.label} ${label} color hex`}
                            style={[
                              styles.formInput,
                              !hexValid(field.style[key]) &&
                                styles.inputInvalid,
                            ]}
                          />
                          {!hexValid(field.style[key]) ? (
                            <Text style={styles.errorText}>Use #rrggbb</Text>
                          ) : null}
                        </View>
                      ))}
                      {[
                        ['fontSize', 'Font size', 10, 48, 1],
                        ['minHeight', 'Height', 48, 500, 8],
                      ].map(([key, label, min, max, step]) => (
                        <View key={key} style={styles.profileStepper}>
                          <Text style={styles.profileControlLabel}>
                            {label}
                          </Text>
                          <View
                            style={styles.stepperRow}
                            accessibilityRole="adjustable"
                            accessibilityLabel={`${field.label} ${label}`}
                            accessibilityValue={{
                              min,
                              max,
                              now: Number(field.style[key]) || 0,
                              text: `${field.style[key]} pixels`,
                            }}
                          >
                            <Pressable
                              accessibilityLabel={`Decrease field ${label}`}
                              onPress={() =>
                                updateProfileField(field.id, {
                                  style: {
                                    ...field.style,
                                    [key]: Math.max(
                                      min,
                                      (Number(field.style[key]) || min) - step,
                                    ),
                                  },
                                })
                              }
                              style={styles.stepperButton}
                            >
                              <Text style={styles.formText}>−</Text>
                            </Pressable>
                            <Text style={styles.stepperValue}>
                              {field.style[key]}px
                            </Text>
                            <Pressable
                              accessibilityLabel={`Increase field ${label}`}
                              onPress={() =>
                                updateProfileField(field.id, {
                                  style: {
                                    ...field.style,
                                    [key]: Math.min(
                                      max,
                                      (Number(field.style[key]) || min) + step,
                                    ),
                                  },
                                })
                              }
                              style={styles.stepperButton}
                            >
                              <Text style={styles.formText}>+</Text>
                            </Pressable>
                          </View>
                        </View>
                      ))}
                    </View>
                    <View style={styles.fieldWidthChoices}>
                      {['full', 'half'].map((width) => (
                        <Pressable
                          key={width}
                          accessibilityRole="button"
                          accessibilityState={{
                            selected: field.style.width === width,
                          }}
                          accessibilityLabel={`${width} width`}
                          onPress={() =>
                            updateProfileField(field.id, {
                              style: { ...field.style, width },
                            })
                          }
                          style={[
                            styles.memberChoice,
                            field.style.width === width &&
                              styles.memberChoiceSelected,
                          ]}
                        >
                          <Text style={styles.formText}>
                            {width === 'full' ? 'Full' : 'Half'} width
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ))}
                {fields.length === 0 && (
                  <Text style={styles.muted}>
                    Add labels such as pronouns or interests.
                  </Text>
                )}
                {(error || !profileFormValid) && (
                  <Text style={styles.errorText}>
                    {error ||
                      'Fix the highlighted colors (use the format #rrggbb) before saving.'}
                  </Text>
                )}
              </>
            ) : isJournal ? (
              members.length === 0 ? (
                <EmptyState
                  title="Add a member first"
                  message="Then you can write a journal entry."
                  action="Close"
                  onPress={onClose}
                />
              ) : (
                <>
                  <Text style={styles.formLabel}>Title · optional</Text>
                  <TextInput
                    value={title}
                    onChangeText={setTitle}
                    maxLength={120}
                    placeholder="Give this entry a title"
                    placeholderTextColor={palette.muted}
                    style={styles.formInput}
                    accessibilityLabel="Journal title"
                  />
                  <Text style={styles.formLabel}>Authors</Text>
                  <Text style={[styles.muted, { color: palette.muted }]}>
                    Choose one or more members.
                  </Text>
                  {authorIds.length > 0 && (
                    <View style={styles.memberChoices}>
                      {authorIds.map((id) => {
                        const author = journalMembers.find(
                          (member) => member.id === id,
                        );
                        if (!author) return null;
                        return (
                          <Pressable
                            key={id}
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ${author.name} as an author`}
                            onPress={() =>
                              setAuthorIds((current) =>
                                current.filter((authorId) => authorId !== id),
                              )
                            }
                            style={[
                              styles.memberChoice,
                              styles.memberChoiceSelected,
                            ]}
                          >
                            <Text style={styles.formText}>
                              {author.symbol} {author.name} ×
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                  <TextInput
                    value={authorQuery}
                    onChangeText={setAuthorQuery}
                    placeholder={
                      authorIds.length === 0
                        ? 'Search members to add as authors…'
                        : 'Add another author…'
                    }
                    placeholderTextColor={palette.muted}
                    style={styles.formInput}
                    accessibilityLabel="Search members to add as authors"
                  />
                  {authorQuery.trim() ? (
                    <View style={styles.memberChoices}>
                      {authorCandidates.map((member) => (
                        <Pressable
                          key={member.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Add ${member.name} as an author`}
                          onPress={() => {
                            setAuthorIds((current) => [...current, member.id]);
                            setAuthorQuery('');
                          }}
                          style={styles.memberChoice}
                        >
                          <Text style={styles.formText}>
                            {member.symbol} {member.name}
                            {frontingMemberIds.includes(member.id)
                              ? ' (fronting)'
                              : ''}
                          </Text>
                        </Pressable>
                      ))}
                      {authorCandidates.length === 0 && (
                        <Text style={styles.muted}>No matching members.</Text>
                      )}
                    </View>
                  ) : null}
                  <Text style={styles.formLabel}>Entry</Text>
                  <Text style={[styles.muted, { color: palette.muted }]}>
                    Markdown works: # headings, - lists, **bold**, *italic*,
                    `code`, [links](https://…)
                  </Text>
                  <TextInput
                    multiline
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="What would you like to remember? Markdown works too."
                    placeholderTextColor={palette.muted}
                    style={[styles.formInput, styles.formTextarea]}
                  />
                  <Text style={styles.formLabel}>Tags · comma separated</Text>
                  <TextInput
                    value={tags}
                    onChangeText={setTags}
                    placeholder="e.g. school, home"
                    placeholderTextColor={palette.muted}
                    style={styles.formInput}
                    accessibilityLabel="Journal tags"
                  />
                  {allTags.length > 0 && (
                    <View style={styles.memberChoices}>
                      {allTags
                        .filter(
                          ({ tag }) =>
                            !tags
                              .toLowerCase()
                              .split(',')
                              .map((item) => item.trim())
                              .includes(tag.toLowerCase()),
                        )
                        .slice(0, 12)
                        .map(({ tag }) => (
                          <Pressable
                            key={tag}
                            accessibilityRole="button"
                            accessibilityLabel={`Add tag ${tag}`}
                            onPress={() =>
                              setTags((current) =>
                                current.trim()
                                  ? `${current.replace(/,?\s*$/, '')}, ${tag}`
                                  : tag,
                              )
                            }
                            style={styles.memberChoice}
                          >
                            <Text style={styles.formText}>#{tag}</Text>
                          </Pressable>
                        ))}
                    </View>
                  )}
                  <Text style={styles.formLabel}>
                    Date and time · local, e.g. 2026-01-15T09:30
                  </Text>
                  <TextInput
                    value={when}
                    onChangeText={setWhen}
                    placeholder="2026-01-15T09:30"
                    placeholderTextColor={palette.muted}
                    autoCapitalize="none"
                    style={styles.formInput}
                  />
                  {!initialJournal && (
                    <Text style={[styles.muted, { color: palette.muted }]}>
                      Leave empty to use the current date and time.
                    </Text>
                  )}
                  {error ? <Text style={styles.errorText}>{error}</Text> : null}
                </>
              )
            ) : (
              <>
                <Text style={styles.formLabel}>Name</Text>
                <TextInput
                  autoFocus
                  value={name}
                  onChangeText={setName}
                  placeholder="member name"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                />
                <Text style={styles.formLabel}>Role · optional</Text>
                <TextInput
                  value={role}
                  onChangeText={setRole}
                  placeholder="e.g. protector"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                />
              </>
            )}
          </ScrollView>
          {!(isJournal && members.length === 0) ? (
            <View style={styles.modalFooter}>
              {error && !isProfile && !isJournal ? (
                <Text style={styles.errorText}>{error}</Text>
              ) : null}
              <ActionButton
                style={[
                  styles.primaryButton,
                  isProfile && !profileFormValid && styles.disabledButton,
                ]}
                disabled={isProfile && !profileFormValid}
                accessibilityLabel={
                  isProfile
                    ? 'Save profile'
                    : isJournal
                      ? 'Save journal'
                      : 'Add to system'
                }
                onPress={submit}
              >
                {isProfile
                  ? 'Save profile'
                  : isJournal
                    ? 'Save journal'
                    : 'Add to system'}
              </ActionButton>
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function fontFamilyForChoice(choice) {
  const value = String(choice ?? '');
  if (value.includes('Courier')) return 'Courier New';
  if (value.includes('Georgia')) return 'Georgia';
  if (value.includes('Arial')) return 'Arial';
  return undefined;
}

function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReducedMotion(value === true);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      (value) => setReducedMotion(value === true),
    );
    return () => {
      active = false;
      subscription?.remove?.();
    };
  }, []);
  return reducedMotion;
}

function groupEntriesByDay(entries) {
  const groups = [];
  const byKey = new Map();
  for (const entry of entries) {
    const key = localDayKey(entry.startedAt);
    if (!byKey.has(key)) {
      const group = { key, entries: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    byKey.get(key).entries.push(entry);
  }
  return groups;
}

function dayGroupLabel(key) {
  return key ? formatDate(`${key}T12:00:00`) : 'Unknown date';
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

let styles = buildStyles(palette, palette.accent, 1, undefined);

export default App;
