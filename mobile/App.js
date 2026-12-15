import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {
  archiveMember as applyArchiveMember,
  bulkAddTag,
  bulkArchiveMembers,
  bulkDeleteJournals,
  bulkDeleteMembers,
  createClearedState,
  createInitialState,
  createJournal,
  createMember,
  createProfileField,
  deleteTag,
  dismissCheckIn,
  endFronting as applyEndFronting,
  filterMembers,
  findDuplicateMembers,
  formatDuration,
  fromLocalInputValue,
  getCheckInStatus,
  getFrontOverview,
  getFrontTimeline,
  getMemberStats,
  LEGACY_STORAGE_KEYS,
  listMemberRoles,
  listTags,
  MAX_BACKUP_BYTES,
  mergeMembers,
  migrateState,
  profileColors,
  permanentlyDeleteMember,
  popUndo,
  profileLayouts,
  pushUndo,
  removeFront,
  renameTag,
  restoreArchivedMember as applyRestoreArchivedMember,
  restoreDeletedMember,
  searchJournals,
  softDeleteMember,
  sortJournals,
  STORAGE_KEY,
  toLocalInputValue,
  togglePinned,
  toggleFront,
  updateLog,
  updateMemberProfile,
  validateState,
} from '../src/domain.js';

const STARTED_KEY = 'stellarlink.started';
const tabs = [
  ['home', '⌂'],
  ['members', '✣'],
  ['journal', '▥'],
  ['settings', '⚙'],
];
const tutorialSteps = [
  {
    title: 'Your home',
    text: 'Start here for a quick overview and shortcuts to log activity.',
  },
  {
    title: 'Profiles',
    text: 'Create members, personalize their profiles, and add your own fields.',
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

async function readStoredState() {
  const [saved, ...values] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEY),
    ...LEGACY_STORAGE_KEYS.map((key) => AsyncStorage.getItem(key)),
    AsyncStorage.getItem(STARTED_KEY),
  ]);
  const didStart = values.pop();
  const legacy = values.find(Boolean);
  const raw = saved || legacy;
  return {
    data: raw
      ? validateState(migrateState(JSON.parse(raw)))
      : createInitialState(),
    started: didStart === 'yes',
  };
}

const palette = {
  background: '#090812',
  surface: '#171524',
  surfaceRaised: '#211e31',
  border: 'rgba(183,162,255,0.12)',
  text: '#eeeaff',
  muted: '#918ba8',
  accent: '#895bfa',
  purpleText: '#c4b1ff',
};

function Avatar({ member, large = false, customSize }) {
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

function App() {
  const [data, setData] = useState(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [started, setStarted] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(null);
  const [screen, setScreen] = useState('home');
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedJournalId, setSelectedJournalId] = useState(null);
  const [editingJournalId, setEditingJournalId] = useState(null);
  const [undoCount, setUndoCount] = useState(0);
  const undoPastRef = useRef([]);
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

  function pushUndoSnapshot(snapshot) {
    undoPastRef.current = pushUndo(undoPastRef.current, snapshot ?? data);
    setUndoCount(undoPastRef.current.length);
  }

  function undoLast() {
    const { snapshot, past } = popUndo(undoPastRef.current);
    if (!snapshot) return;
    undoPastRef.current = past;
    setUndoCount(past.length);
    setData(snapshot);
    setSelectedMemberIds(new Set());
    setSelectedJournalIds(new Set());
    setNotice('Undone.');
  }

  function applyFrontingChange(nextState, message) {
    pushUndoSnapshot();
    setData(nextState);
    setNotice(message);
  }

  useEffect(() => {
    let active = true;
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
        setNotice(`Could not save local data: ${error.message}`);
      });
  }, [data, ready, loadError]);

  const memberById = useMemo(
    () => new Map((data?.members ?? []).map((member) => [member.id, member])),
    [data?.members],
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
    setSearch('');
    setNotice('');
  }

  function openJournal(journalId) {
    setSelectedJournalId(journalId);
    setScreen('journal-detail');
  }

  function updateMember(memberId, updates) {
    setData((current) => ({
      ...current,
      members: current.members.map((member) =>
        member.id === memberId ? { ...member, ...updates } : member,
      ),
    }));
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
    updateMember(memberId, { notes: draft });
  }

  function updateSystemProfile(updates) {
    setData((current) => ({
      ...current,
      systemProfile: { ...current.systemProfile, ...updates },
    }));
  }

  function saveJournal(memberId, notes, tagsText, linkedMemberIds = [], when) {
    try {
      const timestamp = when ? fromLocalInputValue(when) : undefined;
      const tags = String(tagsText ?? '')
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);
      const wasEditing = editingJournalId;
      pushUndoSnapshot();
      setData((current) => {
        if (wasEditing) {
          return {
            ...current,
            journals: current.journals.map((journal) =>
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
        }
        const journal = createJournal(memberId, notes, tags, linkedMemberIds, {
          timestamp,
        });
        return { ...current, journals: [journal, ...current.journals] };
      });
      setModal(null);
      setEditingJournalId(null);
      setNotice(
        wasEditing ? 'Journal updated.' : 'Journal saved on this device.',
      );
    } catch (error) {
      Alert.alert('Could not save journal', error.message);
    }
  }

  function saveMember(name, role) {
    try {
      const member = createMember(name, role);
      setData((current) => ({
        ...current,
        members: [...current.members, member],
      }));
      setModal(null);
      setNotice(`${member.name} was added.`);
    } catch (error) {
      Alert.alert('Could not add member', error.message);
    }
  }

  function saveProfile(memberId, updates) {
    try {
      const nextState = updateMemberProfile(data, memberId, updates);
      validateState(nextState);
      pushUndoSnapshot();
      setData(nextState);
      setModal(null);
      setNotice('Profile saved on this device.');
    } catch (error) {
      Alert.alert('Could not save profile', error.message);
    }
  }

  function archiveSelectedMember(member) {
    Alert.alert('Archive member', `Move ${member.name} to archived members?`, [
      { text: 'cancel', style: 'cancel' },
      {
        text: 'archive',
        style: 'destructive',
        onPress: () => {
          pushUndoSnapshot();
          setData((current) => applyArchiveMember(current, member.id));
          navigate('members');
          setNotice(`${member.name} was archived.`);
        },
      },
    ]);
  }

  function softDeleteSelectedMember(member) {
    Alert.alert(
      'Delete member',
      `Move ${member.name} to recently deleted? You can restore them from Settings.`,
      [
        { text: 'cancel', style: 'cancel' },
        {
          text: 'delete',
          style: 'destructive',
          onPress: () => {
            pushUndoSnapshot();
            setData((current) => softDeleteMember(current, member.id));
            navigate('members');
            setNotice(`${member.name} was moved to recently deleted.`);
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
      pushUndoSnapshot();
      setData(nextState);
      setNotice(message);
      setSelectedMemberIds(new Set());
      setMemberSelectMode(false);
    };
    if (action === 'archive') {
      Alert.alert(
        'Archive members',
        `Archive ${ids.length} selected members?`,
        [
          { text: 'cancel', style: 'cancel' },
          {
            text: 'archive',
            style: 'destructive',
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
        `Move ${ids.length} selected members to recently deleted?`,
        [
          { text: 'cancel', style: 'cancel' },
          {
            text: 'delete',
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
        `Delete ${ids.length} selected journal entries?`,
        [
          { text: 'cancel', style: 'cancel' },
          {
            text: 'delete',
            style: 'destructive',
            onPress: () => {
              pushUndoSnapshot();
              setData(bulkDeleteJournals(data, ids));
              setNotice(`${ids.length} journal entries deleted.`);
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
      pushUndoSnapshot();
      setData(bulkAddTag(data, { journalIds: ids }, tag));
      setBulkTagName('');
      setNotice(`Tag added to ${ids.length} entries.`);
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
        { text: 'cancel', style: 'cancel' },
        {
          text: 'merge',
          onPress: () => {
            pushUndoSnapshot();
            let next = data;
            for (const mergeId of restIds)
              next = mergeMembers(next, keepId, mergeId);
            setData(next);
            if (restIds.includes(selectedMemberId)) setSelectedMemberId(keepId);
            setNotice('Duplicate members merged.');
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
    pushUndoSnapshot();
    setData(renameTag(data, from, to));
    setTagName('');
    setTagNewName('');
    setNotice('Tag updated across logs and journal entries.');
  }

  function applyTagDelete() {
    const from = tagName.trim();
    if (!from) {
      Alert.alert('Delete tag', 'Choose a tag to delete.');
      return;
    }
    Alert.alert('Delete tag', `Remove the "${from}" tag from all entries?`, [
      { text: 'cancel', style: 'cancel' },
      {
        text: 'delete',
        style: 'destructive',
        onPress: () => {
          pushUndoSnapshot();
          setData(deleteTag(data, from));
          setTagName('');
          setNotice('Tag deleted.');
        },
      },
    ]);
  }

  async function startApp(showTutorial = false) {
    try {
      await AsyncStorage.setItem(STARTED_KEY, 'yes');
      setStarted(true);
      if (showTutorial) setTutorialStep(0);
    } catch (error) {
      setNotice(`Could not save this setting: ${error.message}`);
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
      await FileSystem.writeAsStringAsync(uri, JSON.stringify(data, null, 2));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: 'Export Stellarlink backup',
          UTI: 'public.json',
        });
        setNotice('Backup shared. Keep it private — it is plaintext.');
      } else {
        Alert.alert(
          'Sharing is not available',
          'A backup file was saved to the app’s private storage. Sharing is not available on this device, so you may not be able to reach the file. Use the desktop app to export a backup.',
        );
      }
    } catch (error) {
      setNotice(`Could not export backup: ${error.message}`);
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
      const imported = validateState(migrateState(JSON.parse(contents)));
      Alert.alert(
        'Replace local data?',
        'This will replace all current members and journal entries on this device.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Replace data',
            style: 'destructive',
            onPress: () => {
              pushUndoSnapshot();
              setData(imported);
              setNotice('Backup imported on this device.');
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
            pushUndoSnapshot();
            setData(createClearedState(data));
            navigate('home');
            setNotice('Local data cleared.');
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
          try again
        </ActionButton>
        <Pressable onPress={clearUnreadableData} style={styles.textButton}>
          <Text style={styles.dangerText}>clear unreadable local data</Text>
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
  const theme = data.settings.highContrast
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
  const profileTheme = selectedMember
    ? {
        ...theme,
        text: selectedMember.appearance.textColor,
        muted: selectedMember.appearance.mutedColor,
        surface: selectedMember.appearance.surfaceColor,
      }
    : theme;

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
          plural system tracker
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
          get started
        </ActionButton>
        <Pressable onPress={() => startApp(true)} style={styles.textButton}>
          <Text style={[styles.purpleText, { color: theme.purpleText }]}>
            take a quick tour
          </Text>
        </Pressable>
      </View>
    );
  }

  const filteredMembers = filterMembers(data, {
    query: search,
    role: memberRole,
    frontingOnly,
    pinnedOnly,
    sort: memberSort,
  });
  const memberRoles = listMemberRoles(data);
  const duplicateGroups = findDuplicateMembers(data);
  const allTags = listTags(data);
  const deletedMembers = data.members.filter((m) => m.deletedAt);
  const pinnedMembers = data.members.filter(
    (m) => m.pinned && !m.deletedAt,
  );
  const checkIn = getCheckInStatus(data);
  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'good morning,';
    if (hour < 18) return 'good afternoon,';
    return 'good evening,';
  })();
  const systemDisplayName =
    data.systemProfile.name.trim() || data.settings.systemTerm || 'system';

  const searchedJournals = searchJournals(data, search);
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
        <Pressable style={styles.notice} onPress={() => setNotice('')}>
          <Text style={styles.noticeText}>{notice}</Text>
          <Text style={styles.noticeClose}>×</Text>
        </Pressable>
      ) : null}
      {undoCount > 0 ? (
        <Pressable style={styles.notice} onPress={undoLast}>
          <Text style={styles.noticeText}>You can undo your last change.</Text>
          <Text style={[styles.purpleText, { color: theme.purpleText }]}>
            undo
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
                  style={styles.systemAvatar}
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
                  members in your system
                </Text>
                {data.systemProfile.tag ? (
                  <Text style={[styles.muted, { color: theme.muted }]}>
                    {data.systemProfile.tag}
                  </Text>
                ) : null}
                <Text style={[styles.muted, { color: theme.muted }]}>
                  {data.frontingMemberIds.length > 0
                    ? `fronting: ${data.frontingMemberIds
                        .map((id) => memberById.get(id)?.name ?? '')
                        .filter(Boolean)
                        .join(', ')}`
                    : 'no one fronting'}
                </Text>
              </View>
              <View
                style={[styles.frontActivity, { borderTopColor: theme.border }]}
              >
                <View style={styles.frontActivityHeader}>
                  <Text style={[styles.muted, { color: theme.muted }]}>
                    recent front entries
                  </Text>
                  {frontOverview.entries.length > 0 && (
                    <Pressable onPress={() => navigate('fronts')}>
                      <Text
                        style={[styles.purpleText, { color: theme.purpleText }]}
                      >
                        view timeline →
                      </Text>
                    </Pressable>
                  )}
                </View>
                {frontOverview.entries.length > 0 ? (
                  <View style={styles.stack}>
                    {frontOverview.entries.slice(0, 4).map((entry) => (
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
                <Pressable onPress={() => setModal('journal')}>
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    write entry
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setData((current) => dismissCheckIn(current));
                    setNotice('Check-in snoozed for now.');
                  }}
                >
                  <Text style={[styles.purpleText, { color: theme.muted }]}>
                    later
                  </Text>
                </Pressable>
              </View>
            ) : null}
            {pinnedMembers.length > 0 ? (
              <>
                <SectionTitle theme={theme}>pinned</SectionTitle>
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
                        ★ {member.symbol} {member.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}
            <SectionTitle theme={theme}>quick actions</SectionTitle>
            <View style={styles.quickActions}>
              <View style={styles.fronterPickerWrap}>
                <Text style={[styles.muted, { color: theme.muted }]}>
                  {data.settings.frontingMode === 'single'
                    ? 'who is fronting · tap to switch'
                    : 'who is fronting · tap to toggle'}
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
                onPress={() => setModal('journal')}
              >
                <Text style={styles.actionIcon}>＋</Text>
                write journal entry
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
                open journal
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
                view members
              </ActionButton>
            </View>
            <SectionTitle
              theme={theme}
              action={
                <Pressable onPress={() => navigate('journal')}>
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    view all →
                  </Text>
                </Pressable>
              }
            >
              recent journal entries
            </SectionTitle>
            <View style={styles.stack}>
              {recentJournals.slice(0, 4).map((journal) => (
                <LogCard
                  key={journal.id}
                  theme={theme}
                  log={journal}
                  member={memberById.get(journal.memberId)}
                  onPress={() => openJournal(journal.id)}
                />
              ))}
              {data.members.length === 0 && (
                <EmptyState
                  title="Your system space is ready"
                  message="Add your first member to get started."
                  action="add a member"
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
              title="members"
              theme={theme}
              action={
                <View style={styles.headerActionRow}>
                  <Pressable
                    accessibilityRole="switch"
                    accessibilityState={{ checked: memberSelectMode }}
                    onPress={() => {
                      setMemberSelectMode((on) => !on);
                      setSelectedMemberIds(new Set());
                    }}
                  >
                    <Text
                      style={[styles.purpleText, { color: theme.purpleText }]}
                    >
                      {memberSelectMode ? 'done' : 'select'}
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
              value={search}
              onChangeText={setSearch}
              placeholder="⌕  search members..."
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
                  sort: {memberSort}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.chip, frontingOnly && styles.chipActive]}
                accessibilityRole="switch"
                accessibilityState={{ checked: frontingOnly }}
                onPress={() => setFrontingOnly((on) => !on)}
              >
                <Text style={[styles.formText, { color: theme.text }]}>
                  fronting only
                </Text>
              </Pressable>
              <Pressable
                style={[styles.chip, pinnedOnly && styles.chipActive]}
                accessibilityRole="switch"
                accessibilityState={{ checked: pinnedOnly }}
                onPress={() => setPinnedOnly((on) => !on)}
              >
                <Text style={[styles.formText, { color: theme.text }]}>
                  ★ pinned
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
                      all roles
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
                <Pressable onPress={() => mergeDuplicateGroup(group)}>
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    merge
                  </Text>
                </Pressable>
              </View>
            ))}
            {memberSelectMode ? (
              <View style={styles.bulkBar}>
                <Text style={[styles.formText, { color: theme.text }]}>
                  {selectedMemberIds.size} selected
                </Text>
                <Pressable onPress={() => runBulkMembers('archive')}>
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    archive
                  </Text>
                </Pressable>
                <Pressable onPress={() => runBulkMembers('delete')}>
                  <Text style={{ color: '#df8d9f', fontSize: 11 }}>delete</Text>
                </Pressable>
                <Pressable onPress={() => runBulkMembers('pinned')}>
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    pinned
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMemberSelectMode(false);
                    setSelectedMemberIds(new Set());
                  }}
                >
                  <Text style={[styles.purpleText, { color: theme.muted }]}>
                    cancel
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
                      <Text style={[styles.lastActive, { color: theme.muted }]}>
                        last active:{' '}
                        {stats.lastInteractionAt
                          ? `${formatDate(stats.lastInteractionAt)} · ${formatTime(stats.lastInteractionAt)}`
                          : 'not yet'}{' '}
                        · {stats.entryCount} entries
                      </Text>
                    </View>
                    {data.frontingMemberIds.includes(member.id) ? (
                      <Text style={styles.frontingBadge}>fronting</Text>
                    ) : null}
                    <Pressable
                      accessibilityRole="switch"
                      accessibilityState={{ checked: member.pinned === true }}
                      accessibilityLabel={
                        member.pinned
                          ? `Remove ${member.name} from pinned`
                          : `Add ${member.name} to pinned`
                      }
                      onPress={() => {
                        setData(togglePinned(data, member.id));
                        setNotice(
                          member.pinned
                            ? `${member.name} removed from pinned.`
                            : `${member.name} added to pinned.`,
                        );
                      }}
                    >
                      <Text style={styles.pinnedStar}>
                        {member.pinned ? '★' : '☆'}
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
                    search ||
                    frontingOnly ||
                    pinnedOnly ||
                    memberRole !== 'all'
                      ? 'No members found'
                      : 'No members yet'
                  }
                  message={
                    search ||
                    frontingOnly ||
                    pinnedOnly ||
                    memberRole !== 'all'
                      ? 'Try another search, role, or filter.'
                      : 'Add a member to begin.'
                  }
                  action={
                    search ||
                    frontingOnly ||
                    pinnedOnly ||
                    memberRole !== 'all'
                      ? null
                      : 'add member'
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
              title="member"
              theme={theme}
              action={
                <ActionButton
                  style={styles.addButton}
                  textColor={theme.purpleText}
                  accessibilityLabel="Back"
                  onPress={() => navigate('members')}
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
                    status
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
                    last active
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
                  <SectionTitle theme={profileTheme}>activity</SectionTitle>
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
                      first interaction:{' '}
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
                      last updated:{' '}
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
                    profile fields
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
                    front timeline
                  </SectionTitle>
                  <View style={styles.stack}>
                    {memberFrontTimeline.map((entry) => (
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
                        <Text style={[styles.muted, { color: theme.muted }]}>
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
                </View>
              )}
              <SectionTitle theme={profileTheme}>notes</SectionTitle>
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
              <SectionTitle theme={profileTheme}>quick actions</SectionTitle>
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
                  ✦ customize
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
                    ? '▱ remove from front'
                    : '▸ set front'}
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
                  onPress={() => navigate('fronts')}
                >
                  ◐ view timeline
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
                    setSearch(selectedMember.name);
                    setScreen('journal');
                  }}
                >
                  ▥ view journal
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
                                applyEndFronting(data),
                                'Fronting ended.',
                              ),
                          },
                        ],
                      );
                    }}
                  >
                    end all fronting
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
                    setData(togglePinned(data, selectedMember.id));
                    setNotice(
                      selectedMember.pinned
                        ? `${selectedMember.name} removed from pinned.`
                        : `${selectedMember.name} added to pinned.`,
                    );
                  }}
                >
                  {selectedMember.pinned ? '★ pinned' : '☆ pin'}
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
                  onPress={() => archiveSelectedMember(selectedMember)}
                >
                  archive member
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
                  delete member
                </ActionButton>
              </View>
            </View>
          </>
        )}

        {screen === 'journal' && (
          <>
            <Header title="journal" theme={theme} />
            <View style={styles.headerActions}>
              <TextInput
                value={search}
                onChangeText={(value) => {
                  setSearch(value);
                  setJournalVisibleCount(10);
                }}
                placeholder="⌕  search journal..."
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
                accessibilityRole="switch"
                accessibilityState={{ checked: journalSelectMode }}
                onPress={() => {
                  setJournalSelectMode((on) => !on);
                  setSelectedJournalIds(new Set());
                }}
              >
                <Text style={[styles.purpleText, { color: theme.purpleText }]}>
                  {journalSelectMode ? 'done' : 'select'}
                </Text>
              </Pressable>
              <ActionButton
                style={styles.addButton}
                textColor={theme.purpleText}
                onPress={() => {
                  setEditingJournalId(null);
                  setModal('journal');
                }}
              >
                ＋
              </ActionButton>
            </View>
            <View style={styles.chipRow}>
              {[
                ['newest', 'newest'],
                ['oldest', 'oldest'],
                ['member', 'member'],
                ['tag', 'tag'],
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
                <Pressable onPress={() => runBulkJournals('tag')}>
                  <Text
                    style={[styles.purpleText, { color: theme.purpleText }]}
                  >
                    add tag
                  </Text>
                </Pressable>
                <Pressable onPress={() => runBulkJournals('delete')}>
                  <Text style={{ color: '#df8d9f', fontSize: 11 }}>delete</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setJournalSelectMode(false);
                    setSelectedJournalIds(new Set());
                  }}
                >
                  <Text style={[styles.purpleText, { color: theme.muted }]}>
                    cancel
                  </Text>
                </Pressable>
              </View>
            ) : null}
            {allTags.length > 0 ? (
              <View style={styles.tagManager}>
                <Text style={[styles.formText, { color: theme.text }]}>
                  manage tags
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
                      rename / merge
                    </Text>
                  </Pressable>
                  <Pressable style={styles.chip} onPress={applyTagDelete}>
                    <Text style={{ color: '#df8d9f', fontSize: 11 }}>
                      delete tag
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
            <View style={styles.stack}>
              {visibleJournals.map((journal) => (
                <View key={journal.id} style={styles.journalRow}>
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
                      member={memberById.get(journal.memberId)}
                      theme={theme}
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
                    load more ({sortedJournals.length - visibleJournals.length}{' '}
                    remaining)
                  </Text>
                </Pressable>
              ) : null}
              {sortedJournals.length === 0 && (
                <EmptyState
                  title="Nothing here yet"
                  message="Journal entries you write will appear here."
                  action="write a journal entry"
                  onPress={() => setModal('journal')}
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
                onPress={() => navigate('journal')}
              >
                ‹
              </ActionButton>
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                journal entry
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
                  {memberById.get(selectedJournal.memberId)?.name ??
                    '(unknown member)'}
                </Text>
                {selectedJournal.tags.length > 0 && (
                  <Text style={[styles.logTags, { color: theme.purpleText }]}>
                    {selectedJournal.tags.map((tag) => `#${tag}`).join('  ')}
                  </Text>
                )}
                {(selectedJournal.linkedMemberIds ?? []).length > 0 ? (
                  <View style={styles.chipRow}>
                    <Text style={[styles.muted, { color: theme.muted }]}>
                      linked:
                    </Text>
                    {(selectedJournal.linkedMemberIds ?? []).map((id) => {
                      const linked = memberById.get(id);
                      if (!linked) return null;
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
                            {linked.symbol} {linked.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
                <Text style={[styles.logNote, { color: theme.muted }]}>
                  {selectedJournal.notes || '(no notes)'}
                </Text>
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
                  ✦ edit entry
                </ActionButton>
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
                    Alert.alert('Delete this journal entry?', undefined, [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () => {
                          pushUndoSnapshot();
                          setData((current) => ({
                            ...current,
                            journals: current.journals.filter(
                              (j) => j.id !== selectedJournal.id,
                            ),
                          }));
                          navigate('journal');
                          setNotice('Journal entry deleted.');
                        },
                      },
                    ]);
                  }}
                >
                  ▱ delete entry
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
                onPress={() => navigate('home')}
              >
                ‹
              </ActionButton>
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                front timeline
              </Text>
            </View>
            {frontOverview.ongoing.length > 0 ? (
              <View
                style={[
                  styles.settingsCard,
                  { backgroundColor: theme.surface, padding: 13, gap: 8 },
                ]}
              >
                <Text style={[styles.muted, { color: theme.muted }]}>
                  currently fronting
                </Text>
                {frontOverview.ongoing.map((entry) => (
                  <View key={entry.memberId} style={styles.frontActivityRow}>
                    <Avatar member={entry.member} customSize={32} />
                    <View style={styles.frontActivityCopy}>
                      <Text
                        style={[
                          styles.frontActivityName,
                          { color: theme.text },
                        ]}
                        numberOfLines={1}
                      >
                        {entry.member.name}
                      </Text>
                      <Text
                        style={[styles.muted, { color: theme.muted }]}
                        numberOfLines={1}
                      >
                        {entry.startedAt
                          ? `since ${formatDate(entry.startedAt)} · ${formatTime(entry.startedAt)} · ${formatDuration(entry.durationMs)}`
                          : 'fronting'}
                      </Text>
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
                              applyEndFronting(data),
                              'Fronting ended.',
                            ),
                        },
                      ],
                    );
                  }}
                >
                  end all fronting
                </ActionButton>
              </View>
            ) : null}
            <SectionTitle theme={theme}>
              front entries · {frontOverview.entries.length}
            </SectionTitle>
            {frontOverview.entries.length === 0 ? (
              <EmptyState
                title="No front entries yet"
                message="Set who is fronting from the home screen to start a session."
                action="back to home"
                onPress={() => navigate('home')}
                theme={theme}
              />
            ) : (
              <View style={styles.stack}>
                {frontOverview.entries.map((entry) => (
                  <View
                    key={entry.id}
                    style={[
                      styles.journalDetailCard,
                      { backgroundColor: theme.surface },
                    ]}
                  >
                    <View style={styles.frontActivityRow}>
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
                          {entry.ongoing ? ' · ongoing' : ''}
                        </Text>
                        <Text style={[styles.muted, { color: theme.muted }]}>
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
                          {entry.ongoing
                            ? `ongoing · ${formatDuration(entry.durationMs)}`
                            : formatDuration(entry.durationMs)}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        {screen === 'settings' && (
          <>
            <Header title="settings" theme={theme} />
            <SectionTitle theme={theme}>system profile</SectionTitle>
            <View
              style={[styles.settingsCard, { backgroundColor: theme.surface }]}
            >
              <View style={styles.settingsForm}>
                {data.systemProfile.avatarUrl ? (
                  <Image
                    source={{ uri: data.systemProfile.avatarUrl }}
                    style={styles.systemAvatarLarge}
                    accessibilityLabel={`${systemDisplayName} avatar preview`}
                  />
                ) : null}
                {[
                  ['name', `${data.settings.systemTerm} name`],
                  ['pronouns', 'pronouns'],
                  ['tag', 'tag'],
                  ['description', 'description'],
                  ['avatarUrl', 'avatar URL'],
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
                      value={data.systemProfile[key]}
                      onChangeText={(value) =>
                        updateSystemProfile({ [key]: value })
                      }
                      placeholder={label}
                      placeholderTextColor={theme.muted}
                      autoCapitalize="none"
                      style={[
                        styles.formInput,
                        {
                          backgroundColor: theme.background,
                          borderColor: theme.border,
                          color: theme.text,
                        },
                      ]}
                    />
                  </View>
                ))}
                {data.systemProfile.avatarUrl ? (
                  <Pressable
                    onPress={() => updateSystemProfile({ avatarUrl: '' })}
                  >
                    <Text
                      style={[styles.purpleText, { color: theme.purpleText }]}
                    >
                      remove avatar
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
            <SectionTitle theme={theme}>appearance</SectionTitle>
            <View
              style={[styles.settingsCard, { backgroundColor: theme.surface }]}
            >
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  dark mode
                </Text>
                <Switch
                  value={data.settings.darkMode}
                  onValueChange={(darkMode) =>
                    setData((current) => ({
                      ...current,
                      settings: { ...current.settings, darkMode },
                    }))
                  }
                  trackColor={{ false: '#4a465a', true: data.settings.accent }}
                />
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  high contrast
                </Text>
                <Switch
                  value={data.settings.highContrast === true}
                  onValueChange={(highContrast) =>
                    setData((current) => ({
                      ...current,
                      settings: { ...current.settings, highContrast },
                    }))
                  }
                  trackColor={{ false: '#4a465a', true: data.settings.accent }}
                />
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  accent color
                </Text>
                <View style={styles.swatches}>
                  {profileColors.map((color) => (
                    <Pressable
                      key={color}
                      accessibilityLabel={`Set accent ${color}`}
                      onPress={() =>
                        setData((current) => ({
                          ...current,
                          settings: { ...current.settings, accent: color },
                        }))
                      }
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
                  fronting mode
                </Text>
                <View style={styles.chipRow}>
                  {[
                    ['single', 'single front'],
                    ['multiple', 'multiple'],
                  ].map(([value, label]) => (
                    <Pressable
                      key={value}
                      style={[
                        styles.chip,
                        (data.settings.frontingMode ?? 'multiple') === value &&
                          styles.chipActive,
                      ]}
                      accessibilityRole="switch"
                      accessibilityState={{
                        checked:
                          (data.settings.frontingMode ?? 'multiple') === value,
                      }}
                      onPress={() =>
                        setData((current) => ({
                          ...current,
                          settings: {
                            ...current.settings,
                            frontingMode: value,
                          },
                        }))
                      }
                    >
                      <Text style={[styles.formText, { color: theme.text }]}>
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={styles.settingsRow}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  check-in reminders
                </Text>
                <Switch
                  value={data.settings.checkInReminders === true}
                  onValueChange={(checkInReminders) =>
                    setData((current) => ({
                      ...current,
                      settings: { ...current.settings, checkInReminders },
                    }))
                  }
                  trackColor={{ false: '#4a465a', true: data.settings.accent }}
                />
              </View>
              {data.settings.checkInReminders ? (
                <View style={styles.settingsRow}>
                  <Text style={[styles.settingText, { color: theme.text }]}>
                    remind every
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
                        onPress={() =>
                          setData((current) => ({
                            ...current,
                            settings: {
                              ...current.settings,
                              checkInIntervalHours: hours,
                            },
                          }))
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
              archived members · {data.archivedMembers.length}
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
                      onPress={() => {
                        pushUndoSnapshot();
                        setData((current) =>
                          applyRestoreArchivedMember(current, member.id),
                        );
                        setNotice('Member restored.');
                      }}
                    >
                      <Text
                        style={[styles.purpleText, { color: theme.purpleText }]}
                      >
                        restore
                      </Text>
                    </Pressable>
                    <Pressable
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
                                pushUndoSnapshot();
                                setData((current) =>
                                  permanentlyDeleteMember(current, member.id),
                                );
                                setNotice(
                                  'Archived member permanently deleted.',
                                );
                              },
                            },
                          ],
                        )
                      }
                    >
                      <Text style={styles.dangerText}>delete permanently</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </View>
            <SectionTitle theme={theme}>
              recently deleted · {deletedMembers.length}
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
                      onPress={() => {
                        pushUndoSnapshot();
                        setData((current) =>
                          restoreDeletedMember(current, member.id),
                        );
                        setNotice('Member restored from recently deleted.');
                      }}
                    >
                      <Text
                        style={[styles.purpleText, { color: theme.purpleText }]}
                      >
                        restore
                      </Text>
                    </Pressable>
                    <Pressable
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
                                pushUndoSnapshot();
                                setData((current) =>
                                  permanentlyDeleteMember(current, member.id),
                                );
                                setNotice('Member permanently deleted.');
                              },
                            },
                          ],
                        )
                      }
                    >
                      <Text style={styles.dangerText}>delete permanently</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </View>
            <SectionTitle theme={theme}>data</SectionTitle>
            <View
              style={[styles.settingsCard, { backgroundColor: theme.surface }]}
            >
              {undoCount > 0 ? (
                <Pressable style={styles.settingAction} onPress={undoLast}>
                  <Text style={[styles.settingText, { color: theme.text }]}>
                    undo last change
                  </Text>
                </Pressable>
              ) : null}
              <Pressable style={styles.settingAction} onPress={exportData}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  export backup
                </Text>
              </Pressable>
              <Pressable style={styles.settingAction} onPress={importData}>
                <Text style={[styles.settingText, { color: theme.text }]}>
                  import backup
                </Text>
              </Pressable>
              <Pressable style={styles.settingAction} onPress={clearData}>
                <Text style={styles.dangerText}>clear local data</Text>
              </Pressable>
            </View>
            <SectionTitle theme={theme}>about</SectionTitle>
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
                offline by design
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
                take the quick tour →
              </Text>
            </Pressable>
            <Text style={[styles.privacyNote, { color: theme.muted }]}>
              Data stays on this device and is not app-encrypted. Protect your
              device with its screen lock.
            </Text>
          </>
        )}
      </ScrollView>

      <View
        style={[
          styles.bottomNav,
          { backgroundColor: theme.background, borderTopColor: theme.border },
        ]}
      >
        {tabs.map(([id, icon]) => (
          <Pressable
            key={id}
            style={styles.tab}
            onPress={() => navigate(id)}
            accessibilityRole="tab"
            accessibilityLabel={id}
            accessibilityState={{
              selected:
                screen === id || (screen === 'member' && id === 'members'),
            }}
          >
            <Text
              style={[
                styles.tabIcon,
                screen === id || (screen === 'member' && id === 'members')
                  ? { color: theme.purpleText }
                  : { color: theme.muted },
              ]}
            >
              {icon}
            </Text>
            <Text
              style={[
                styles.tabLabel,
                screen === id || (screen === 'member' && id === 'members')
                  ? { color: theme.purpleText, fontWeight: '700' }
                  : { color: theme.muted },
              ]}
            >
              {id}
            </Text>
            <View
              style={[
                styles.tabIndicator,
                screen === id || (screen === 'member' && id === 'members')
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
        initialJournal={
          editingJournalId
            ? (data.journals.find((j) => j.id === editingJournalId) ?? null)
            : null
        }
        onClose={() => {
          setModal(null);
          setEditingJournalId(null);
        }}
        onSaveJournal={saveJournal}
        onSaveMember={saveMember}
        onSaveProfile={saveProfile}
      />
      {tutorialStep !== null && (
        <TutorialModal
          step={tutorialStep}
          onNext={advanceTutorial}
          onSkip={finishTutorial}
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

function TutorialModal({ step, onNext, onSkip }) {
  const currentStep = tutorialSteps[step];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onSkip}>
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
          <View style={styles.tutorialActions}>
            <Pressable onPress={onSkip} style={styles.textButton}>
              <Text style={styles.purpleText}>skip tour</Text>
            </Pressable>
            <ActionButton
              style={styles.primaryButton}
              onPress={onNext}
              textColor="#fff"
            >
              {step === tutorialSteps.length - 1 ? 'finish' : 'next'}
            </ActionButton>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function LogCard({ log, member, onPress, detailed = false, theme = palette }) {
  if (!member) return null;
  return (
    <Pressable
      onPress={onPress}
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
          {member.name}
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.logNote, { color: theme.muted }]}
        >
          {log.notes || 'fronted'}
        </Text>
        {detailed && log.tags.length > 0 && (
          <Text style={[styles.logTags, { color: theme.purpleText }]}>
            {log.tags.map((tag) => `#${tag}`).join('  ')}
          </Text>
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

function EntryModal({
  visible,
  type,
  members,
  selectedMember,
  selectedMemberId,
  initialJournal,
  onClose,
  onSaveJournal,
  onSaveMember,
  onSaveProfile,
}) {
  const [memberId, setMemberId] = useState('');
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
  const [linkedMemberIds, setLinkedMemberIds] = useState([]);
  const [when, setWhen] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    const journalMemberId = initialJournal?.memberId;
    setMemberId(
      journalMemberId && members.some((member) => member.id === journalMemberId)
        ? journalMemberId
        : selectedMemberId &&
            members.some((member) => member.id === selectedMemberId)
          ? selectedMemberId
          : (members[0]?.id ?? ''),
    );
    setNotes(initialJournal?.notes ?? '');
    setTags(initialJournal?.tags.join(', ') ?? '');
    setLinkedMemberIds(initialJournal?.linkedMemberIds ?? []);
    setWhen(toLocalInputValue(initialJournal?.timestamp ?? undefined));
    setPronouns(selectedMember?.pronouns ?? '');
    setBirthday(selectedMember?.birthday ?? '');
    setName(selectedMember?.name ?? '');
    setRole(selectedMember?.role ?? '');
    setColor(selectedMember?.color ?? '#895bfa');
    setSymbolColor(selectedMember?.symbolColor ?? '#895bfa');
    setLayout(selectedMember?.layout ?? 'centered');
    setAppearance(selectedMember?.appearance ?? {});
    setFields(selectedMember?.fields ?? []);
    setError('');
  }, [
    visible,
    type,
    members,
    selectedMember,
    selectedMemberId,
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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <ScrollView
          contentContainerStyle={styles.modalScroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.modalCard}>
            <Header
              title={
                isJournal
                  ? initialJournal
                    ? 'edit journal'
                    : 'new journal'
                  : isProfile
                    ? 'customize profile'
                    : 'add member'
              }
              action={
                <ActionButton style={styles.closeButton} onPress={onClose}>
                  ×
                </ActionButton>
              }
            />
            {isProfile && selectedMember ? (
              <>
                <Text style={styles.formLabel}>name</Text>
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
                <Text style={styles.formLabel}>pronouns · optional</Text>
                <TextInput
                  value={pronouns}
                  onChangeText={setPronouns}
                  placeholder="e.g. she/her"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                />
                <Text style={styles.formLabel}>birthday · optional</Text>
                <TextInput
                  value={birthday}
                  onChangeText={setBirthday}
                  placeholder="e.g. March 14"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                />
                <Text style={styles.formLabel}>profile color · hex</Text>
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
                />
                {hexErrors.color ? (
                  <Text style={styles.errorText}>{hexErrors.color}</Text>
                ) : null}
                <Text style={styles.formLabel}>symbol color · hex</Text>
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
                />
                {hexErrors.symbolColor ? (
                  <Text style={styles.errorText}>{hexErrors.symbolColor}</Text>
                ) : null}
                <Text style={styles.formLabel}>profile appearance</Text>
                <View style={styles.profileAppearanceFields}>
                  {[
                    ['backgroundColor', 'background'],
                    ['surfaceColor', 'card background'],
                    ['textColor', 'body text'],
                    ['mutedColor', 'secondary text'],
                    ['nameColor', 'name'],
                    ['roleColor', 'role'],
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
                        style={[
                          styles.formInput,
                          !appearanceColorValid(key) && styles.inputInvalid,
                        ]}
                      />
                    </View>
                  ))}
                </View>
                <View style={styles.profileAppearanceFields}>
                  {[
                    ['avatarSize', 'avatar size', 48, 240, 8],
                    ['nameSize', 'name size', 12, 48, 2],
                    ['roleSize', 'role size', 8, 32, 1],
                    ['spacing', 'section spacing', 0, 48, 2],
                  ].map(([key, label, min, max, step]) => (
                    <View key={key} style={styles.profileStepper}>
                      <Text style={styles.profileControlLabel}>{label}</Text>
                      <View style={styles.stepperRow}>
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
                <Text style={styles.formLabel}>layout</Text>
                <View style={styles.profileLayoutChoices}>
                  {profileLayouts.map((option) => (
                    <Pressable
                      key={option}
                      onPress={() => setLayout(option)}
                      style={[
                        styles.memberChoice,
                        layout === option && styles.memberChoiceSelected,
                      ]}
                    >
                      <Text style={styles.formText}>{option}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={styles.customFieldsHeading}>
                  <Text style={styles.formLabel}>custom fields</Text>
                  <Pressable onPress={addProfileField}>
                    <Text style={styles.purpleText}>add field +</Text>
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
                        ['color', 'text'],
                        ['backgroundColor', 'background'],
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
                            style={styles.formInput}
                          />
                        </View>
                      ))}
                      {[
                        ['fontSize', 'font size', 10, 48, 1],
                        ['minHeight', 'height', 48, 500, 8],
                      ].map(([key, label, min, max, step]) => (
                        <View key={key} style={styles.profileStepper}>
                          <Text style={styles.profileControlLabel}>
                            {label}
                          </Text>
                          <View style={styles.stepperRow}>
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
                          <Text style={styles.formText}>{width} width</Text>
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
                <ActionButton
                  style={[
                    styles.primaryButton,
                    !profileFormValid && styles.disabledButton,
                  ]}
                  onPress={() =>
                    profileFormValid &&
                    onSaveProfile(selectedMember.id, {
                      name: name.trim(),
                      role: role.trim() || 'member',
                      pronouns: pronouns.trim(),
                      birthday: birthday.trim(),
                      color: color.toLowerCase(),
                      symbolColor: symbolColor.toLowerCase(),
                      layout,
                      appearance,
                      fields,
                    })
                  }
                >
                  save profile
                </ActionButton>
              </>
            ) : isJournal ? (
              members.length === 0 ? (
                <EmptyState
                  title="Add a member first"
                  message="Then you can write a journal entry."
                  action="close"
                  onPress={onClose}
                />
              ) : (
                <>
                  <Text style={styles.formLabel}>which member?</Text>
                  <View style={styles.memberChoices}>
                    {members.map((member) => (
                      <Pressable
                        key={member.id}
                        onPress={() => setMemberId(member.id)}
                        style={[
                          styles.memberChoice,
                          member.id === memberId && styles.memberChoiceSelected,
                        ]}
                      >
                        <Text style={styles.formText}>
                          {member.symbol} {member.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <Text style={styles.formLabel}>
                    linked members · optional
                  </Text>
                  <View style={styles.memberChoices}>
                    {members
                      .filter((member) => member.id !== memberId)
                      .map((member) => (
                        <Pressable
                          key={member.id}
                          accessibilityRole="switch"
                          accessibilityState={{
                            checked: linkedMemberIds.includes(member.id),
                          }}
                          accessibilityLabel={`Link ${member.name}`}
                          onPress={() =>
                            setLinkedMemberIds((current) =>
                              current.includes(member.id)
                                ? current.filter((id) => id !== member.id)
                                : [...current, member.id],
                            )
                          }
                          style={[
                            styles.memberChoice,
                            linkedMemberIds.includes(member.id) &&
                              styles.memberChoiceSelected,
                          ]}
                        >
                          <Text style={styles.formText}>
                            {member.symbol} {member.name}
                          </Text>
                        </Pressable>
                      ))}
                  </View>
                  <Text style={styles.formLabel}>entry</Text>
                  <TextInput
                    multiline
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="What would you like to remember?"
                    placeholderTextColor={palette.muted}
                    style={[styles.formInput, styles.formTextarea]}
                  />
                  <Text style={styles.formLabel}>tags · comma separated</Text>
                  <TextInput
                    value={tags}
                    onChangeText={setTags}
                    placeholder="e.g. school, home"
                    placeholderTextColor={palette.muted}
                    style={styles.formInput}
                  />
                  <Text style={styles.formLabel}>
                    date and time · local, e.g. 2026-01-15T09:30
                  </Text>
                  <TextInput
                    value={when}
                    onChangeText={setWhen}
                    placeholder="2026-01-15T09:30"
                    placeholderTextColor={palette.muted}
                    autoCapitalize="none"
                    style={styles.formInput}
                  />
                  {error ? <Text style={styles.errorText}>{error}</Text> : null}
                  <ActionButton
                    style={styles.primaryButton}
                    onPress={() =>
                      onSaveJournal(
                        memberId,
                        notes,
                        tags,
                        linkedMemberIds,
                        when,
                      )
                    }
                  >
                    {initialJournal ? 'save journal' : 'save journal'}
                  </ActionButton>
                </>
              )
            ) : (
              <>
                <Text style={styles.formLabel}>name</Text>
                <TextInput
                  autoFocus
                  value={name}
                  onChangeText={setName}
                  placeholder="member name"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                />
                <Text style={styles.formLabel}>role · optional</Text>
                <TextInput
                  value={role}
                  onChangeText={setRole}
                  placeholder="e.g. protector"
                  placeholderTextColor={palette.muted}
                  style={styles.formInput}
                />
                <ActionButton
                  style={styles.primaryButton}
                  onPress={() => onSaveMember(name, role)}
                >
                  add to system
                </ActionButton>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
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

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: palette.background },
  centered: {
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
    backgroundColor: palette.background,
  },
  skeletonScreen: {
    flex: 1,
    gap: 12,
    paddingHorizontal: 19,
    paddingTop: Platform.OS === 'android' ? 45 : 55,
    backgroundColor: palette.background,
  },
  skeletonBlock: {
    borderRadius: 14,
    backgroundColor: '#211e31',
  },
  skeletonTitle: { width: '54%', height: 31, marginBottom: 8 },
  skeletonOverview: { height: 104, marginBottom: 7, borderRadius: 18 },
  skeletonActions: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  skeletonAction: { flex: 1, height: 78 },
  skeletonRow: { height: 68, borderRadius: 17 },
  content: {
    paddingHorizontal: 19,
    paddingTop: Platform.OS === 'android' ? 18 : 12,
    paddingBottom: 30,
  },
  header: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  headerTitle: {
    color: palette.text,
    fontSize: 25,
    fontWeight: '500',
    letterSpacing: -0.5,
    lineHeight: 27,
  },
  headerStar: { color: palette.purpleText, fontSize: 27 },
  brandTitle: {
    color: palette.text,
    fontSize: 34,
    fontWeight: '400',
    letterSpacing: -1,
  },
  muted: { color: palette.muted, fontSize: 11 },
  purpleText: { color: palette.purpleText, fontSize: 11 },
  welcome: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: palette.background,
  },
  welcomeStar: {
    marginBottom: 17,
    color: '#b59dff',
    fontSize: 86,
    textShadowColor: '#805bea',
    textShadowRadius: 28,
  },
  welcomeRule: {
    width: 170,
    height: 1,
    marginTop: 27,
    marginBottom: 13,
    backgroundColor: '#514273',
  },
  welcomeCaption: { color: palette.muted, fontSize: 10 },
  welcomeButton: { width: '88%', marginTop: 45 },
  textButton: { marginTop: 14, padding: 8 },
  button: {
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: palette.surfaceRaised,
  },
  buttonText: { color: '#d8d1eb', fontSize: 11, textAlign: 'center' },
  pressed: { opacity: 0.75 },
  primaryButton: {
    marginTop: 14,
    borderRadius: 999,
    backgroundColor: palette.accent,
  },
  overviewCard: {
    minHeight: 150,
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 12,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 20,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 20,
    backgroundColor: palette.surface,
  },
  overviewText: { flex: 1 },
  overviewCount: { color: palette.text, fontSize: 21, marginBottom: 2 },
  chart: { color: palette.accent, fontSize: 37, opacity: 0.8 },
  frontActivity: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: 10,
    width: '100%',
  },
  frontActivityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  frontActivityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
    width: '100%',
  },
  frontActivityName: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  frontActivityCopy: {
    flex: 1,
    gap: 2,
  },
  fronterPickerWrap: {
    width: '100%',
    marginBottom: 8,
  },
  fronterChips: {
    gap: 8,
    paddingRight: 4,
  },
  fronterChip: {
    minWidth: 48,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 24,
    borderWidth: 2,
    backgroundColor: 'rgba(24, 22, 38, 0.3)',
  },
  fronterChipActive: {
    backgroundColor: 'rgba(174, 142, 255, 0.15)',
    borderWidth: 3,
  },
  chipSymbol: {
    fontSize: 16,
    fontWeight: '700',
  },
  chipName: {
    fontSize: 12,
    fontWeight: '500',
    maxWidth: 120,
  },
  chipNameActive: {
    fontWeight: '700',
  },
  chipActiveMark: {
    color: '#1d7a4c',
    fontSize: 9,
    fontWeight: '600',
  },
  quickActions: { flexDirection: 'row', gap: 10 },
  quickAction: {
    flex: 1,
    minHeight: 88,
    gap: 6,
    paddingHorizontal: 4,
    borderColor: palette.border,
    borderWidth: 1,
    backgroundColor: palette.surface,
  },
  actionIcon: { color: '#ad98f0', fontSize: 21 },
  stack: { gap: 9 },
  logCard: {
    minHeight: 67,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 16,
    backgroundColor: palette.surface,
  },
  logCardDetailed: { minHeight: 89, alignItems: 'flex-start' },
  journalDetailCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  timelineEntry: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  timelineDuration: {
    fontSize: 11,
    fontWeight: '500',
    color: '#b29aff',
  },
  logCopy: { flex: 1, gap: 3 },
  memberName: { color: '#e8e3f7', fontSize: 12, fontWeight: '500' },
  logNote: { color: '#928ca7', fontSize: 10 },
  logDate: { color: '#837d9a', fontSize: 9 },
  logTags: { color: '#ad98f0', fontSize: 9 },
  logTime: { color: '#89839e', fontSize: 9 },
  chevron: { color: '#a08dd9', fontSize: 20 },
  memberRole: { color: '#9a94af', fontSize: 10 },
  lastActive: { color: '#817b96', fontSize: 9 },
  search: {
    minHeight: 43,
    marginBottom: 13,
    paddingHorizontal: 13,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 14,
    backgroundColor: palette.surface,
    color: palette.text,
    fontSize: 12,
  },
  memberRow: {
    minHeight: 71,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 10,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 16,
    backgroundColor: palette.surface,
  },
  memberCopy: { flex: 1, gap: 3 },
  addButton: {
    width: 39,
    height: 39,
    minHeight: 39,
    borderRadius: 22,
    color: palette.purpleText,
    fontSize: 22,
    backgroundColor: 'rgba(137,91,250,0.2)',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 12,
    gap: 10,
  },
  profileSpace: {
    width: '100%',
    gap: 16,
    padding: 16,
    borderWidth: 1,
    borderRadius: 22,
  },
  profileHero: { alignItems: 'center', paddingVertical: 8 },
  profileHeroBanner: {
    minHeight: 200,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 20,
  },
  profileHeroCompact: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
  },
  profileHeroCanvas: {
    minHeight: 180,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 18,
    padding: 16,
    borderWidth: 1,
    borderRadius: 16,
  },
  profileIdentity: { alignItems: 'center' },
  profileIdentityCompact: { alignItems: 'flex-start' },
  profileNameCompact: { marginTop: 0 },
  profileFields: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  profileFieldHalf: { width: '48%', minWidth: '48%', flexGrow: 0 },
  profileField: {
    minWidth: '46%',
    flexGrow: 1,
    gap: 5,
    padding: 11,
    borderWidth: 1,
    borderRadius: 13,
  },
  profileName: {
    marginTop: 12,
    marginBottom: 3,
    color: palette.text,
    fontSize: 21,
  },
  statusCard: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 15,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 16,
    backgroundColor: palette.surface,
  },
  statusValue: { marginTop: 7, color: '#d7d1eb', fontSize: 11 },
  notesInput: {
    minHeight: 95,
    padding: 13,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 14,
    color: palette.text,
    fontSize: 12,
    textAlignVertical: 'top',
  },
  profileActions: { flexDirection: 'row', gap: 9 },
  pillAction: { flex: 1, borderWidth: 1, borderColor: palette.border },
  filters: { flexDirection: 'row', gap: 7, marginBottom: 13 },
  filterButton: {
    flex: 1,
    minHeight: 34,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
    backgroundColor: palette.surface,
  },
  filterText: { color: '#e5e0f2', fontSize: 10, textTransform: 'lowercase' },
  settingsCard: {
    overflow: 'hidden',
    marginBottom: 8,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 15,
    backgroundColor: palette.surface,
  },
  settingsRow: {
    minHeight: 51,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 13,
    borderBottomColor: 'rgba(183,162,255,0.08)',
    borderBottomWidth: 1,
  },
  settingText: { color: '#d7d1e9', fontSize: 11 },
  swatches: { flexDirection: 'row', gap: 8 },
  swatch: { width: 17, height: 17, borderRadius: 9 },
  swatchSelected: { borderWidth: 2, borderColor: '#fff' },
  settingAction: {
    minHeight: 43,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomColor: 'rgba(183,162,255,0.08)',
    borderBottomWidth: 1,
  },
  dangerText: { color: '#df8d9f', fontSize: 11 },
  aboutCard: {
    minHeight: 45,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 13,
  },
  privacyNote: {
    marginTop: 7,
    color: palette.muted,
    fontSize: 9,
    lineHeight: 14,
  },
  bottomNav: {
    minHeight: 62,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 20 : 8,
    borderTopColor: palette.border,
    borderTopWidth: 1,
    backgroundColor: palette.background,
  },
  tab: { minWidth: 58, minHeight: 48, alignItems: 'center', gap: 2 },
  tabIndicator: { width: 22, height: 3, borderRadius: 2, marginTop: 1 },
  tabIcon: { color: '#857f9d', fontSize: 19 },
  tabLabel: { color: '#817b96', fontSize: 9, textTransform: 'lowercase' },
  tabActive: { color: '#b29aff' },
  emptyState: { alignItems: 'center', padding: 30, gap: 8 },
  emptyStar: { color: '#aa95f0', fontSize: 28 },
  notice: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    backgroundColor: '#211a37',
  },
  noticeText: { flex: 1, color: '#ded5ff', fontSize: 10 },
  noticeClose: { color: '#c3b6ed', fontSize: 19 },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(4,4,10,0.8)',
  },
  modalScroll: { flexGrow: 1, justifyContent: 'center', padding: 18 },
  modalCard: {
    padding: 19,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 20,
    backgroundColor: '#151322',
  },
  closeButton: {
    width: 34,
    height: 34,
    minHeight: 34,
    backgroundColor: 'transparent',
    fontSize: 21,
  },
  formLabel: { marginTop: 11, marginBottom: 7, color: '#b8b2cd', fontSize: 11 },
  formText: { color: '#d9d3e9', fontSize: 11 },
  formInput: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 12,
    backgroundColor: '#0c0b15',
    color: palette.text,
    fontSize: 12,
  },
  formTextarea: { minHeight: 85, paddingTop: 11, textAlignVertical: 'top' },
  inputInvalid: { borderColor: '#e394a8', borderWidth: 2 },
  disabledButton: { opacity: 0.45 },
  memberChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  memberChoice: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 18,
    backgroundColor: palette.surface,
  },
  memberChoiceSelected: {
    borderColor: palette.accent,
    backgroundColor: '#2a2142',
  },
  profileLayoutChoices: { flexDirection: 'row', gap: 6 },
  customFieldsHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  customFieldCard: {
    gap: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 13,
    backgroundColor: palette.surfaceRaised,
  },
  customFieldRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  customFieldLabel: { flex: 0.8 },
  customFieldValue: { flex: 1.2 },
  removeField: { color: '#e394a8', fontSize: 23, paddingHorizontal: 5 },
  profileAppearanceFields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  profileColorField: { flex: 1, minWidth: '30%', gap: 5 },
  profileControlLabel: { color: palette.muted, fontSize: 10 },
  profileStepper: { flex: 1, minWidth: '43%', gap: 5 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  stepperButton: {
    width: 30,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: 'rgba(137,91,250,0.2)',
  },
  stepperValue: {
    flex: 1,
    color: palette.text,
    fontSize: 10,
    textAlign: 'center',
  },
  fieldWidthChoices: { flexDirection: 'row', gap: 8 },
  recoveryButton: { width: '80%', backgroundColor: palette.accent },
  tutorialBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 22,
    backgroundColor: 'rgba(4,4,10,0.8)',
  },
  tutorialCard: {
    gap: 13,
    padding: 20,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 20,
    backgroundColor: '#151322',
  },
  tutorialProgress: { flexDirection: 'row', gap: 6 },
  tutorialSegment: {
    height: 3,
    flex: 1,
    borderRadius: 2,
    backgroundColor: 'rgba(183,162,255,0.16)',
  },
  tutorialSegmentActive: { backgroundColor: palette.accent },
  tutorialTitle: { color: palette.text, fontSize: 21, fontWeight: '500' },
  tutorialCopy: { color: '#a7a1bb', fontSize: 12, lineHeight: 19 },
  tutorialActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorText: { color: '#f1a0b0', fontSize: 12 },
  headerActionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginVertical: 8,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 999,
  },
  chipActive: { backgroundColor: 'rgba(137, 91, 250, 0.22)' },
  bulkBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginVertical: 8,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 14,
  },
  bulkTagInput: { minWidth: 110, fontSize: 12 },
  duplicateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    marginVertical: 8,
    borderColor: 'rgba(209, 138, 85, 0.4)',
    borderWidth: 1,
    borderRadius: 14,
  },
  journalRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  loadMore: { alignItems: 'center', paddingVertical: 12 },
  tagManager: { gap: 6, marginVertical: 8 },
  statsCard: { gap: 6, padding: 14, borderRadius: 16 },
  recoveryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
  },
  settingsForm: { gap: 12, padding: 13 },
  systemAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderColor: palette.accent,
    borderWidth: 2,
  },
  systemAvatarLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderColor: palette.accent,
    borderWidth: 2,
  },
  frontingBadge: {
    color: '#48c991',
    backgroundColor: 'rgba(72, 201, 145, 0.15)',
    fontSize: 9,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  pinnedStar: { color: '#e8c96a', fontSize: 19, paddingHorizontal: 4 },
  checkInBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginBottom: 14,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 16,
  },
});

export default App;
