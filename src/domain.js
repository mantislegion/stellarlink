export const STORAGE_KEY = "stellarlink.data.v3";
export const LEGACY_STORAGE_KEYS = ["stellarlink.data.v2", "stellarlink.data.v1"];

const memberSymbols = ["✦", "☾", "◈", "✿", "❋", "☼"];
const UNDO_LIMIT = 20;
export const MAX_BACKUP_BYTES = 25 * 1024 * 1024;
export const MAX_IMPORT_MEMBERS = 10000;
export const MAX_IMPORT_ENTRIES = 100000;
export const MAX_SYSTEM_TAG_LENGTH = 12;
export const fontChoices = [
  "system-ui",
  "Arial, sans-serif",
  "Courier New, monospace",
  "Georgia, serif",
];
const maxTermLength = 24;
const maxProfileNameLength = 120;
const maxProfilePronounsLength = 80;
const maxAvatarUrlLength = 2048;
export const MAX_AVATAR_DATA_LENGTH = 800000;
const maxEntryTitleLength = 120;
const maxSessionNoteLength = 280;
const maxSessionTags = 10;
const maxSessionTagLength = 40;
const maxProfileTextLength = 400;
export const profileLayouts = ["centered", "compact", "banner", "canvas"];
export const memberCardSizes = ["compact", "comfortable", "large"];
export const profileColors = [
  "#895bfa",
  "#6359d9",
  "#5479d5",
  "#648eac",
  "#9c719c",
  "#d17b9a",
  "#d28a55",
  "#4f9c84",
];

// Example field definitions offered when a system has no custom fields yet.
// "Favorite color" ships as the first example; others can be added with one
// click from Settings.
export const exampleSystemFields = [
  { label: "Favorite color", example: true },
  { label: "Hobbies", example: true },
  { label: "Source", example: true },
  { label: "Triggers", example: true },
];

// V1 backups shipped with sample ("starter") members/logs baked in.
// These IDs exist only so the V1 migration path below can filter that
// seed data out of a user's real data. Do not use them anywhere else.
const starterMemberIds = new Set(["m-ell", "m-sab", "m-lil", "m-roy", "m-kit", "m-vio", "m-sun"]);
const starterLogIds = new Set(["l-1", "l-2", "l-3", "l-4", "l-5"]);
const defaultAccent = "#895bfa";
const validHexColor = /^#[\da-f]{6}$/i;
const isHexColor = (value) => typeof value === "string" && validHexColor.test(value);
const dataImagePrefix = /^data:image\/[a-z0-9.+-]+;base64,/i;
export function isValidAvatarValue(value) {
  if (typeof value !== "string") return false;
  if (value === "") return true;
  if (dataImagePrefix.test(value)) return value.length <= MAX_AVATAR_DATA_LENGTH;
  return value.length <= maxAvatarUrlLength;
}
function cleanAvatarValue(value) {
  return typeof value === "string" && isValidAvatarValue(value) ? value : "";
}
function normalizeSessionTags(tags) {
  const seen = new Set();
  const result = [];
  for (const raw of Array.isArray(tags) ? tags : []) {
    const tag = String(raw ?? "")
      .trim()
      .slice(0, maxSessionTagLength);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
    if (result.length >= maxSessionTags) break;
  }
  return result;
}
function normalizeSessionMeta(meta) {
  const source = meta && typeof meta === "object" ? meta : {};
  const note =
    typeof source.note === "string" ? source.note.trim().slice(0, maxSessionNoteLength) : "";
  return {
    note,
    tags: normalizeSessionTags(source.tags),
    approximate: source.approximate === true,
  };
}
const defaultAppearance = {
  backgroundColor: "#090812",
  surfaceColor: "#171524",
  textColor: "#eeeaff",
  mutedColor: "#918ba8",
  nameColor: "#eeeaff",
  roleColor: "#918ba8",
  avatarSize: 112,
  nameSize: 21,
  roleSize: 11,
  spacing: 16,
};
const defaultFieldStyle = {
  color: "#e6e1f8",
  backgroundColor: "#171524",
  fontSize: 12,
  width: "full",
  minHeight: 70,
};

const maxTemplates = 50;
const maxTemplateNameLength = 40;
const maxSystemFields = 40;
const maxFieldLabelLength = 40;

export const memberTermPresets = [
  { label: "member", plural: "members" },
  { label: "alter", plural: "alters" },
  { label: "headmate", plural: "headmates" },
  { label: "system mate", plural: "system mates" },
  { label: "person", plural: "people" },
  { label: "part", plural: "parts" },
  { label: "introject", plural: "introjects" },
  { label: "fragment", plural: "fragments" },
  { label: "identity", plural: "identities" },
  { label: "character", plural: "characters" },
  { label: "facet", plural: "facets" },
  { label: "shard", plural: "shards" },
];

export const systemTermPresets = [
  "system",
  "collective",
  "household",
  "constellation",
  "network",
  "cluster",
  "family",
];

// Pluralizes a custom terminology term for display. Handles the irregular
// cases a naive "add an s" gets wrong (person -> people, identity ->
// identities) and leaves already-plural words alone.
export function pluralizeTerm(term, fallback = "members") {
  const value = String(term ?? "").trim();
  if (!value) return fallback;
  const lower = value.toLowerCase();
  if (lower === "person") return matchTermCase(value, "people");
  if (lower === "identity") return matchTermCase(value, "identities");
  if (lower.endsWith("s")) return value;
  if (/[^aeiou]y$/i.test(value)) return `${value.slice(0, -1)}ies`;
  return `${value}s`;
}

function matchTermCase(source, target) {
  if (source === source.toUpperCase() && source !== source.toLowerCase()) {
    return target.toUpperCase();
  }
  if (source[0] === source[0].toUpperCase()) {
    return target[0].toUpperCase() + target.slice(1);
  }
  return target;
}
const maxMapNodes = 200;
const maxMapLinks = 400;
const maxMapLabelLength = 40;
const defaultTemplateAppearance = {
  backgroundColor: "#090812",
  surfaceColor: "#171524",
  textColor: "#eeeaff",
  mutedColor: "#918ba8",
  nameColor: "#eeeaff",
  roleColor: "#918ba8",
  avatarSize: 112,
  nameSize: 21,
  roleSize: 11,
  spacing: 16,
};

// Built-in profile layout templates shipped with the app. Custom templates
// live in state.profileTemplates so they travel with backups.
export const builtInProfileTemplates = [
  {
    id: "builtin-centered",
    name: "Centered",
    layout: "centered",
    appearance: { ...defaultTemplateAppearance },
    builtIn: true,
  },
  {
    id: "builtin-compact",
    name: "Compact",
    layout: "compact",
    appearance: {
      ...defaultTemplateAppearance,
      avatarSize: 64,
      nameSize: 18,
      roleSize: 10,
      spacing: 8,
    },
    builtIn: true,
  },
  {
    id: "builtin-banner",
    name: "Banner",
    layout: "banner",
    appearance: {
      ...defaultTemplateAppearance,
      backgroundColor: "#140f24",
      surfaceColor: "#1d1830",
      avatarSize: 132,
      spacing: 20,
    },
    builtIn: true,
  },
  {
    id: "builtin-canvas",
    name: "Canvas",
    layout: "canvas",
    appearance: {
      ...defaultTemplateAppearance,
      backgroundColor: "#0d0b18",
      surfaceColor: "#161326",
      avatarSize: 96,
      spacing: 24,
    },
    builtIn: true,
  },
];

export function createInitialState() {
  return {
    version: 3,
    members: [],
    logs: [],
    journals: [],
    archivedMembers: [],
    frontingMemberIds: [],
    frontingSessions: [],
    profileTemplates: [],
    systemMap: { links: [], positions: [] },
    systemFields: [],
    systemProfile: {
      name: "",
      pronouns: "",
      tag: "",
      description: "",
      avatarUrl: "",
      color: defaultAccent,
    },
    settings: {
      accent: defaultAccent,
      customGreeting: "",
      darkMode: true,
      highContrast: false,
      fontSize: 16,
      fontChoice: "system-ui",
      memberTerm: "member",
      systemTerm: "system",
      checkInReminders: false,
      checkInIntervalHours: 24,
      checkInLastSeenAt: "",
      showPinnedOnHome: true,
      memberCardSize: "comfortable",
    },
  };
}

export function createClearedState(state) {
  const initial = createInitialState();
  const settings = migrateSettings(state?.settings);
  return {
    ...initial,
    settings: {
      ...settings,
      darkMode: state?.settings?.darkMode === true,
      checkInLastSeenAt: "",
    },
  };
}

// Schema migration runner: each step upgrades a backup of one schema
// version to a validated v3 state. To add a future version, add its
// step here (and raise the dispatch in migrateState); earlier steps
// stay untouched.
const MIGRATION_STEPS = [
  { fromVersion: 3, migrate: migrateV3State },
  { fromVersion: 1, migrate: migrateLegacyState },
  { fromVersion: 2, migrate: migrateLegacyState },
];

export function migrateState(value) {
  if (!value || typeof value !== "object") {
    throw new Error("This file is not a valid Stellarlink backup.");
  }
  const overMemberCap =
    (Array.isArray(value.members) ? value.members.length : 0) +
      (Array.isArray(value.archivedMembers) ? value.archivedMembers.length : 0) >
    MAX_IMPORT_MEMBERS;
  const overEntryCap = ["logs", "journals", "frontingSessions"].some(
    (key) => Array.isArray(value[key]) && value[key].length > MAX_IMPORT_ENTRIES,
  );
  if (overMemberCap || overEntryCap) {
    throw new Error("This backup is too large to import.");
  }
  const step = MIGRATION_STEPS.find((candidate) => candidate.fromVersion === value.version);
  if (!step) {
    throw new Error("This file is not a valid Stellarlink backup.");
  }
  return step.migrate(value);
}

function migrateV3State(value) {
  if (!Array.isArray(value.members)) {
    throw new Error("This file is not a valid Stellarlink backup.");
  }
  const members = value.members.map((member, index) => {
    try {
      return migrateMember(member);
    } catch {
      throw memberError(member, index);
    }
  });
  const archivedMembers = (Array.isArray(value.archivedMembers) ? value.archivedMembers : []).map(
    (member, index) => {
      try {
        return migrateMember(member);
      } catch {
        throw memberError(member, members.length + index);
      }
    },
  );
  const knownIds = new Set([...members, ...archivedMembers].map((member) => member.id));
  const logs = (Array.isArray(value.logs) ? value.logs : []).map((log, index) => {
    try {
      return migrateEntry(log, knownIds);
    } catch (error) {
      throw entryError("log", index, error);
    }
  });
  const journals = (Array.isArray(value.journals) ? value.journals : []).map((journal, index) => {
    try {
      return migrateEntry(journal, knownIds);
    } catch (error) {
      throw entryError("journal", index, error);
    }
  });
  const activeIds = new Set(members.filter((member) => !member.deletedAt).map((m) => m.id));
  const frontingMemberIds = [
    ...new Set(
      (Array.isArray(value.frontingMemberIds) ? value.frontingMemberIds : []).filter(
        (id) => typeof id === "string" && activeIds.has(id),
      ),
    ),
  ];
  const frontingSessions = migrateFrontingSessions(
    value.frontingSessions,
    frontingMemberIds,
    logs,
    knownIds,
  );
  const settings = migrateSettings(value.settings);
  const openForFronters = new Set(
    frontingSessions
      .filter((session) => !session.endedAt && activeIds.has(session.memberId))
      .map((session) => session.memberId),
  );
  const allowedFronters = frontingMemberIds.filter((id) => openForFronters.has(id));
  const allowedSet = new Set(allowedFronters);
  const sessions = frontingSessions.map((session) =>
    !session.endedAt && !allowedSet.has(session.memberId)
      ? {
          ...session,
          endedAt: isParseable(session.startedAt) ? session.startedAt : new Date().toISOString(),
        }
      : session,
  );
  // Reconcile legacy per-member fields into the system-wide field list,
  // then store each member's value in fieldValues keyed by definition id.
  const systemFields = migrateSystemFields(value.systemFields, [...members, ...archivedMembers]);
  const reconcileAll = (list) =>
    list.map((member) => {
      const legacy = Array.isArray(member.fields) ? member.fields : [];
      if (legacy.length === 0) return member;
      const reconciled = reconcileMemberFields(member, systemFields);
      const merged = { ...member.fieldValues };
      for (const [id, val] of Object.entries(reconciled.fieldValues)) {
        if (!merged[id]) merged[id] = val;
      }
      return { ...member, fields: [], fieldValues: merged };
    });
  return validateState({
    version: 3,
    members: reconcileAll(members),
    logs,
    journals,
    archivedMembers: reconcileAll(archivedMembers),
    frontingMemberIds: allowedFronters,
    frontingSessions: sessions,
    profileTemplates: migrateProfileTemplates(value.profileTemplates),
    systemMap: migrateSystemMap(value.systemMap, knownIds),
    systemFields,
    systemProfile: migrateSystemProfile(value.systemProfile),
    settings,
  });
}

function migrateLegacyState(value) {
  if (
    ![1, 2].includes(value.version) ||
    !Array.isArray(value.members) ||
    !Array.isArray(value.logs)
  ) {
    throw new Error("This file is not a valid Stellarlink backup.");
  }

  const members = [];
  value.members.forEach((member, index) => {
    if (!member || typeof member !== "object") return;
    if (value.version === 1 && starterMemberIds.has(member.id)) return;
    try {
      members.push(migrateMember(member));
    } catch {
      throw memberError(member, index);
    }
  });
  if (members.length > MAX_IMPORT_MEMBERS) {
    throw new Error("This backup is too large to import.");
  }
  const memberIds = new Set(members.map((member) => member.id));
  const logs = [];
  value.logs.forEach((log, index) => {
    if (!log || typeof log !== "object") return;
    if (value.version === 1 && starterLogIds.has(log.id)) return;
    if (
      !memberIds.has(log.memberId) &&
      !(Array.isArray(log.linkedMemberIds) && log.linkedMemberIds.some((id) => memberIds.has(id)))
    ) {
      return;
    }
    try {
      logs.push(migrateEntry(log, memberIds));
    } catch (error) {
      throw entryError("log", index, error);
    }
  });

  return validateState({
    version: 3,
    members,
    logs,
    journals: [],
    archivedMembers: [],
    frontingMemberIds: [],
    frontingSessions: [],
    profileTemplates: [],
    systemMap: { links: [], positions: [] },
    systemFields: [],
    systemProfile: {
      name: "",
      pronouns: "",
      tag: "",
      description: "",
      avatarUrl: "",
      color: defaultAccent,
    },
    settings: migrateSettings(value.settings),
  });
}

export function validateState(value) {
  const invalid = (detail) => {
    throw new Error(`This file is not a valid Stellarlink backup: ${detail}.`);
  };
  if (!value || typeof value !== "object") invalid("expected a backup object");
  if (value.version !== 3) invalid("unsupported schema version");
  if (!Array.isArray(value.members)) invalid("members must be a list");
  if (!Array.isArray(value.logs)) invalid("logs must be a list");
  if (!Array.isArray(value.archivedMembers)) {
    invalid("archivedMembers must be a list");
  }
  if (!Array.isArray(value.frontingMemberIds)) {
    invalid("frontingMemberIds must be a list");
  }
  if (!Array.isArray(value.journals)) invalid("journals must be a list");
  if (value.frontingSessions !== undefined && !Array.isArray(value.frontingSessions)) {
    invalid("frontingSessions must be a list");
  }
  if (!value.settings || typeof value.settings !== "object") {
    invalid("settings are missing");
  }
  if (typeof value.settings.darkMode !== "boolean") {
    invalid("settings.darkMode must be true or false");
  }
  if (
    value.settings.customGreeting !== undefined &&
    (typeof value.settings.customGreeting !== "string" || value.settings.customGreeting.length > 60)
  ) {
    invalid("settings.customGreeting must be text of at most 60 characters");
  }
  if (!isHexColor(value.settings.accent)) {
    invalid("settings.accent must be a hex color");
  }
  if (
    value.settings.highContrast !== undefined &&
    typeof value.settings.highContrast !== "boolean"
  ) {
    invalid("settings.highContrast must be true or false");
  }
  if (value.settings.fontSize !== undefined && !inRange(value.settings.fontSize, 12, 24)) {
    invalid("settings.fontSize is out of range");
  }
  if (value.settings.fontChoice !== undefined && !allowedFontChoice(value.settings.fontChoice)) {
    invalid("settings.fontChoice is not a supported font");
  }
  if (value.settings.memberTerm !== undefined && !isValidTerm(value.settings.memberTerm)) {
    invalid("settings.memberTerm is invalid");
  }
  if (value.settings.systemTerm !== undefined && !isValidTerm(value.settings.systemTerm)) {
    invalid("settings.systemTerm is invalid");
  }
  if (
    value.settings.checkInReminders !== undefined &&
    typeof value.settings.checkInReminders !== "boolean"
  ) {
    invalid("settings.checkInReminders must be true or false");
  }
  if (
    value.settings.checkInIntervalHours !== undefined &&
    !inRange(value.settings.checkInIntervalHours, 1, 168)
  ) {
    invalid("settings.checkInIntervalHours is out of range");
  }
  if (
    value.settings.checkInLastSeenAt !== undefined &&
    !isTimestampOrEmpty(value.settings.checkInLastSeenAt)
  ) {
    invalid("settings.checkInLastSeenAt is invalid");
  }
  if (
    value.settings.showPinnedOnHome !== undefined &&
    typeof value.settings.showPinnedOnHome !== "boolean"
  ) {
    invalid("settings.showPinnedOnHome must be true or false");
  }
  if (
    value.settings.memberCardSize !== undefined &&
    !memberCardSizes.includes(value.settings.memberCardSize)
  ) {
    invalid("settings.memberCardSize is not supported");
  }
  if (!value.systemProfile || typeof value.systemProfile !== "object") {
    invalid("systemProfile is missing");
  }
  if (typeof value.systemProfile.name !== "string") {
    invalid("systemProfile.name must be text");
  }
  if (value.systemProfile.name.length > maxProfileNameLength) {
    invalid("systemProfile.name is too long");
  }
  if (typeof value.systemProfile.pronouns !== "string") {
    invalid("systemProfile.pronouns must be text");
  }
  if (value.systemProfile.pronouns.length > maxProfilePronounsLength) {
    invalid("systemProfile.pronouns is too long");
  }
  if (typeof value.systemProfile.tag !== "string") {
    invalid("systemProfile.tag must be text");
  }
  if (value.systemProfile.tag.length > MAX_SYSTEM_TAG_LENGTH) {
    invalid("systemProfile.tag is too long");
  }
  if (typeof value.systemProfile.description !== "string") {
    invalid("systemProfile.description must be text");
  }
  if (value.systemProfile.description.length > maxProfileTextLength) {
    invalid("systemProfile.description is too long");
  }
  if (!isValidAvatarValue(value.systemProfile.avatarUrl)) {
    invalid("systemProfile.avatarUrl is invalid");
  }
  if (!isHexColor(value.systemProfile.color)) {
    invalid("systemProfile.color must be a hex color");
  }

  if (
    value.members.length + value.archivedMembers.length > MAX_IMPORT_MEMBERS ||
    value.logs.length > MAX_IMPORT_ENTRIES ||
    value.journals.length > MAX_IMPORT_ENTRIES ||
    (value.frontingSessions ?? []).length > MAX_IMPORT_ENTRIES
  ) {
    throw new Error("This backup is too large to import.");
  }

  const memberIds = new Set();
  const activeIds = new Set();
  const allMembers = [...value.members, ...value.archivedMembers];
  allMembers.forEach((member, index) => {
    try {
      assertValidMember(member, memberIds);
    } catch {
      throw memberError(member, index);
    }
  });
  for (const member of value.members) {
    if (!member.deletedAt) activeIds.add(member.id);
  }

  const frontingSeen = new Set();
  for (const id of value.frontingMemberIds) {
    if (typeof id !== "string" || !activeIds.has(id) || frontingSeen.has(id)) {
      throw new Error("The backup contains invalid fronting state.");
    }
    frontingSeen.add(id);
  }

  if (value.frontingSessions !== undefined) {
    const sessionIds = new Set();
    const openByMember = new Set();
    for (const session of value.frontingSessions) {
      if (
        !session ||
        typeof session.id !== "string" ||
        sessionIds.has(session.id) ||
        typeof session.memberId !== "string" ||
        !memberIds.has(session.memberId) ||
        (session.groupId !== undefined && typeof session.groupId !== "string") ||
        (session.note !== undefined &&
          (typeof session.note !== "string" || session.note.length > maxSessionNoteLength)) ||
        (session.tags !== undefined &&
          (!Array.isArray(session.tags) ||
            session.tags.length > maxSessionTags ||
            !session.tags.every(
              (tag) => typeof tag === "string" && tag.length <= maxSessionTagLength,
            ))) ||
        (session.approximate !== undefined && typeof session.approximate !== "boolean") ||
        !isTimestampOrEmpty(session.startedAt) ||
        !isTimestampOrEmpty(session.endedAt) ||
        (isParseable(session.startedAt) &&
          isParseable(session.endedAt) &&
          Date.parse(session.endedAt) < Date.parse(session.startedAt))
      ) {
        throw new Error("The backup contains an invalid fronting session.");
      }
      if (!session.endedAt) {
        if (openByMember.has(session.memberId)) {
          throw new Error("The backup contains an invalid fronting session.");
        }
        openByMember.add(session.memberId);
      }
      sessionIds.add(session.id);
    }
  }

  assertValidEntries(value.logs, memberIds, "log");
  assertValidEntries(value.journals, memberIds, "journal");

  const openSessions = (value.frontingSessions ?? []).filter(
    (session) => session && !session.endedAt,
  );
  for (const id of value.frontingMemberIds) {
    if (!openSessions.some((session) => session.memberId === id)) {
      throw new Error("The backup contains invalid fronting state.");
    }
  }

  if (value.profileTemplates !== undefined) {
    if (!Array.isArray(value.profileTemplates)) {
      throw new Error("The backup contains invalid profile templates.");
    }
    const templateIds = new Set();
    for (const template of value.profileTemplates) {
      if (
        !template ||
        typeof template.id !== "string" ||
        !template.id ||
        typeof template.name !== "string" ||
        !template.name.trim() ||
        template.name.length > maxTemplateNameLength ||
        (template.color !== undefined && !isHexColor(template.color)) ||
        (template.symbolColor !== undefined && !isHexColor(template.symbolColor)) ||
        !profileLayouts.includes(template.layout) ||
        !isValidAppearance(template.appearance) ||
        templateIds.has(template.id)
      ) {
        throw new Error("The backup contains an invalid profile template.");
      }
      templateIds.add(template.id);
    }
    if (value.profileTemplates.length > maxTemplates) {
      throw new Error("The backup contains too many profile templates.");
    }
  }

  if (value.systemFields !== undefined) {
    if (!Array.isArray(value.systemFields)) {
      throw new Error("The backup contains invalid custom fields.");
    }
    if (value.systemFields.length > maxSystemFields) {
      throw new Error("The backup contains too many custom fields.");
    }
    const fieldIds = new Set();
    for (const field of value.systemFields) {
      if (
        !field ||
        typeof field.id !== "string" ||
        !field.id ||
        fieldIds.has(field.id) ||
        typeof field.label !== "string" ||
        !field.label.trim() ||
        field.label.length > maxFieldLabelLength ||
        !isValidFieldStyle(field.style)
      ) {
        throw new Error("The backup contains an invalid custom field.");
      }
      fieldIds.add(field.id);
    }
  }

  if (value.systemMap !== undefined) {
    const map = value.systemMap;
    if (
      !map ||
      typeof map !== "object" ||
      !Array.isArray(map.links) ||
      (map.positions !== undefined && !Array.isArray(map.positions))
    ) {
      throw new Error("The backup contains an invalid system map.");
    }
    const linkIds = new Set();
    const linkKeys = new Set();
    for (const link of map.links) {
      if (
        !link ||
        typeof link.id !== "string" ||
        !link.id ||
        linkIds.has(link.id) ||
        typeof link.from !== "string" ||
        typeof link.to !== "string" ||
        !memberIds.has(link.from) ||
        !memberIds.has(link.to) ||
        link.from === link.to ||
        typeof link.label !== "string" ||
        link.label.length > maxMapLabelLength
      ) {
        throw new Error("The backup contains an invalid system map.");
      }
      const key = link.from < link.to ? `${link.from}|${link.to}` : `${link.to}|${link.from}`;
      if (linkKeys.has(key)) {
        throw new Error("The backup contains an invalid system map.");
      }
      linkIds.add(link.id);
      linkKeys.add(key);
    }
    if (map.links.length > maxMapLinks) {
      throw new Error("The backup contains an invalid system map.");
    }
    const positionMembers = new Set();
    for (const position of map.positions ?? []) {
      if (
        !position ||
        typeof position.memberId !== "string" ||
        !memberIds.has(position.memberId) ||
        positionMembers.has(position.memberId) ||
        !inRange(position.x, 0, 100) ||
        !inRange(position.y, 0, 100)
      ) {
        throw new Error("The backup contains an invalid system map.");
      }
      positionMembers.add(position.memberId);
    }
    if ((map.positions ?? []).length > maxMapNodes) {
      throw new Error("The backup contains an invalid system map.");
    }
  }

  return value;
}

function memberError(member, index) {
  const name =
    member && typeof member.name === "string" && member.name.trim()
      ? ` "${member.name.trim().slice(0, 40)}"`
      : "";
  return new Error(`The backup contains an invalid member${name} (member ${index + 1}).`);
}

function allowedFontChoice(value) {
  return typeof value === "string" && (fontChoices.includes(value) || value.length <= 80);
}

function isValidTerm(value) {
  return (
    typeof value === "string" && value.trim().length > 0 && value.trim().length <= maxTermLength
  );
}

function assertValidMember(member, memberIds) {
  if (
    !member ||
    typeof member.id !== "string" ||
    !member.id ||
    typeof member.name !== "string" ||
    !member.name.trim() ||
    typeof member.role !== "string" ||
    !memberSymbols.includes(member.symbol) ||
    !isHexColor(member.color) ||
    !isHexColor(member.symbolColor) ||
    !profileLayouts.includes(member.layout) ||
    (member.templateId !== undefined && typeof member.templateId !== "string") ||
    !isValidAppearance(member.appearance) ||
    !Array.isArray(member.fields) ||
    (member.fieldValues !== undefined &&
      (typeof member.fieldValues !== "object" ||
        member.fieldValues === null ||
        Array.isArray(member.fieldValues) ||
        !Object.values(member.fieldValues).every((value) => typeof value === "string"))) ||
    (member.notes !== undefined && typeof member.notes !== "string") ||
    (member.pronouns !== undefined && typeof member.pronouns !== "string") ||
    (member.avatarUrl !== undefined && !isValidAvatarValue(member.avatarUrl)) ||
    (member.birthday !== undefined && typeof member.birthday !== "string") ||
    (member.archived !== undefined && typeof member.archived !== "boolean") ||
    (member.archivedAt !== undefined && !isTimestampOrEmpty(member.archivedAt)) ||
    (member.deletedAt !== undefined && !isTimestampOrEmpty(member.deletedAt)) ||
    (member.pinned !== undefined && typeof member.pinned !== "boolean") ||
    (member.createdAt !== undefined && !isTimestampOrEmpty(member.createdAt)) ||
    (member.updatedAt !== undefined && !isTimestampOrEmpty(member.updatedAt)) ||
    (member.updatedBy !== undefined && typeof member.updatedBy !== "string") ||
    memberIds.has(member.id)
  ) {
    throw new Error("The backup contains an invalid member.");
  }

  const fieldIds = new Set();
  for (const field of member.fields) {
    if (
      !field ||
      typeof field.id !== "string" ||
      typeof field.label !== "string" ||
      !field.label.trim() ||
      typeof field.value !== "string" ||
      !isValidFieldStyle(field.style) ||
      fieldIds.has(field.id)
    ) {
      throw new Error("The backup contains an invalid profile field.");
    }
    fieldIds.add(field.id);
  }
  memberIds.add(member.id);
}

function entryError(kind, index, error) {
  const base = error instanceof Error ? error.message : "invalid entry";
  return new Error(`${base} (${kind} ${index + 1})`);
}

function assertValidEntries(entries, memberIds, kind) {
  const ids = new Set();
  entries.forEach((entry, index) => {
    if (
      !entry ||
      typeof entry.id !== "string" ||
      !Array.isArray(entry.linkedMemberIds) ||
      entry.linkedMemberIds.length === 0 ||
      !entry.linkedMemberIds.every((id) => typeof id === "string" && memberIds.has(id)) ||
      (entry.title !== undefined &&
        (typeof entry.title !== "string" || entry.title.length > maxEntryTitleLength)) ||
      typeof entry.timestamp !== "string" ||
      Number.isNaN(Date.parse(entry.timestamp)) ||
      typeof entry.notes !== "string" ||
      !Array.isArray(entry.tags) ||
      !entry.tags.every((tag) => typeof tag === "string") ||
      (entry.updatedAt !== undefined && !isTimestampOrEmpty(entry.updatedAt)) ||
      ids.has(entry.id)
    ) {
      throw new Error(`The backup contains an invalid ${kind} entry (${kind} ${index + 1}).`);
    }
    ids.add(entry.id);
  });
}

function isParseable(value) {
  return typeof value === "string" && value !== "" && !Number.isNaN(Date.parse(value));
}

function isTimestampOrEmpty(value) {
  return value === "" || isParseable(value);
}

function nowMs(now) {
  return now instanceof Date ? now.getTime() : Date.parse(now);
}

export function createMember(name, role) {
  const normalizedName = name.trim();
  if (!normalizedName) throw new Error("Enter a member name.");
  const ts = new Date().toISOString();
  return {
    id: createId(),
    name: normalizedName,
    role: role.trim() || "member",
    pronouns: "",
    birthday: "",
    notes: "",
    avatarUrl: "",
    pinned: false,
    createdAt: ts,
    updatedAt: ts,
    updatedBy: "you",
    archived: false,
    archivedAt: "",
    deletedAt: "",
    symbol: memberSymbols[Math.floor(Math.random() * memberSymbols.length)],
    symbolColor: "#090812",
    color: defaultAccent,
    layout: "centered",
    templateId: "",
    appearance: { ...defaultAppearance },
    fields: [],
    fieldValues: {},
  };
}

export function createProfileField(label, value = "") {
  const normalizedLabel = label.trim();
  if (!normalizedLabel) throw new Error("Enter a field name.");
  return {
    id: createId(),
    label: normalizedLabel,
    value,
    style: { ...defaultFieldStyle },
  };
}

function normalizeAuthors(authorIds, options) {
  const ids = [
    ...(Array.isArray(authorIds) ? authorIds : []),
    ...(Array.isArray(options?.linkedMemberIds) ? options.linkedMemberIds : []),
    ...(Array.isArray(options?.authorIds) ? options.authorIds : []),
    ...(options?.memberId ? [options.memberId] : []),
  ].filter((id) => typeof id === "string" && id);
  return [...new Set(ids)];
}

function normalizeTitle(title) {
  const value = typeof title === "string" ? title.trim() : "";
  if (value.length > maxEntryTitleLength) throw new Error("Title is too long.");
  return value;
}

function createEntry(notes, tags, authorIds, options) {
  const authors = normalizeAuthors(authorIds, options);
  if (authors.length === 0) throw new Error("Choose at least one member.");
  return {
    id: createId(),
    title: normalizeTitle(options.title),
    timestamp: resolveTimestamp(options.timestamp),
    updatedAt: "",
    notes: String(notes ?? "").trim(),
    tags: (Array.isArray(tags) ? tags : []).map((tag) => String(tag).trim()).filter(Boolean),
    linkedMemberIds: authors,
  };
}

export function createLog(notes, tags = [], options = {}) {
  return createEntry(notes, tags, [], options);
}

export function createJournal(notes, tags = [], authorIds = [], options = {}) {
  return createEntry(notes, tags, authorIds, options);
}

function resolveTimestamp(value) {
  if (value === undefined || value === "") return new Date().toISOString();
  if (!isParseable(value)) throw new Error("Enter a valid date and time.");
  return new Date(value).toISOString();
}

export function updateJournalEntry(log, updates) {
  if (updates.timestamp !== undefined && !isParseable(updates.timestamp)) {
    throw new Error("Enter a valid date and time.");
  }
  const next = { ...log, ...updates };
  delete next.memberId;
  delete next.frontingSnapshot;
  delete next.frontingMemberIds;
  const authors = normalizeAuthors(
    updates.linkedMemberIds ?? updates.authorIds ?? log.linkedMemberIds,
    {},
  );
  const fallbackAuthors = authors.length
    ? authors
    : [...new Set([log.memberId, ...(log.linkedMemberIds ?? [])].filter(Boolean))];
  if (fallbackAuthors.length === 0) throw new Error("Choose at least one member.");
  return {
    ...next,
    title: updates.title !== undefined ? normalizeTitle(updates.title) : (log.title ?? ""),
    timestamp:
      updates.timestamp !== undefined ? new Date(updates.timestamp).toISOString() : log.timestamp,
    notes: typeof updates.notes === "string" ? updates.notes.trim() : log.notes,
    tags: Array.isArray(updates.tags)
      ? updates.tags.map((tag) => String(tag).trim()).filter(Boolean)
      : log.tags,
    linkedMemberIds: fallbackAuthors,
    updatedAt: new Date().toISOString(),
  };
}

function isoNow(at) {
  if (at === undefined || at === null || at === "") return new Date().toISOString();
  const date = at instanceof Date ? at : new Date(at);
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid date and time.");
  return date.toISOString();
}

function findMember(state, memberId) {
  return [...(state.members ?? []), ...(state.archivedMembers ?? [])].find(
    (member) => member.id === memberId,
  );
}

function assertFrontableMemberSafe(state, memberId) {
  const member = (state.members ?? []).find((m) => m.id === memberId);
  return Boolean(member && !member.deletedAt);
}

function assertFrontableMember(state, memberId) {
  if (!assertFrontableMemberSafe(state, memberId)) {
    throw new Error("That member is not available.");
  }
  return (state.members ?? []).find((m) => m.id === memberId);
}

export function reconcileFronting(state, nextIds, at) {
  const ts = isoNow(at);
  const prevIds = Array.isArray(state.frontingMemberIds) ? state.frontingMemberIds : [];
  let sessions = (Array.isArray(state.frontingSessions) ? state.frontingSessions : []).map(
    (session) => {
      if (!session.endedAt && !nextIds.includes(session.memberId)) {
        const endedAt =
          isParseable(session.startedAt) && Date.parse(ts) < Date.parse(session.startedAt)
            ? session.startedAt
            : ts;
        return { ...session, endedAt };
      }
      return { ...session };
    },
  );
  for (const id of nextIds) {
    if (!sessions.some((s) => s.memberId === id && !s.endedAt)) {
      const legacyStart = prevIds.includes(id) ? latestFrontLogAt(state.logs ?? [], id) : "";
      sessions.push({
        id: createId(),
        memberId: id,
        startedAt: legacyStart || ts,
        endedAt: "",
      });
    }
  }
  return {
    ...state,
    frontingMemberIds: [...nextIds],
    frontingSessions: sessions,
  };
}

export function setFront(state, memberId, at) {
  assertFrontableMember(state, memberId);
  const current = (state.frontingMemberIds ?? []).filter((id) =>
    assertFrontableMemberSafe(state, id),
  );
  const nextIds = current.includes(memberId) ? current : [...current, memberId];
  return reconcileFronting(state, nextIds, at);
}

export function switchFront(state, memberId, at) {
  assertFrontableMember(state, memberId);
  return reconcileFronting(state, [memberId], at);
}

export function removeFront(state, memberId, at) {
  const nextIds = (state.frontingMemberIds ?? []).filter((id) => id !== memberId);
  return reconcileFronting(state, nextIds, at);
}

export function createFrontEntry(state, memberIds, startedAt, endedAt = "", options = {}) {
  const ids = [...new Set(memberIds ?? [])];
  if (ids.length === 0) throw new Error("Choose at least one member.");
  for (const id of ids) assertFrontableMember(state, id);
  const ts = isoNow(startedAt);
  let end = "";
  if (endedAt !== "" && endedAt !== undefined && endedAt !== null) {
    end = isoNow(endedAt);
    if (Date.parse(end) < Date.parse(ts)) {
      throw new Error("End time must be after start time.");
    }
  }
  const meta = normalizeSessionMeta(options);
  const groupId = ids.length > 1 ? createId() : "";
  const sessions = [
    ...(state.frontingSessions ?? []),
    ...ids.map((memberId) => ({
      id: createId(),
      memberId,
      startedAt: ts,
      endedAt: end,
      ...(groupId ? { groupId } : {}),
      ...(meta.note ? { note: meta.note } : {}),
      ...(meta.tags.length ? { tags: meta.tags } : {}),
      ...(meta.approximate ? { approximate: true } : {}),
    })),
  ];
  return reconcileFrontingState({ ...state, frontingSessions: sessions });
}

export function updateFrontEntry(state, sessionId, updates) {
  const session = (state.frontingSessions ?? []).find((item) => item.id === sessionId);
  if (!session) throw new Error("That front entry is not available.");
  const targetMemberId =
    updates.memberId && updates.memberId !== session.memberId ? updates.memberId : "";
  if (targetMemberId) {
    assertFrontableMember(state, targetMemberId);
    if (
      (state.frontingSessions ?? []).some(
        (item) =>
          item.memberId === targetMemberId &&
          item.id !== sessionId &&
          !item.endedAt &&
          !session.endedAt,
      )
    ) {
      throw new Error("That member already has an open front entry.");
    }
  }
  const nextStart = updates.startedAt !== undefined ? isoNow(updates.startedAt) : session.startedAt;
  const nextEnd =
    updates.endedAt !== undefined
      ? updates.endedAt === ""
        ? ""
        : isoNow(updates.endedAt)
      : session.endedAt;
  if (
    isParseable(nextStart) &&
    isParseable(nextEnd) &&
    Date.parse(nextEnd) < Date.parse(nextStart)
  ) {
    throw new Error("End time must be after start time.");
  }
  const updated = { ...session };
  if (targetMemberId) updated.memberId = targetMemberId;
  updated.startedAt = nextStart;
  updated.endedAt = nextEnd;
  if (updates.note !== undefined) {
    const note = normalizeSessionMeta({ note: updates.note }).note;
    if (note) updated.note = note;
    else delete updated.note;
  }
  if (updates.tags !== undefined) {
    const tags = normalizeSessionTags(updates.tags);
    if (tags.length) updated.tags = tags;
    else delete updated.tags;
  }
  if (updates.approximate !== undefined) {
    if (updates.approximate === true) updated.approximate = true;
    else delete updated.approximate;
  }
  const sessions = state.frontingSessions.map((item) => (item.id === sessionId ? updated : item));
  return reconcileFrontingState({ ...state, frontingSessions: sessions });
}

export function mergeFrontEntries(state, sessionIds) {
  const sessions = state.frontingSessions ?? [];
  const wanted = new Set(sessionIds ?? []);
  if (wanted.size < 2) throw new Error("Choose at least two sessions to merge.");
  const groupIds = new Set(
    sessions
      .filter((session) => wanted.has(session.id) && session.groupId)
      .map((session) => session.groupId),
  );
  const selected = sessions.filter(
    (session) => wanted.has(session.id) || (session.groupId && groupIds.has(session.groupId)),
  );
  if (selected.length < 2) throw new Error("Choose at least two sessions to merge.");
  const sorted = [...selected].sort((a, b) => {
    const at = isParseable(a.startedAt) ? Date.parse(a.startedAt) : 0;
    const bt = isParseable(b.startedAt) ? Date.parse(b.startedAt) : 0;
    return at - bt;
  });
  const memberIds = [];
  for (const session of sorted) {
    if (!memberIds.includes(session.memberId)) memberIds.push(session.memberId);
  }
  for (const id of memberIds) assertFrontableMember(state, id);
  const startedAt = sorted.find((session) => isParseable(session.startedAt))?.startedAt;
  const anyOpen = sorted.some((session) => !session.endedAt);
  const endedAt = anyOpen
    ? ""
    : sorted.reduce(
        (max, session) =>
          isParseable(session.endedAt) && (!max || Date.parse(session.endedAt) > Date.parse(max))
            ? session.endedAt
            : max,
        "",
      );
  const note = sorted.find((session) => session.note?.trim())?.note?.trim() ?? "";
  const tags = normalizeSessionTags(sorted.flatMap((session) => session.tags ?? []));
  const approximate = sorted.some((session) => session.approximate === true);
  const selectedIds = new Set(selected.map((session) => session.id));
  const remaining = sessions.filter((session) => !selectedIds.has(session.id));
  let next = createFrontEntry(
    { ...state, frontingSessions: remaining },
    memberIds,
    startedAt,
    endedAt,
    { note, tags, approximate },
  );
  next = {
    ...next,
    frontingSessions: dedupeOpenSessions(next.frontingSessions ?? []),
  };
  return reconcileFrontingState(next);
}

export function splitFrontEntry(state, sessionId, splitAt) {
  const sessions = state.frontingSessions ?? [];
  const session = sessions.find((item) => item.id === sessionId);
  if (!session) throw new Error("That front entry is not available.");
  if (!isParseable(splitAt)) throw new Error("Enter a valid split date and time.");
  const splitMs = Date.parse(splitAt);
  const targets = session.groupId
    ? sessions.filter((item) => item.groupId === session.groupId)
    : [session];
  for (const target of targets) {
    const startMs = isParseable(target.startedAt) ? Date.parse(target.startedAt) : 0;
    const endMs = isParseable(target.endedAt) ? Date.parse(target.endedAt) : null;
    if (splitMs <= startMs) throw new Error("Split time must be after the session start.");
    if (endMs !== null && splitMs >= endMs)
      throw new Error("Split time must be before the session end.");
  }
  const splitIso = new Date(splitAt).toISOString();
  const newGroupId = targets.length > 1 ? createId() : "";
  const targetIds = new Set(targets.map((item) => item.id));
  const nextSessions = [];
  for (const item of sessions) {
    if (!targetIds.has(item.id)) {
      nextSessions.push(item);
      continue;
    }
    nextSessions.push({ ...item, endedAt: splitIso });
    nextSessions.push({
      id: createId(),
      memberId: item.memberId,
      startedAt: splitIso,
      endedAt: item.endedAt ?? "",
      ...(newGroupId ? { groupId: newGroupId } : {}),
      ...(item.note ? { note: item.note } : {}),
      ...(item.tags?.length ? { tags: [...item.tags] } : {}),
      ...(item.approximate ? { approximate: true } : {}),
    });
  }
  return reconcileFrontingState({ ...state, frontingSessions: nextSessions });
}

export function getPrimaryFronterId(state) {
  return (state.frontingMemberIds ?? [])[0] ?? "";
}

// Replaces everyone currently fronting with the given members in one step.
// Members already fronting stay open; the rest are ended; new ones start now.
export function replaceFront(state, memberIds, at) {
  const ids = [...new Set(memberIds ?? [])];
  for (const id of ids) assertFrontableMember(state, id);
  return reconcileFronting(state, ids, at);
}

export function setPrimaryFronter(state, sessionId, memberId) {
  const sessions = [...(state.frontingSessions ?? [])];
  const session = sessions.find((item) => item.id === sessionId);
  if (!session) return state;
  let nextSessions = sessions;
  if (session.groupId) {
    const groupIndex = sessions.findIndex((item) => item.groupId === session.groupId);
    const targetIndex = sessions.findIndex(
      (item) => item.groupId === session.groupId && item.memberId === memberId,
    );
    if (groupIndex === -1 || targetIndex === -1) return state;
    if (targetIndex !== groupIndex) {
      const [target] = sessions.splice(targetIndex, 1);
      sessions.splice(groupIndex, 0, target);
      nextSessions = sessions;
    }
  } else if (session.memberId !== memberId) {
    return state;
  }
  const fronting = [...(state.frontingMemberIds ?? [])];
  const at = fronting.indexOf(memberId);
  if (at > 0) {
    fronting.splice(at, 1);
    fronting.unshift(memberId);
  }
  return {
    ...state,
    frontingSessions: nextSessions,
    frontingMemberIds: fronting,
  };
}

export function deleteFrontEntry(state, sessionId) {
  const session = (state.frontingSessions ?? []).find((item) => item.id === sessionId);
  if (!session) return state;
  const removed = (state.frontingSessions ?? []).filter(
    (item) => item.id === sessionId || (session.groupId && item.groupId === session.groupId),
  );
  const removedIds = new Set(removed.map((item) => item.id));
  const nextSessions = state.frontingSessions.filter((item) => !removedIds.has(item.id));
  const stillOpen = (id) => nextSessions.some((item) => item.memberId === id && !item.endedAt);
  const removedMemberIds = new Set(removed.map((item) => item.memberId));
  return {
    ...state,
    frontingSessions: nextSessions,
    frontingMemberIds: (state.frontingMemberIds ?? []).filter((id) =>
      removedMemberIds.has(id) ? stillOpen(id) : assertFrontableMemberSafe(state, id),
    ),
  };
}

export function updateFrontSessionGroup(state, sessionId, updates) {
  const session = (state.frontingSessions ?? []).find((item) => item.id === sessionId);
  if (!session) throw new Error("That front entry is not available.");
  const siblingIds = session.groupId
    ? (state.frontingSessions ?? [])
        .filter((item) => item.groupId === session.groupId && item.id !== sessionId)
        .map((item) => item.id)
    : [];
  let next = state;
  for (const id of siblingIds) {
    next = updateFrontEntry(next, id, updates);
  }
  return updateFrontEntry(next, sessionId, updates);
}

export function getFrontStats(state, now = new Date()) {
  const ms = nowMs(now);
  const active = (state.members ?? []).filter((member) => !member.deletedAt);
  const byId = new Map(active.map((member) => [member.id, member]));
  const totals = new Map();
  const weekStart = new Date(ms);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - 6);
  const weekStartMs = weekStart.getTime();
  const week = Array.from({ length: 7 }, (_, index) => {
    const dayStart = new Date(weekStartMs);
    dayStart.setDate(dayStart.getDate() + index);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);
    return {
      dayMs: dayStart.getTime(),
      dayEndMs: dayEnd.getTime(),
      totalMs: 0,
    };
  });
  for (const session of state.frontingSessions ?? []) {
    if (!isParseable(session.startedAt)) continue;
    const start = Date.parse(session.startedAt);
    const end = Math.min(ms, isParseable(session.endedAt) ? Date.parse(session.endedAt) : ms);
    const duration = Math.max(0, end - start);
    if (!byId.has(session.memberId)) continue;
    totals.set(session.memberId, (totals.get(session.memberId) ?? 0) + duration);
    week.forEach((day) => {
      const overlap = Math.min(end, day.dayEndMs) - Math.max(start, day.dayMs);
      if (overlap > 0) day.totalMs += overlap;
    });
  }
  const members = active
    .map((member) => ({
      member,
      totalMs: totals.get(member.id) ?? 0,
    }))
    .filter((item) => item.totalMs > 0)
    .sort((a, b) => b.totalMs - a.totalMs)
    .slice(0, 6);
  return { members, week };
}

export function getFrontEntries(state, memberId = null, now = new Date()) {
  const ms = nowMs(now);
  return (state.frontingSessions ?? [])
    .filter((session) => !memberId || session.memberId === memberId)
    .map((session) => ({
      ...session,
      ongoing: !session.endedAt,
      durationMs: isParseable(session.startedAt)
        ? Math.max(
            0,
            (isParseable(session.endedAt) ? Date.parse(session.endedAt) : ms) -
              Date.parse(session.startedAt),
          )
        : null,
    }))
    .sort(
      (a, b) =>
        Date.parse(b.startedAt) - Date.parse(a.startedAt) ||
        String(a.memberId).localeCompare(String(b.memberId)),
    );
}

export function toggleFront(state, memberId, at) {
  if ((state.frontingMemberIds ?? []).includes(memberId)) {
    return removeFront(state, memberId, at);
  }
  return setFront(state, memberId, at);
}

export function getFrontOverview(state, now = new Date()) {
  const ms = nowMs(now);
  const active = (state.members ?? []).filter((member) => !member.deletedAt);
  const byId = new Map(active.map((member) => [member.id, member]));
  const ongoing = (state.frontingMemberIds ?? [])
    .map((id) => {
      const member = byId.get(id);
      if (!member) return null;
      const session = (state.frontingSessions ?? []).find(
        (item) => item.memberId === id && !item.endedAt,
      );
      const startMs = isParseable(session?.startedAt) ? Date.parse(session.startedAt) : null;
      return {
        memberId: id,
        member,
        sessionId: session?.id ?? "",
        startedAt: session?.startedAt ?? "",
        durationMs: startMs !== null ? Math.max(0, ms - startMs) : null,
      };
    })
    .filter(Boolean);
  const entries = (state.frontingSessions ?? [])
    .map((session) => ({
      ...session,
      member: byId.get(session.memberId) ?? null,
      ongoing: !session.endedAt,
      durationMs: isParseable(session.startedAt)
        ? Math.max(
            0,
            (isParseable(session.endedAt) ? Date.parse(session.endedAt) : ms) -
              Date.parse(session.startedAt),
          )
        : null,
    }))
    .sort(
      (a, b) =>
        Date.parse(b.startedAt) - Date.parse(a.startedAt) ||
        String(a.memberId).localeCompare(String(b.memberId)),
    );
  return { ongoing, entries };
}

export function applyLogFronting(state, log) {
  const tags = (log?.tags ?? []).map((tag) => String(tag).trim().toLowerCase());
  const authorId = log?.memberId ?? log?.linkedMemberIds?.[0] ?? "";
  if (!authorId || !tags.includes("front")) return state;
  if (!assertFrontableMemberSafe(state, authorId)) return state;
  const current = (state.frontingMemberIds ?? []).filter((id) =>
    assertFrontableMemberSafe(state, id),
  );
  return reconcileFronting(
    state,
    current.includes(authorId) ? current : [...current, authorId],
    log.timestamp,
  );
}

export function formatDuration(ms) {
  if (ms === null || ms === undefined || ms === "" || Number.isNaN(Number(ms))) {
    return "time unknown";
  }
  const mins = Math.floor(Number(ms) / 60000);
  if (mins < 1) return "under a minute";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) {
    const rem = mins % 60;
    return rem ? `${hours}h ${rem}m` : `${hours}h`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours ? `${days}d ${remHours}h` : `${days}d`;
}

export function getFrontTimeline(state, memberId, now = new Date()) {
  const ms = nowMs(now);
  return (state.frontingSessions ?? [])
    .filter((session) => (memberId ? session.memberId === memberId : true))
    .map((session) => {
      const startMs = isParseable(session.startedAt) ? Date.parse(session.startedAt) : null;
      const endMs = isParseable(session.endedAt) ? Date.parse(session.endedAt) : null;
      return {
        id: session.id,
        memberId,
        startedAt: session.startedAt ?? "",
        endedAt: session.endedAt ?? "",
        ongoing: !session.endedAt,
        durationMs: startMs !== null ? Math.max(0, (endMs ?? ms) - startMs) : null,
      };
    })
    .sort(
      (a, b) =>
        (isParseable(a.startedAt) ? Date.parse(a.startedAt) : 0) -
        (isParseable(b.startedAt) ? Date.parse(b.startedAt) : 0),
    );
}

// Calendar helpers for the front page calendar view. Each day lists the
// fronting sessions overlapping that local calendar day, with how much of
// the day each session covers (for proportional bars).
export function getFrontCalendarMonth(state, year, month, memberId = null, now = new Date()) {
  const ms = nowMs(now);
  const byId = new Map((state.members ?? []).map((member) => [member.id, member]));
  const sessions = (state.frontingSessions ?? [])
    .filter((session) => !memberId || session.memberId === memberId)
    .filter((session) => byId.has(session.memberId))
    .map((session) => {
      const start = isParseable(session.startedAt) ? Date.parse(session.startedAt) : null;
      const end = isParseable(session.endedAt) ? Date.parse(session.endedAt) : null;
      return { session, start, end: end ?? ms };
    })
    .filter((item) => item.start !== null && item.end > item.start);
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dayStart = new Date(year, month, day, 0, 0, 0, 0).getTime();
    const dayEnd = new Date(year, month, day + 1, 0, 0, 0, 0).getTime();
    const dayLength = dayEnd - dayStart;
    const entries = [];
    for (const item of sessions) {
      const overlap = Math.min(item.end, dayEnd) - Math.max(item.start, dayStart);
      if (overlap <= 0) continue;
      const member = byId.get(item.session.memberId);
      if (!member) continue;
      entries.push({
        id: item.session.id,
        memberId: item.session.memberId,
        member,
        session: item.session,
        overlapMs: overlap,
        share: overlap / dayLength,
        ongoing: !item.session.endedAt,
      });
    }
    entries.sort((a, b) => b.overlapMs - a.overlapMs || a.member.name.localeCompare(b.member.name));
    const dayKey = `${year}-${pad2(month + 1)}-${pad2(day)}`;
    days.push({
      day,
      dayKey,
      dayStartMs: dayStart,
      entries,
      totalMs: entries.reduce((sum, entry) => sum + entry.overlapMs, 0),
    });
  }
  return {
    year,
    month,
    firstWeekday: first.getDay(),
    days,
  };
}

function mapAllMembers(state, memberId, update) {
  return {
    ...state,
    members: (state.members ?? []).map((member) =>
      member.id === memberId ? update(member) : member,
    ),
    archivedMembers: (state.archivedMembers ?? []).map((member) =>
      member.id === memberId ? update(member) : member,
    ),
  };
}

export function updateMemberProfile(state, memberId, updates, actor = "you", at) {
  if (!findMember(state, memberId)) throw new Error("That member is not available.");
  const ts = isoNow(at);
  const { id: _ignored, ...rest } = updates ?? {};
  const previous = findMember(state, memberId);
  const next = mapAllMembers(state, memberId, (member) => ({
    ...member,
    ...rest,
    id: member.id,
    updatedAt: ts,
    updatedBy: actor,
  }));
  if (updates?.notes !== undefined && String(updates.notes) !== (previous?.notes ?? "")) {
    return { ...next, notesSavedAt: ts };
  }
  return next;
}

export function updateMemberNotes(state, memberId, notes, at) {
  return updateMemberProfile(state, memberId, { notes }, "you", at);
}

export function createProfileTemplate(
  name,
  { layout = "centered", appearance, color = defaultAccent, symbolColor = "#090812" } = {},
) {
  const trimmed = String(name ?? "")
    .trim()
    .slice(0, maxTemplateNameLength);
  if (!trimmed) throw new Error("Enter a template name.");
  return {
    id: createId(),
    name: trimmed,
    color: colorOr(color, defaultAccent),
    symbolColor: colorOr(symbolColor, "#090812"),
    layout: profileLayouts.includes(layout) ? layout : "centered",
    appearance: migrateAppearance(appearance ?? defaultAppearance),
  };
}

export function listProfileTemplates(state) {
  return [
    ...builtInProfileTemplates.map((template) => ({
      ...template,
      color: template.color ?? defaultAccent,
      symbolColor: template.symbolColor ?? "#090812",
      appearance: { ...template.appearance },
    })),
    ...(state?.profileTemplates ?? []).map((template) => ({
      ...template,
      color: template.color ?? defaultAccent,
      symbolColor: template.symbolColor ?? "#090812",
      appearance: { ...template.appearance },
    })),
  ];
}

export function findProfileTemplate(state, templateId) {
  if (!templateId) return null;
  return listProfileTemplates(state).find((t) => t.id === templateId) ?? null;
}

// Saves a custom template from a member's current layout + appearance,
// or updates an existing custom template with the same id.
export function saveProfileTemplate(state, template) {
  const existing = (state.profileTemplates ?? []).find((entry) => entry.id === template?.id);
  const normalized = migrateProfileTemplate({
    ...template,
    id: existing ? existing.id : createId(),
  });
  const next = [...(state.profileTemplates ?? [])];
  const index = next.findIndex((entry) => entry.id === normalized.id);
  if (index >= 0) next[index] = normalized;
  else {
    if (next.length >= maxTemplates) {
      throw new Error("You can have at most 50 custom templates.");
    }
    next.push(normalized);
  }
  return { ...state, profileTemplates: next };
}

export function deleteProfileTemplate(state, templateId) {
  return {
    ...state,
    profileTemplates: (state.profileTemplates ?? []).filter((entry) => entry.id !== templateId),
  };
}

// Applies a template's layout + appearance onto a member.
export function applyProfileTemplate(state, memberId, templateId, at) {
  const template = findProfileTemplate(state, templateId);
  if (!template) throw new Error("That template is not available.");
  return updateMemberProfile(
    state,
    memberId,
    {
      color: template.color ?? defaultAccent,
      symbolColor: template.symbolColor ?? "#090812",
      layout: template.layout,
      appearance: { ...template.appearance },
      templateId: template.id,
    },
    "you",
    at,
  );
}

// Clears the template link so the member keeps its current look as a
// fully custom profile.
export function clearProfileTemplate(state, memberId, at) {
  return updateMemberProfile(state, memberId, { templateId: "" }, "you", at);
}

// ---- System-wide custom fields ----

// Every member shares the same field definitions; only values live per member.
export function listSystemFields(state) {
  return (state?.systemFields ?? []).map((field) => ({
    ...field,
    style: { ...field.style },
  }));
}

export function addSystemField(state, label, style) {
  const trimmed = String(label ?? "")
    .trim()
    .slice(0, maxFieldLabelLength);
  if (!trimmed) throw new Error("Enter a field name.");
  const existing = (state.systemFields ?? []).map((field) => field.label.trim().toLowerCase());
  if (existing.includes(trimmed.toLowerCase())) {
    throw new Error("A custom field with that name already exists.");
  }
  if ((state.systemFields ?? []).length >= maxSystemFields) {
    throw new Error(`You can have at most ${maxSystemFields} custom fields.`);
  }
  const field = {
    id: createId(),
    label: trimmed,
    style: migrateField({ style }).style,
  };
  return { ...state, systemFields: [...(state.systemFields ?? []), field] };
}

export function updateSystemField(state, fieldId, updates) {
  const fields = state.systemFields ?? [];
  const current = fields.find((field) => field.id === fieldId);
  if (!current) throw new Error("That custom field is not available.");
  let label = current.label;
  if (updates?.label !== undefined) {
    label = String(updates.label).trim().slice(0, maxFieldLabelLength);
    if (!label) throw new Error("Enter a field name.");
    if (
      fields.some(
        (field) => field.id !== fieldId && field.label.trim().toLowerCase() === label.toLowerCase(),
      )
    ) {
      throw new Error("A custom field with that name already exists.");
    }
  }
  const style = updates?.style ? migrateField({ style: updates.style }).style : current.style;
  return {
    ...state,
    systemFields: fields.map((field) =>
      field.id === fieldId ? { ...field, label, style } : field,
    ),
  };
}

// Removes the definition and cleans its value off every member.
export function deleteSystemField(state, fieldId) {
  const scrub = (member) => {
    if (!member.fieldValues || !(fieldId in member.fieldValues)) return member;
    const fieldValues = { ...member.fieldValues };
    delete fieldValues[fieldId];
    return { ...member, fieldValues };
  };
  return {
    ...state,
    systemFields: (state.systemFields ?? []).filter((field) => field.id !== fieldId),
    members: (state.members ?? []).map(scrub),
    archivedMembers: (state.archivedMembers ?? []).map(scrub),
  };
}

// Reads a member's value for a system field ('' when unset).
export function getMemberFieldValue(member, fieldId) {
  return member?.fieldValues?.[fieldId] ?? "";
}

// ---- Member relationships (system map links) ----

// All links touching a member, with the other member resolved.
export function getMemberLinks(state, memberId) {
  const byId = new Map(
    [...(state.members ?? []), ...(state.archivedMembers ?? [])].map((m) => [m.id, m]),
  );
  return (state.systemMap?.links ?? [])
    .filter((link) => link.from === memberId || link.to === memberId)
    .map((link) => {
      const otherId = link.from === memberId ? link.to : link.from;
      return {
        ...link,
        otherId,
        other: byId.get(otherId) ?? null,
      };
    })
    .filter((link) => link.other);
}

// ---- System map: members as nodes, user-picked relationships as links ----

// Position of a member's node on the map (percent coordinates, 0-100).
// Generated deterministically from the member's place in the active list
// unless the user has dragged the node somewhere else.
export function getMemberMapPosition(state, memberId) {
  const active = (state.members ?? []).filter((m) => !m.deletedAt);
  const index = active.findIndex((m) => m.id === memberId);
  if (index < 0) return { x: 50, y: 50 };
  const count = Math.max(1, active.length);
  if (count === 1) return { x: 50, y: 50 };
  // Spread nodes around the board: 2 members sit left/right, more form
  // a ring starting at the left edge going clockwise.
  const angle = (index / count) * Math.PI * 2;
  const radiusX = 32;
  const radiusY = 30;
  return {
    x: Math.round(50 + Math.cos(angle) * radiusX),
    y: Math.round(50 + Math.sin(angle) * radiusY),
  };
}

// Absolute position of a member node: a stored override if present,
// otherwise the generated ring position.
export function getMapNodePosition(state, memberId) {
  const stored = (state.systemMap?.positions ?? []).find((entry) => entry.memberId === memberId);
  if (stored) return { x: stored.x, y: stored.y };
  return getMemberMapPosition(state, memberId);
}

function memberExists(state, memberId) {
  return (
    (state.members ?? []).some((m) => m.id === memberId && !m.deletedAt) ||
    (state.archivedMembers ?? []).some((m) => m.id === memberId)
  );
}

// Records where the user dragged a member's node.
export function setMapNodePosition(state, memberId, x, y) {
  if (!memberExists(state, memberId)) {
    throw new Error("That member is not available.");
  }
  if (!inRange(x, 0, 100) || !inRange(y, 0, 100)) {
    throw new Error("Position must be between 0 and 100.");
  }
  const map = state.systemMap ?? { links: [], positions: [] };
  const positions = [...(map.positions ?? [])];
  const index = positions.findIndex((entry) => entry.memberId === memberId);
  const next = { memberId, x: Math.round(x), y: Math.round(y) };
  if (index >= 0) positions[index] = next;
  else positions.push(next);
  return { ...state, systemMap: { ...map, positions } };
}

// Connects two members with a labelled relationship (e.g. "protects").
export function addMemberLink(state, fromMemberId, toMemberId, label = "") {
  const map = state.systemMap ?? { links: [], positions: [] };
  if (fromMemberId === toMemberId) {
    throw new Error("Pick two different members.");
  }
  if (!memberExists(state, fromMemberId) || !memberExists(state, toMemberId)) {
    throw new Error("Pick two members on the map.");
  }
  const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  if (map.links.some((link) => key(link.from, link.to) === key(fromMemberId, toMemberId))) {
    throw new Error("Those members are already connected.");
  }
  if (map.links.length >= maxMapLinks) {
    throw new Error("The system map has too many connections.");
  }
  return {
    ...state,
    systemMap: {
      ...map,
      links: [
        ...map.links,
        {
          id: createId(),
          from: fromMemberId,
          to: toMemberId,
          label: String(label ?? "")
            .trim()
            .slice(0, maxMapLabelLength),
        },
      ],
    },
  };
}

export function updateMemberLink(state, linkId, label) {
  const map = state.systemMap ?? { links: [], positions: [] };
  let found = false;
  const links = map.links.map((link) => {
    if (link.id !== linkId) return link;
    found = true;
    return {
      ...link,
      label: String(label ?? "")
        .trim()
        .slice(0, maxMapLabelLength),
    };
  });
  if (!found) throw new Error("That connection is not available.");
  return { ...state, systemMap: { ...map, links } };
}

export function removeMemberLink(state, linkId) {
  const map = state.systemMap ?? { links: [], positions: [] };
  return {
    ...state,
    systemMap: {
      ...map,
      links: map.links.filter((link) => link.id !== linkId),
    },
  };
}

export function togglePinned(state, memberId) {
  if (!findMember(state, memberId)) throw new Error("That member is not available.");
  return mapAllMembers(state, memberId, (member) => ({
    ...member,
    pinned: member.pinned !== true,
  }));
}

export function archiveMember(state, memberId, at) {
  const member = (state.members ?? []).find((m) => m.id === memberId);
  if (!member) throw new Error("That member is not available.");
  const ts = isoNow(at);
  const next = {
    ...state,
    members: state.members.filter((m) => m.id !== memberId),
    archivedMembers: [
      ...(state.archivedMembers ?? []),
      {
        ...member,
        archived: true,
        archivedAt: ts,
        deletedAt: "",
        updatedAt: ts,
        updatedBy: "you",
      },
    ],
  };
  return reconcileFronting(
    next,
    (state.frontingMemberIds ?? []).filter((id) => id !== memberId),
    ts,
  );
}

export function reconcileFrontingState(state) {
  const active = (state.members ?? []).filter((member) => !member.deletedAt && !member.archived);
  const activeIds = new Set(active.map((member) => member.id));
  const sessions = (state.frontingSessions ?? []).map((session) =>
    !session.endedAt && !activeIds.has(session.memberId)
      ? {
          ...session,
          endedAt: isParseable(session.startedAt) ? session.startedAt : new Date().toISOString(),
        }
      : session,
  );
  const openMemberIds = new Set(
    sessions
      .filter((session) => !session.endedAt && activeIds.has(session.memberId))
      .map((session) => session.memberId),
  );
  return {
    ...state,
    frontingSessions: sessions,
    frontingMemberIds: active.map((member) => member.id).filter((id) => openMemberIds.has(id)),
  };
}

export function restoreArchivedMember(state, memberId, at) {
  const member = (state.archivedMembers ?? []).find((m) => m.id === memberId);
  if (!member) throw new Error("That member is not archived.");
  const ts = isoNow(at);
  return {
    ...state,
    archivedMembers: state.archivedMembers.filter((m) => m.id !== memberId),
    members: [
      ...(state.members ?? []),
      {
        ...member,
        archived: false,
        archivedAt: "",
        updatedAt: ts,
        updatedBy: "you",
      },
    ],
  };
}

export function softDeleteMember(state, memberId, at) {
  const member = (state.members ?? []).find((m) => m.id === memberId);
  if (!member) throw new Error("That member is not available.");
  const ts = isoNow(at);
  const next = {
    ...state,
    members: state.members.map((m) =>
      m.id === memberId ? { ...m, deletedAt: ts, updatedAt: ts, updatedBy: "you" } : m,
    ),
  };
  return reconcileFronting(
    next,
    (state.frontingMemberIds ?? []).filter((id) => id !== memberId),
    ts,
  );
}

export function restoreDeletedMember(state, memberId, at) {
  const member = (state.members ?? []).find((m) => m.id === memberId);
  if (!member || !member.deletedAt) {
    throw new Error("That member is not deleted.");
  }
  const ts = isoNow(at);
  return {
    ...state,
    members: state.members.map((m) =>
      m.id === memberId ? { ...m, deletedAt: "", updatedAt: ts, updatedBy: "you" } : m,
    ),
  };
}

export function permanentlyDeleteMember(state, memberId) {
  if (!findMember(state, memberId)) throw new Error("That member is not available.");
  const strip = (entry) => {
    const next = { ...entry };
    delete next.memberId;
    delete next.frontingSnapshot;
    delete next.frontingMemberIds;
    const authors =
      Array.isArray(entry.linkedMemberIds) && entry.linkedMemberIds.length
        ? entry.linkedMemberIds
        : entry.memberId
          ? [entry.memberId]
          : [];
    return {
      ...next,
      linkedMemberIds: authors.filter((id) => id !== memberId),
    };
  };
  return {
    ...state,
    members: (state.members ?? []).filter((m) => m.id !== memberId),
    archivedMembers: (state.archivedMembers ?? []).filter((m) => m.id !== memberId),
    logs: (state.logs ?? []).map(strip).filter((entry) => entry.linkedMemberIds.length > 0),
    journals: (state.journals ?? []).map(strip).filter((entry) => entry.linkedMemberIds.length > 0),
    frontingMemberIds: (state.frontingMemberIds ?? []).filter((id) => id !== memberId),
    frontingSessions: (state.frontingSessions ?? [])
      .filter((session) => session.memberId !== memberId)
      .map((session) => {
        if (!session.groupId) return session;
        const remaining = (state.frontingSessions ?? []).filter(
          (item) => item.groupId === session.groupId && item.memberId !== memberId,
        );
        return remaining.length <= 1 ? { ...session, groupId: undefined } : session;
      }),
    systemMap: state.systemMap
      ? {
          ...state.systemMap,
          links: (state.systemMap.links ?? []).filter(
            (link) => link.from !== memberId && link.to !== memberId,
          ),
          positions: (state.systemMap.positions ?? []).filter(
            (entry) => entry.memberId !== memberId,
          ),
        }
      : state.systemMap,
  };
}

export function getMemberStats(state, memberId, now = new Date()) {
  const member = findMember(state, memberId);
  if (!member) throw new Error("That member is not available.");
  const ms = nowMs(now);
  const logs = (state.logs ?? []).filter((log) => (log.linkedMemberIds ?? []).includes(memberId));
  const journals = (state.journals ?? []).filter((journal) =>
    (journal.linkedMemberIds ?? []).includes(memberId),
  );
  const times = [...logs, ...journals]
    .map((entry) => entry.timestamp)
    .filter(isParseable)
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  const updatedCandidates = [
    member.updatedAt,
    ...[...logs, ...journals].map((entry) => entry.updatedAt || entry.timestamp),
  ].filter(isParseable);
  updatedCandidates.sort((a, b) => Date.parse(a) - Date.parse(b));
  const lastUpdatedAt = updatedCandidates.at(-1) ?? "";
  const sessions = (state.frontingSessions ?? []).filter(
    (session) => session.memberId === memberId,
  );
  const frontMs = sessions.reduce((sum, session) => {
    if (!isParseable(session.startedAt)) return sum;
    const end = isParseable(session.endedAt) ? Date.parse(session.endedAt) : ms;
    return sum + Math.max(0, end - Date.parse(session.startedAt));
  }, 0);
  return {
    memberId,
    logCount: logs.length,
    journalCount: journals.length,
    entryCount: logs.length + journals.length,
    firstInteractionAt: times[0] ?? "",
    lastInteractionAt: times.at(-1) ?? "",
    lastUpdatedAt,
    lastUpdatedBy: member.updatedBy || "you",
    createdAt: member.createdAt ?? "",
    currentlyFronting: (state.frontingMemberIds ?? []).includes(memberId),
    frontingSessionCount: sessions.length,
    frontingTotalMs: frontMs,
  };
}

function getLatestInteractionAt(state) {
  const candidates = [
    ...(state.logs ?? []).map((entry) => entry.timestamp),
    ...(state.journals ?? []).map((entry) => entry.timestamp),
    ...(state.frontingSessions ?? []).flatMap((session) => [session.startedAt, session.endedAt]),
  ].filter(isParseable);
  candidates.sort((a, b) => Date.parse(a) - Date.parse(b));
  return candidates.at(-1) ?? "";
}

export function searchJournals(state, query) {
  const journals = [...(state.journals ?? [])];
  const terms = String(query ?? "")
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);
  if (terms.length === 0) return journals;
  const byId = new Map(
    [...(state.members ?? []), ...(state.archivedMembers ?? [])].map((m) => [m.id, m]),
  );
  const results = [];
  const toLocaleDateString = Date.prototype.toLocaleDateString;
  for (const journal of journals) {
    if (results.length >= 5) break;
    const linked = (journal.linkedMemberIds ?? []).map((id) => byId.get(id)).filter(Boolean);
    const date = new Date(journal.timestamp);
    let localLong = "";
    try {
      localLong = toLocaleDateString.call(date, [], {
        month: "long",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      localLong = "";
    }
    const haystack = [
      journal.title,
      ...linked.flatMap((m) => [m.name, m.role, m.pronouns]),
      journal.notes,
      (journal.tags ?? []).join(" "),
      (journal.tags ?? []).map((tag) => `#${tag}`).join(" "),
      journal.timestamp,
      String(journal.timestamp ?? "").slice(0, 10),
      localDayKey(journal.timestamp),
      localLong,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (terms.every((term) => haystack.includes(term))) results.push(journal);
  }
  return results;
}

export function sortJournals(journals, memberById, sort = "newest") {
  const byId = memberById instanceof Map ? memberById : new Map();
  const nameOf = (entry) => (byId.get(entry.linkedMemberIds?.[0])?.name ?? "").toLowerCase();
  const byNewest = (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp);
  return [...journals].sort((a, b) => {
    if (sort === "oldest") {
      return Date.parse(a.timestamp) - Date.parse(b.timestamp);
    }
    if (sort === "member") {
      return nameOf(a).localeCompare(nameOf(b)) || byNewest(a, b);
    }
    if (sort === "tag") {
      const aTag = (a.tags?.[0] ?? "").toLowerCase();
      const bTag = (b.tags?.[0] ?? "").toLowerCase();
      if (!aTag && bTag) return 1;
      if (!bTag && aTag) return -1;
      return aTag.localeCompare(bTag) || byNewest(a, b);
    }
    return byNewest(a, b);
  });
}

export function getRelatedMembers(state, memberId, limit = 8) {
  const byId = new Map(
    [...(state.members ?? []), ...(state.archivedMembers ?? [])].map((m) => [m.id, m]),
  );
  const counts = new Map();
  const bump = (id, key) => {
    if (!id || id === memberId) return;
    const entry = counts.get(id) ?? { journalCount: 0, frontingCount: 0 };
    entry[key] += 1;
    counts.set(id, entry);
  };
  for (const journal of state.journals ?? []) {
    const authors = journal.linkedMemberIds ?? [];
    if (!authors.includes(memberId)) continue;
    for (const id of authors) bump(id, "journalCount");
  }
  const groups = new Map();
  for (const session of state.frontingSessions ?? []) {
    if (!session.groupId) continue;
    if (!groups.has(session.groupId)) groups.set(session.groupId, new Set());
    groups.get(session.groupId).add(session.memberId);
  }
  for (const members of groups.values()) {
    if (!members.has(memberId)) continue;
    for (const id of members) bump(id, "frontingCount");
  }
  return [...counts.entries()]
    .map(([id, value]) => ({ member: byId.get(id), memberId: id, ...value }))
    .filter((entry) => entry.member && !entry.member.deletedAt)
    .sort(
      (a, b) =>
        b.journalCount + b.frontingCount - (a.journalCount + a.frontingCount) ||
        a.member.name.localeCompare(b.member.name),
    )
    .slice(0, limit);
}

function parseInlineSegments(line) {
  const segments = [];
  const pattern =
    /(\*\*[^*\n]+\*\*)|(\*[^*\n]+\*)|(`[^`\n]+`)|(\[[^\]]+\]\((?:https?:\/\/|mailto:)[^)\s]+\))/g;
  let last = 0;
  const push = (text, marks = {}) => {
    if (text) segments.push({ text, ...marks });
  };
  let match;
  while ((match = pattern.exec(line)) !== null) {
    push(line.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("**")) push(token.slice(2, -2), { bold: true });
    else if (token.startsWith("*")) push(token.slice(1, -1), { italic: true });
    else if (token.startsWith("`")) push(token.slice(1, -1), { code: true });
    else {
      const inner = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      push(inner[1], { href: inner[2] });
    }
    last = match.index + token.length;
  }
  push(line.slice(last));
  return segments;
}

export function parseJournalMarkdown(text) {
  const lines = String(text ?? "").split(/\r?\n/);
  const blocks = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length,
        segments: parseInlineSegments(heading[2]),
      });
      index += 1;
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^\s*[-*]\s+/.test(lines[index])) {
        items.push(parseInlineSegments(lines[index].replace(/^\s*[-*]\s+/, "")));
        index += 1;
      }
      blocks.push({ type: "list", items });
      continue;
    }
    const paragraphLines = [];
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^(#{1,6})\s+/.test(lines[index]) &&
      !/^\s*[-*]\s+/.test(lines[index])
    ) {
      paragraphLines.push(lines[index]);
      index += 1;
    }
    const segments = [];
    paragraphLines.forEach((paragraphLine, paragraphIndex) => {
      if (paragraphIndex > 0) segments.push({ text: "\n" });
      segments.push(...parseInlineSegments(paragraphLine));
    });
    blocks.push({ type: "paragraph", segments });
  }
  return blocks;
}

export function paginate(items, page = 1, pageSize = 10) {
  const size = Math.max(1, Math.floor(pageSize) || 10);
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const current = Math.min(pageCount, Math.max(1, Math.floor(page) || 1));
  const start = (current - 1) * size;
  return {
    items: items.slice(start, start + size),
    page: current,
    pageCount,
    pageSize: size,
    total,
  };
}

export function listMemberRoles(state) {
  const roles = new Map();
  for (const member of state.members ?? []) {
    if (member.deletedAt || !member.role) continue;
    roles.set(member.role.toLowerCase(), member.role);
  }
  return [...roles.values()].sort((a, b) => a.localeCompare(b));
}

export function filterMembers(state, options = {}) {
  const {
    query = "",
    role = "all",
    frontingOnly = false,
    pinnedOnly = false,
    sort = "name",
  } = options;
  const q = String(query).trim().toLowerCase();
  const fronting = new Set(state.frontingMemberIds ?? []);
  const lastInteraction = new Map();
  const logCounts = new Map();
  for (const entry of [...(state.logs ?? []), ...(state.journals ?? [])]) {
    for (const authorId of entry.linkedMemberIds ?? []) {
      const prev = lastInteraction.get(authorId);
      if (!prev || Date.parse(entry.timestamp) > Date.parse(prev)) {
        lastInteraction.set(authorId, entry.timestamp);
      }
    }
  }
  for (const log of state.logs ?? []) {
    for (const authorId of log.linkedMemberIds ?? []) {
      logCounts.set(authorId, (logCounts.get(authorId) ?? 0) + 1);
    }
  }
  const filtered = (state.members ?? []).filter((member) => {
    if (member.deletedAt) return false;
    if (frontingOnly && !fronting.has(member.id)) return false;
    if (pinnedOnly && member.pinned !== true) return false;
    if (role && role.toLowerCase() !== "all" && member.role.toLowerCase() !== role.toLowerCase()) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      member.name,
      member.role,
      member.pronouns,
      member.birthday,
      member.notes,
      ...(member.fields ?? []).flatMap((field) => [field.label, field.value]),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return q
      .split(/\s+/)
      .filter(Boolean)
      .every((term) => haystack.includes(term));
  });
  const byName = (a, b) => a.name.localeCompare(b.name);
  return filtered.sort((a, b) => {
    if (sort === "recent") {
      const aAt = lastInteraction.get(a.id) ?? "";
      const bAt = lastInteraction.get(b.id) ?? "";
      if (!aAt && bAt) return 1;
      if (!bAt && aAt) return -1;
      return (aAt ? Date.parse(bAt) - Date.parse(aAt) : 0) || byName(a, b);
    }
    if (sort === "logs") {
      return (logCounts.get(b.id) ?? 0) - (logCounts.get(a.id) ?? 0) || byName(a, b);
    }
    if (sort === "newest") {
      return (
        (isParseable(b.createdAt) ? Date.parse(b.createdAt) : 0) -
          (isParseable(a.createdAt) ? Date.parse(a.createdAt) : 0) || byName(a, b)
      );
    }
    return byName(a, b);
  });
}

export function groupFrontEntries(entries) {
  const startCounts = new Map();
  for (const entry of entries) {
    if (!entry.groupId && isParseable(entry.startedAt)) {
      startCounts.set(entry.startedAt, (startCounts.get(entry.startedAt) ?? 0) + 1);
    }
  }
  const seen = new Set();
  const result = [];
  for (const entry of entries) {
    const simultaneousStart =
      !entry.groupId && isParseable(entry.startedAt) && (startCounts.get(entry.startedAt) ?? 0) > 1
        ? entry.startedAt
        : "";
    const clusterKey = entry.groupId
      ? `group:${entry.groupId}`
      : simultaneousStart
        ? `start:${simultaneousStart}`
        : "";
    if (clusterKey && seen.has(clusterKey)) continue;
    if (clusterKey) seen.add(clusterKey);
    const group = entry.groupId
      ? entries.filter((item) => item.groupId === entry.groupId)
      : simultaneousStart
        ? entries.filter((item) => !item.groupId && item.startedAt === simultaneousStart)
        : [entry];
    result.push({
      ...entry,
      members: group.map((item) => ({
        memberId: item.memberId,
        member: item.member,
      })),
      memberIds: group.map((item) => item.memberId),
      sessionIds: group.map((item) => item.id),
      primaryMemberId: group[0]?.memberId ?? "",
    });
  }
  return result;
}

export function listTags(state) {
  const counts = new Map();
  for (const entry of state.journals ?? []) {
    for (const tag of entry.tags ?? []) {
      const key = tag.toLowerCase();
      const existing = counts.get(key);
      if (existing) existing.count += 1;
      else counts.set(key, { tag, count: 1 });
    }
  }
  return [...counts.values()].sort((a, b) => a.tag.localeCompare(b.tag));
}

function mapEntries(state, update) {
  return {
    ...state,
    logs: (state.logs ?? []).map(update),
    journals: (state.journals ?? []).map(update),
  };
}

function replaceTagInEntry(entry, fromLower, to) {
  const seen = new Set();
  const tags = [];
  for (const tag of entry.tags ?? []) {
    const next = tag.toLowerCase() === fromLower ? to : tag;
    const key = next.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(next);
  }
  return { ...entry, tags };
}

export function renameTag(state, fromTag, toTag) {
  const target = String(toTag ?? "").trim();
  if (!target) throw new Error("Enter a tag name.");
  const source = String(fromTag ?? "")
    .trim()
    .toLowerCase();
  if (!source) throw new Error("Choose a tag.");
  return mapEntries(state, (entry) => replaceTagInEntry(entry, source, target));
}

export function deleteTag(state, tag) {
  const target = String(tag ?? "")
    .trim()
    .toLowerCase();
  if (!target) throw new Error("Choose a tag.");
  return mapEntries(state, (entry) => ({
    ...entry,
    tags: (entry.tags ?? []).filter((t) => t.toLowerCase() !== target),
  }));
}

function normalizeMemberName(name) {
  return String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function findDuplicateMembers(state) {
  const groups = new Map();
  for (const member of state.members ?? []) {
    if (member.deletedAt) continue;
    const key = normalizeMemberName(member.name);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(member);
  }
  return [...groups.entries()]
    .filter(([, members]) => members.length > 1)
    .map(([key, members]) => ({
      key,
      name: members[0].name,
      memberIds: members.map((m) => m.id),
      members,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function dedupeOpenSessions(sessions, at) {
  const ts = isoNow(at);
  const openByMember = new Map();
  const result = sessions.map((session) => ({ ...session }));
  result.forEach((session, index) => {
    if (session.endedAt) return;
    if (!openByMember.has(session.memberId)) {
      openByMember.set(session.memberId, index);
      return;
    }
    const first = result[openByMember.get(session.memberId)];
    session.endedAt = isParseable(session.startedAt)
      ? session.startedAt
      : isParseable(first.startedAt)
        ? first.startedAt
        : ts;
  });
  return result;
}

export function mergeMembers(state, keepId, mergeId, at) {
  if (keepId === mergeId) throw new Error("Choose two different members to merge.");
  assertFrontableMember(state, keepId);
  assertFrontableMember(state, mergeId);
  const keep = (state.members ?? []).find((m) => m.id === keepId);
  const merge = (state.members ?? []).find((m) => m.id === mergeId);
  const ts = isoNow(at);
  const transfer = (entry) => {
    const next = { ...entry };
    delete next.memberId;
    delete next.frontingSnapshot;
    delete next.frontingMemberIds;
    const authors = [
      ...new Set((entry.linkedMemberIds ?? []).map((id) => (id === mergeId ? keepId : id))),
    ];
    return {
      ...next,
      linkedMemberIds: authors.length
        ? authors
        : [entry.memberId === mergeId ? keepId : entry.memberId].filter(Boolean),
    };
  };
  const keepLabels = new Set((keep.fields ?? []).map((field) => normalizeMemberName(field.label)));
  const mergedKeep = {
    ...keep,
    pronouns: keep.pronouns || merge.pronouns || "",
    birthday: keep.birthday || merge.birthday || "",
    notes: keep.notes?.trim() ? keep.notes : (merge.notes ?? ""),
    pinned: keep.pinned === true || merge.pinned === true,
    fields: [
      ...(keep.fields ?? []),
      ...(merge.fields ?? [])
        .filter((field) => !keepLabels.has(normalizeMemberName(field.label)))
        .map((field) => ({ ...field })),
    ],
    updatedAt: ts,
    updatedBy: "you",
  };
  const frontingMemberIds = [
    ...new Set((state.frontingMemberIds ?? []).map((id) => (id === mergeId ? keepId : id))),
  ];
  const sessions = dedupeOpenSessions(
    (state.frontingSessions ?? []).map((session) =>
      session.memberId === mergeId ? { ...session, memberId: keepId } : { ...session },
    ),
    ts,
  ).map((session) => (session.groupId === "" ? { ...session, groupId: undefined } : session));
  const next = {
    ...state,
    members: (state.members ?? [])
      .filter((m) => m.id !== mergeId)
      .map((m) => (m.id === keepId ? mergedKeep : m)),
    logs: (state.logs ?? []).map(transfer),
    journals: (state.journals ?? []).map(transfer),
    frontingMemberIds,
    frontingSessions: sessions,
  };
  return reconcileFronting(next, frontingMemberIds, ts);
}

export function bulkArchiveMembers(state, memberIds, at) {
  let next = state;
  for (const id of memberIds ?? []) {
    if ((next.members ?? []).some((m) => m.id === id)) {
      next = archiveMember(next, id, at);
    }
  }
  return next;
}

export function bulkDeleteMembers(state, memberIds, at) {
  let next = state;
  for (const id of memberIds ?? []) {
    if ((next.members ?? []).some((m) => m.id === id && !m.deletedAt)) {
      next = softDeleteMember(next, id, at);
    }
  }
  return next;
}

export function getMonthlyFronting(state, now = new Date()) {
  const nowDate = now instanceof Date ? now : new Date(now);
  const start = new Date(nowDate);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 29);
  const startMs = start.getTime();
  const nowMs = nowDate.getTime();
  const totalMs = Math.max(0, nowMs - startMs);
  if (totalMs === 0) return [];
  const totals = new Map();
  for (const session of state.frontingSessions ?? []) {
    if (!isParseable(session.startedAt)) continue;
    const sessionStart = Date.parse(session.startedAt);
    const sessionEnd = Math.min(
      nowMs,
      isParseable(session.endedAt) ? Date.parse(session.endedAt) : nowMs,
    );
    const overlap = Math.min(sessionEnd, nowMs) - Math.max(sessionStart, startMs);
    if (overlap > 0) {
      totals.set(session.memberId, (totals.get(session.memberId) ?? 0) + overlap);
    }
  }
  const active = (state.members ?? []).filter((member) => !member.deletedAt);
  return active
    .map((member) => ({
      member,
      totalMs: totals.get(member.id) ?? 0,
      share: (totals.get(member.id) ?? 0) / totalMs,
    }))
    .filter((item) => item.totalMs > 0)
    .sort((a, b) => b.totalMs - a.totalMs);
}

export function searchAll(state, query) {
  const q = String(query ?? "")
    .trim()
    .toLowerCase();
  if (!q) return { members: [], journals: [], tags: [] };
  return {
    members: filterMembers(state, { query: q }).slice(0, 5),
    journals: searchJournals(state, q).slice(0, 5),
    tags: listTags(state)
      .filter(({ tag }) => tag.toLowerCase().includes(q.replace(/^#/, "")))
      .slice(0, 5),
  };
}

export function bulkDeleteJournals(state, journalIds) {
  const ids = new Set(journalIds ?? []);
  return {
    ...state,
    journals: (state.journals ?? []).filter((j) => !ids.has(j.id)),
  };
}

export function bulkAddTag(state, selection, tag) {
  const target = String(tag ?? "").trim();
  if (!target) throw new Error("Enter a tag name.");
  const journalIds = new Set(selection?.journalIds ?? []);
  const logIds = new Set(selection?.logIds ?? []);
  const add = (entry) => {
    if ((entry.tags ?? []).some((t) => t.toLowerCase() === target.toLowerCase())) {
      return entry;
    }
    return { ...entry, tags: [...(entry.tags ?? []), target] };
  };
  return {
    ...state,
    journals: (state.journals ?? []).map((j) => (journalIds.has(j.id) ? add(j) : j)),
    logs: (state.logs ?? []).map((log) => (logIds.has(log.id) ? add(log) : log)),
  };
}

export function pushUndo(past, snapshot, limit = UNDO_LIMIT) {
  if (!snapshot) return [...(past ?? [])];
  const cap = Math.max(1, Math.floor(limit) || UNDO_LIMIT);
  return [...(past ?? []), snapshot].slice(-cap);
}

export function popUndo(past) {
  const list = past ?? [];
  if (list.length === 0) return { snapshot: null, past: [] };
  return { snapshot: list.at(-1), past: list.slice(0, -1) };
}

export function getGreeting(settings, systemName, now = new Date()) {
  const name =
    (typeof systemName === "string" && systemName.trim()) ||
    (typeof settings?.systemTerm === "string" && settings.systemTerm.trim()) ||
    "your system";
  const custom = typeof settings?.customGreeting === "string" ? settings.customGreeting.trim() : "";
  if (custom) return { line1: custom, line2: name };
  const at = now instanceof Date ? now : new Date(now);
  const hour = Number.isNaN(at.getTime()) ? 12 : at.getHours();
  const line1 = hour < 12 ? "Good morning," : hour < 18 ? "Good afternoon," : "Good evening,";
  return { line1, line2: name };
}

export function getCheckInStatus(state, now = new Date()) {
  const enabled = state.settings?.checkInReminders === true;
  const intervalHours = inRange(state.settings?.checkInIntervalHours, 1, 168)
    ? state.settings.checkInIntervalHours
    : 24;
  const lastActivityAt = getLatestInteractionAt(state);
  if (!enabled) {
    return {
      enabled: false,
      due: false,
      lastActivityAt,
      nextDueAt: "",
      intervalHours,
    };
  }
  const seen = [state.settings?.checkInLastSeenAt, lastActivityAt]
    .filter(isParseable)
    .sort((a, b) => Date.parse(a) - Date.parse(b))
    .at(-1);
  if (!seen) {
    return {
      enabled: true,
      due: true,
      lastActivityAt,
      nextDueAt: "",
      intervalHours,
    };
  }
  const nextDueMs = Date.parse(seen) + intervalHours * 3600000;
  const ms = nowMs(now);
  return {
    enabled: true,
    due: ms >= nextDueMs,
    lastActivityAt,
    nextDueAt: new Date(nextDueMs).toISOString(),
    intervalHours,
  };
}

export function dismissCheckIn(state, at) {
  return {
    ...state,
    settings: {
      ...state.settings,
      checkInLastSeenAt: isoNow(at),
    },
  };
}

const pad2 = (n) => String(n).padStart(2, "0");

export function localDayKey(timestamp) {
  if (!isParseable(timestamp)) return "";
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toLocalInputValue(value) {
  if (!isParseable(value)) return "";
  const date = new Date(value);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function fromLocalInputValue(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    String(value ?? "").trim(),
  );
  if (!match) throw new Error("Enter a valid date and time.");
  const [, y, mo, d, h, mi, s] = match;
  const date = new Date(
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    Number(s ?? 0),
  );
  if (
    date.getFullYear() !== Number(y) ||
    date.getMonth() !== Number(mo) - 1 ||
    date.getDate() !== Number(d) ||
    date.getHours() !== Number(h) ||
    date.getMinutes() !== Number(mi) ||
    date.getSeconds() !== Number(s ?? 0)
  ) {
    throw new Error("Enter a valid date and time.");
  }
  return date.toISOString();
}

function migrateMember(member) {
  const src = member && typeof member === "object" ? member : {};
  return {
    id: typeof src.id === "string" ? src.id : "",
    name: typeof src.name === "string" ? src.name : "",
    role: typeof src.role === "string" && src.role.trim() ? src.role : "member",
    pronouns: typeof src.pronouns === "string" ? src.pronouns : "",
    birthday: typeof src.birthday === "string" ? src.birthday : "",
    notes: typeof src.notes === "string" ? src.notes : "",
    avatarUrl: cleanAvatarValue(src.avatarUrl),
    pinned: src.pinned === true,
    createdAt: isTimestampOrEmpty(src.createdAt ?? "") ? (src.createdAt ?? "") : "",
    updatedAt: isTimestampOrEmpty(src.updatedAt ?? "") ? (src.updatedAt ?? "") : "",
    updatedBy: typeof src.updatedBy === "string" ? src.updatedBy : "",
    archived: src.archived === true,
    archivedAt: isTimestampOrEmpty(src.archivedAt ?? "") ? (src.archivedAt ?? "") : "",
    deletedAt: isTimestampOrEmpty(src.deletedAt ?? "") ? (src.deletedAt ?? "") : "",
    symbol: memberSymbols.includes(src.symbol) ? src.symbol : "✦",
    symbolColor: colorOr(src.symbolColor, "#090812"),
    color: colorOr(src.color, defaultAccent),
    layout: profileLayouts.includes(src.layout) ? src.layout : "centered",
    templateId: typeof src.templateId === "string" ? src.templateId : "",
    appearance: migrateAppearance(src.appearance),
    fields: Array.isArray(src.fields) ? src.fields.map(migrateField) : [],
    fieldValues: normalizeFieldValues(src.fieldValues),
  };
}

function normalizeFieldValues(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const result = {};
  for (const [id, value] of Object.entries(source)) {
    if (typeof id === "string" && id && typeof value === "string") {
      result[id] = value.slice(0, 500);
    }
  }
  return result;
}

function migrateEntry(entry, knownIds) {
  const src = entry && typeof entry === "object" ? entry : {};
  const legacyAuthor =
    typeof src.memberId === "string" && knownIds.has(src.memberId) ? src.memberId : "";
  const linked = Array.isArray(src.linkedMemberIds)
    ? src.linkedMemberIds.filter((id) => typeof id === "string" && knownIds.has(id))
    : [];
  return {
    id: typeof src.id === "string" ? src.id : "",
    title: typeof src.title === "string" ? src.title.slice(0, maxEntryTitleLength) : "",
    timestamp: isParseable(src.timestamp ?? "") ? src.timestamp : "",
    updatedAt: isTimestampOrEmpty(src.updatedAt ?? "") ? (src.updatedAt ?? "") : "",
    notes: typeof src.notes === "string" ? src.notes : "",
    tags: Array.isArray(src.tags)
      ? src.tags
          .filter((tag) => typeof tag === "string")
          .map((tag) => tag.trim())
          .filter(Boolean)
      : [],
    linkedMemberIds: [...new Set([legacyAuthor, ...linked].filter(Boolean))],
  };
}

function migrateFrontingSessions(raw, frontingMemberIds, logs, knownIds) {
  const sessions = [];
  const openSeen = new Set();
  for (const rawSession of Array.isArray(raw) ? raw : []) {
    if (!rawSession || typeof rawSession !== "object") continue;
    const memberId = rawSession.memberId;
    if (typeof memberId !== "string" || !knownIds.has(memberId)) continue;
    const startedAt = isTimestampOrEmpty(rawSession.startedAt ?? "")
      ? (rawSession.startedAt ?? "")
      : "";
    let endedAt = isTimestampOrEmpty(rawSession.endedAt ?? "") ? (rawSession.endedAt ?? "") : "";
    const isOpen = !endedAt;
    if (isOpen && !frontingMemberIds.includes(memberId)) {
      endedAt = startedAt || latestFrontLogAt(logs, memberId) || "";
      if (!endedAt) continue;
    }
    if (isOpen) {
      if (openSeen.has(memberId)) continue;
      openSeen.add(memberId);
    }
    if (
      isParseable(startedAt) &&
      isParseable(endedAt) &&
      Date.parse(endedAt) < Date.parse(startedAt)
    ) {
      continue;
    }
    const meta = normalizeSessionMeta(rawSession);
    sessions.push({
      id: typeof rawSession.id === "string" && rawSession.id ? rawSession.id : createId(),
      memberId,
      startedAt,
      endedAt,
      ...(typeof rawSession.groupId === "string" && rawSession.groupId
        ? { groupId: rawSession.groupId }
        : {}),
      ...(meta.note ? { note: meta.note } : {}),
      ...(meta.tags.length ? { tags: meta.tags } : {}),
      ...(meta.approximate ? { approximate: true } : {}),
    });
  }
  for (const memberId of frontingMemberIds) {
    if (!openSeen.has(memberId)) {
      sessions.push({
        id: createId(),
        memberId,
        startedAt: latestFrontLogAt(logs, memberId),
        endedAt: "",
      });
    }
  }
  return sessions;
}

function latestFrontLogAt(logs, memberId) {
  let latest = "";
  for (const log of logs ?? []) {
    if (
      (log.memberId === memberId || (log.linkedMemberIds ?? []).includes(memberId)) &&
      (log.tags ?? []).some((tag) => tag.toLowerCase() === "front") &&
      isParseable(log.timestamp) &&
      (!latest || Date.parse(log.timestamp) > Date.parse(latest))
    ) {
      latest = log.timestamp;
    }
  }
  return latest;
}

function migrateSettings(settings) {
  const value = settings && typeof settings === "object" ? settings : {};
  return {
    accent: isHexColor(value.accent) ? value.accent : defaultAccent,
    customGreeting:
      typeof value.customGreeting === "string" ? value.customGreeting.slice(0, 60) : "",
    darkMode: value.darkMode !== false,
    highContrast: value.highContrast === true,
    fontSize: inRange(value.fontSize, 12, 24) ? value.fontSize : 16,
    fontChoice: allowedFontChoice(value.fontChoice) ? value.fontChoice : "system-ui",
    memberTerm: isValidTerm(value.memberTerm) ? value.memberTerm.trim() : "member",
    systemTerm: isValidTerm(value.systemTerm) ? value.systemTerm.trim() : "system",
    checkInReminders: value.checkInReminders === true,
    checkInIntervalHours: inRange(value.checkInIntervalHours, 1, 168)
      ? value.checkInIntervalHours
      : 24,
    checkInLastSeenAt: isTimestampOrEmpty(value.checkInLastSeenAt ?? "")
      ? (value.checkInLastSeenAt ?? "")
      : "",
    showPinnedOnHome: value.showPinnedOnHome !== false,
    memberCardSize: memberCardSizes.includes(value.memberCardSize)
      ? value.memberCardSize
      : "comfortable",
  };
}

// System-wide custom field definitions. Each has a label and a reusable style;
// per-member values live in member.fieldValues keyed by field id.
function migrateSystemField(field) {
  const src = field && typeof field === "object" ? field : {};
  const label = typeof src.label === "string" ? src.label.trim().slice(0, maxFieldLabelLength) : "";
  return {
    id: typeof src.id === "string" && src.id ? src.id : createId(),
    label: label || "Untitled field",
    style: migrateField({ style: src.style }).style,
  };
}

function migrateSystemFields(raw, members) {
  const seen = new Set();
  const result = [];
  const add = (field) => {
    if (seen.has(field.id) || result.length >= maxSystemFields) return;
    seen.add(field.id);
    result.push(field);
  };
  const source = Array.isArray(raw) ? raw : [];
  for (const entry of source) add(migrateSystemField(entry));
  // Legacy per-member fields are migrated into system-wide definitions:
  // a field with the same label (case-insensitive) becomes one shared def,
  // and the member's value is stored in member.fieldValues.
  const byLabel = new Map(result.map((field) => [field.label.toLowerCase(), field]));
  for (const member of members ?? []) {
    if (!Array.isArray(member.fields)) continue;
    for (const field of member.fields) {
      if (!field || typeof field.label !== "string" || !field.label.trim()) {
        continue;
      }
      const key = field.label.trim().toLowerCase();
      if (!byLabel.has(key)) {
        const created = migrateSystemField(field);
        byLabel.set(key, created);
        add(created);
      }
    }
  }
  return result;
}

// Merges legacy per-member fields into the system-wide list and stores each
// member's value in fieldValues keyed by definition id. Also returns the
// per-member changes so the caller can write them back.
function reconcileMemberFields(member, systemFields) {
  const byLabel = new Map(systemFields.map((field) => [field.label.toLowerCase(), field]));
  const legacy = Array.isArray(member.fields) ? member.fields : [];
  const values = {};
  for (const field of legacy) {
    if (!field || typeof field.label !== "string") continue;
    const def = byLabel.get(field.label.trim().toLowerCase());
    if (!def) continue;
    if (typeof field.value === "string" && field.value) {
      values[def.id] = field.value;
    }
  }
  return { fields: [], fieldValues: values };
}

function migrateSystemProfile(profile) {
  const value = profile && typeof profile === "object" ? profile : {};
  const clean = (raw, max) => (typeof raw === "string" ? raw.slice(0, max) : "");
  return {
    name: clean(value.name, maxProfileNameLength),
    pronouns: clean(value.pronouns, maxProfilePronounsLength),
    tag: clean(value.tag, MAX_SYSTEM_TAG_LENGTH),
    description: clean(value.description, maxProfileTextLength),
    avatarUrl: cleanAvatarValue(value.avatarUrl),
    color: colorOr(value.color, defaultAccent),
  };
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function colorOr(value, fallback) {
  return isHexColor(value) ? value : fallback;
}

function rangeOr(value, min, max, fallback) {
  return inRange(value, min, max) ? value : fallback;
}

function migrateAppearance(value) {
  const appearance = value && typeof value === "object" ? value : {};
  const defaults = defaultAppearance;
  return {
    backgroundColor: colorOr(appearance.backgroundColor, defaults.backgroundColor),
    surfaceColor: colorOr(appearance.surfaceColor, defaults.surfaceColor),
    textColor: colorOr(appearance.textColor, defaults.textColor),
    mutedColor: colorOr(appearance.mutedColor, defaults.mutedColor),
    nameColor: colorOr(appearance.nameColor, defaults.nameColor),
    roleColor: colorOr(appearance.roleColor, defaults.roleColor),
    avatarSize: rangeOr(appearance.avatarSize, 48, 240, defaults.avatarSize),
    nameSize: rangeOr(appearance.nameSize, 12, 48, defaults.nameSize),
    roleSize: rangeOr(appearance.roleSize, 8, 32, defaults.roleSize),
    spacing: rangeOr(appearance.spacing, 0, 48, defaults.spacing),
  };
}

function migrateField(field) {
  const src = field && typeof field === "object" ? field : {};
  const style = src.style && typeof src.style === "object" ? src.style : {};
  const defaults = defaultFieldStyle;
  return {
    id: typeof src.id === "string" ? src.id : "",
    label: typeof src.label === "string" ? src.label : "",
    value: typeof src.value === "string" ? src.value : "",
    style: {
      color: colorOr(style.color, defaults.color),
      backgroundColor: colorOr(style.backgroundColor, defaults.backgroundColor),
      fontSize: rangeOr(style.fontSize, 10, 48, defaults.fontSize),
      width: style.width === "half" ? "half" : "full",
      minHeight: rangeOr(style.minHeight, 48, 500, defaults.minHeight),
    },
  };
}

function migrateProfileTemplate(template) {
  const src = template && typeof template === "object" ? template : {};
  const name = typeof src.name === "string" ? src.name.trim().slice(0, maxTemplateNameLength) : "";
  return {
    id: typeof src.id === "string" && src.id ? src.id : createId(),
    name: name || "Untitled template",
    color: colorOr(src.color, defaultAccent),
    symbolColor: colorOr(src.symbolColor, "#090812"),
    layout: profileLayouts.includes(src.layout) ? src.layout : "centered",
    appearance: migrateAppearance(src.appearance),
  };
}

function migrateProfileTemplates(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const result = [];
  for (const entry of raw) {
    const template = migrateProfileTemplate(entry);
    if (seen.has(template.id)) continue;
    seen.add(template.id);
    result.push(template);
    if (result.length >= maxTemplates) break;
  }
  return result;
}

function migrateSystemMap(raw, knownIds) {
  const value = raw && typeof raw === "object" ? raw : {};
  const links = [];
  const seenLinkKeys = new Set();
  for (const entry of Array.isArray(value.links) ? value.links : []) {
    const src = entry && typeof entry === "object" ? entry : {};
    const from = typeof src.from === "string" ? src.from : "";
    const to = typeof src.to === "string" ? src.to : "";
    if (!knownIds.has(from) || !knownIds.has(to) || from === to) continue;
    const key = from < to ? `${from}|${to}` : `${to}|${from}`;
    if (seenLinkKeys.has(key)) continue;
    seenLinkKeys.add(key);
    links.push({
      id: typeof src.id === "string" && src.id ? src.id : createId(),
      from,
      to,
      label: typeof src.label === "string" ? src.label.trim().slice(0, maxMapLabelLength) : "",
    });
    if (links.length >= maxMapLinks) break;
  }
  const positions = [];
  const seenPositionIds = new Set();
  for (const entry of Array.isArray(value.positions) ? value.positions : []) {
    const src = entry && typeof entry === "object" ? entry : {};
    const memberId = typeof src.memberId === "string" ? src.memberId : "";
    if (!knownIds.has(memberId) || seenPositionIds.has(memberId)) continue;
    if (!inRange(src.x, 0, 100) || !inRange(src.y, 0, 100)) continue;
    seenPositionIds.add(memberId);
    positions.push({
      memberId,
      x: Math.round(src.x),
      y: Math.round(src.y),
    });
    if (positions.length >= maxMapNodes) break;
  }
  return { links, positions };
}

function isValidAppearance(value) {
  return (
    value &&
    validHexColor.test(value.backgroundColor) &&
    validHexColor.test(value.surfaceColor) &&
    validHexColor.test(value.textColor) &&
    validHexColor.test(value.mutedColor) &&
    validHexColor.test(value.nameColor) &&
    validHexColor.test(value.roleColor) &&
    inRange(value.avatarSize, 48, 240) &&
    inRange(value.nameSize, 12, 48) &&
    inRange(value.roleSize, 8, 32) &&
    inRange(value.spacing, 0, 48)
  );
}

function isValidFieldStyle(value) {
  return (
    value &&
    validHexColor.test(value.color) &&
    validHexColor.test(value.backgroundColor) &&
    inRange(value.fontSize, 10, 48) &&
    ["full", "half"].includes(value.width) &&
    inRange(value.minHeight, 48, 500)
  );
}

function inRange(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max;
}

function hexToRelativeLuminance(hex) {
  const value = String(hex ?? "").trim();
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (!match) return null;
  let digits = match[1];
  if (digits.length === 3) {
    digits = digits
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const channels = [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
  const linear = channels.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function getContrastRatio(foreground, background) {
  const fg = hexToRelativeLuminance(foreground);
  const bg = hexToRelativeLuminance(background);
  if (fg === null || bg === null) return null;
  const lighter = Math.max(fg, bg);
  const darker = Math.min(fg, bg);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getReadableAccent(color, isLight) {
  const luminance = hexToRelativeLuminance(color);
  if (luminance === null) return isLight ? "#302a43" : "#ffffff";
  const whiteContrast = getContrastRatio("#ffffff", color) ?? 0;
  const darkContrast = getContrastRatio("#171525", color) ?? 0;
  if (whiteContrast >= 4.5 && whiteContrast >= darkContrast) return "#ffffff";
  if (darkContrast >= 4.5) return "#171525";
  // For colors too bright for either endpoint, use whichever endpoint has the
  // better contrast, guaranteeing a deterministic and maximized foreground.
  return whiteContrast >= darkContrast ? "#ffffff" : "#171525";
}

export function getContrastWarning(
  backgroundColor,
  textColor,
  mutedColor,
  surfaceColor,
  nameColor,
  roleColor,
) {
  const checks = [["text", textColor, backgroundColor, 4.5]];
  if (mutedColor) checks.push(["secondary text", mutedColor, backgroundColor, 4.5]);
  if (nameColor) checks.push(["name", nameColor, backgroundColor, 4.5]);
  if (roleColor) checks.push(["role", roleColor, backgroundColor, 4.5]);
  if (surfaceColor && mutedColor) {
    checks.push(["secondary text on cards", mutedColor, surfaceColor, 4.5]);
  }
  if (surfaceColor && textColor) {
    checks.push(["text on cards", textColor, surfaceColor, 4.5]);
  }
  const failures = [];
  for (const [label, fg, bg, min] of checks) {
    const ratio = getContrastRatio(fg, bg);
    if (ratio === null) continue;
    if (ratio < 3) {
      failures.push(`${label} (${ratio.toFixed(1)}:1, hard to read)`);
    } else if (ratio < min) {
      failures.push(`${label} (${ratio.toFixed(1)}:1, below ${min}:1)`);
    }
  }
  if (failures.length === 0) return null;
  return `Low contrast: ${failures.join(", ")}. Try a lighter or darker color.`;
}

function firstPrimes(count) {
  const primes = [];
  let candidate = 2;
  while (primes.length < count) {
    if (primes.every((prime) => candidate % prime !== 0)) primes.push(candidate);
    candidate += 1;
  }
  return primes;
}

const SHA256_PRIMES = firstPrimes(64);
const SHA256_K = SHA256_PRIMES.map(
  (prime) => Math.floor((Math.cbrt(prime) % 1) * 4294967296) >>> 0,
);
const SHA256_H = SHA256_PRIMES.slice(0, 8).map(
  (prime) => Math.floor((Math.sqrt(prime) % 1) * 4294967296) >>> 0,
);

function rotateRight(value, amount) {
  return ((value >>> amount) | (value << (32 - amount))) >>> 0;
}

export function sha256Hex(input) {
  const text = String(input ?? "");
  const bytes = [];
  for (let i = 0; i < text.length; i += 1) {
    let code = text.codePointAt(i);
    if (code > 0xffff) i += 1;
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  const bitLength = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const lengthBytes = [];
  let lengthValue = bitLength;
  for (let i = 0; i < 8; i += 1) {
    lengthBytes.unshift(lengthValue & 0xff);
    lengthValue = Math.floor(lengthValue / 256);
  }
  bytes.push(...lengthBytes);
  const hash = [...SHA256_H];
  const w = Array.from({ length: 64 }, () => 0);
  for (let block = 0; block < bytes.length; block += 64) {
    for (let t = 0; t < 16; t += 1) {
      const i = block + t * 4;
      w[t] = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t += 1) {
      const s0 = (rotateRight(w[t - 15], 7) ^ rotateRight(w[t - 15], 18) ^ (w[t - 15] >>> 3)) >>> 0;
      const s1 = (rotateRight(w[t - 2], 17) ^ rotateRight(w[t - 2], 19) ^ (w[t - 2] >>> 10)) >>> 0;
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = hash;
    for (let t = 0; t < 64; t += 1) {
      const bigS1 = (rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const temp1 = (h + bigS1 + ch + SHA256_K[t] + w[t]) >>> 0;
      const bigS0 = (rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (bigS0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    hash[0] = (hash[0] + a) >>> 0;
    hash[1] = (hash[1] + b) >>> 0;
    hash[2] = (hash[2] + c) >>> 0;
    hash[3] = (hash[3] + d) >>> 0;
    hash[4] = (hash[4] + e) >>> 0;
    hash[5] = (hash[5] + f) >>> 0;
    hash[6] = (hash[6] + g) >>> 0;
    hash[7] = (hash[7] + h) >>> 0;
  }
  return hash.map((value) => value.toString(16).padStart(8, "0")).join("");
}

const PIN_HASH_ROUNDS = 1000;

export function makePinSalt() {
  const globalCrypto = globalThis.crypto;
  if (globalCrypto?.getRandomValues) {
    const values = new Uint8Array(16);
    globalCrypto.getRandomValues(values);
    return [...values].map((value) => value.toString(16).padStart(2, "0")).join("");
  }
  return [...Array(16)]
    .map(() =>
      Math.floor(Math.random() * 256)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
}

export function hashPin(pin, salt) {
  let value = sha256Hex(`${salt}:${String(pin ?? "")}`);
  for (let round = 1; round < PIN_HASH_ROUNDS; round += 1) {
    value = sha256Hex(value);
  }
  return value;
}

const pinPattern = /^\d{4,12}$/;
const minPasswordLength = 6;
const maxPasswordLength = 64;

// Canonical form of a lock secret: digits-only PINs are used as-is;
// anything else is trimmed so leading/trailing spaces never matter.
export function normalizeLockSecret(secret) {
  const value = String(secret ?? "");
  return pinPattern.test(value) ? value : value.trim();
}

// The app lock accepts either a 4-12 digit PIN or a text password of at
// least 6 characters (spaces allowed, trimmed at the ends).
export function validateLockSecret(secret) {
  const value = String(secret ?? "");
  if (pinPattern.test(value)) return { valid: true, kind: "pin" };
  const trimmed = value.trim();
  if (trimmed.length < minPasswordLength) {
    return {
      valid: false,
      kind: "password",
      error: "Enter a PIN of 4 to 12 digits, or a password of at least 6 characters.",
    };
  }
  if (trimmed.length > maxPasswordLength) {
    return {
      valid: false,
      kind: "password",
      error: `Passwords can be at most ${maxPasswordLength} characters.`,
    };
  }
  return { valid: true, kind: "password" };
}

// Deterministic JSON with sorted object keys, so a backup checksum does
// not depend on key order in the file.
export function stableStringify(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => stableStringify(entry)).join(",")}]`;
  }
  const keys = Object.keys(value).sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
    .join(",")}}`;
}

export function backupChecksum(state) {
  return sha256Hex(stableStringify(state));
}

function backupCounts(payload) {
  return {
    members: Array.isArray(payload?.members) ? payload.members.length : 0,
    archivedMembers: Array.isArray(payload?.archivedMembers) ? payload.archivedMembers.length : 0,
    journals: Array.isArray(payload?.journals) ? payload.journals.length : 0,
    frontingSessions: Array.isArray(payload?.frontingSessions)
      ? payload.frontingSessions.length
      : 0,
  };
}

// Builds the full backup file payload: the state plus metadata and an
// integrity checksum. The checksum covers the state only, so it can be
// verified on import regardless of metadata changes.
export function buildBackupPayload(
  state,
  { appVersion = "", platform = "", exportedAt = new Date().toISOString() } = {},
) {
  const payload = { ...state };
  delete payload.exportedAt;
  delete payload.backupMeta;
  return {
    ...payload,
    exportedAt,
    backupMeta: {
      appVersion: String(appVersion),
      platform: String(platform),
      schemaVersion: payload.version ?? 3,
      exportedAt,
      counts: backupCounts(payload),
      checksum: backupChecksum(payload),
    },
  };
}

// True when the payload carries a checksum and it matches, false when it
// carries one that does not match, null when there is no checksum.
export function verifyBackupChecksum(raw) {
  if (!raw || typeof raw !== "object") return null;
  const expected = raw.backupMeta?.checksum;
  if (typeof expected !== "string" || !expected) return null;
  const { exportedAt: _exportedAt, backupMeta: _backupMeta, ...payload } = raw;
  return backupChecksum(payload) === expected;
}

// Privacy-safe diagnostics for bug reports: counts, sizes, and settings
// shape only — never names, notes, or any user text.
export function buildDiagnostics(
  state,
  { appVersion = "", platform = "", exportedAt = new Date().toISOString() } = {},
) {
  return {
    kind: "stellarlink-diagnostics",
    appVersion: String(appVersion),
    platform: String(platform),
    exportedAt,
    schemaVersion: state?.version ?? null,
    counts: backupCounts(state),
    storage: { stateBytes: JSON.stringify(state ?? {}).length },
    settings: {
      darkMode: state?.settings?.darkMode === true,
      highContrast: state?.settings?.highContrast === true,
      accent: state?.settings?.accent ?? null,
      fontSize: state?.settings?.fontSize ?? null,
      fontChoice: state?.settings?.fontChoice ?? null,
      memberTerm: state?.settings?.memberTerm ?? null,
      systemTerm: state?.settings?.systemTerm ?? null,
      checkInReminders: state?.settings?.checkInReminders === true,
      customGreetingSet: Boolean(state?.settings?.customGreeting),
    },
  };
}

function simplyPluralUnwrap(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const candidates = [raw, raw.data, raw.export, raw.backup];
  for (const candidate of candidates) {
    if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
      if (Array.isArray(candidate.members)) return candidate;
      if (
        candidate.members &&
        typeof candidate.members === "object" &&
        !Array.isArray(candidate.members)
      ) {
        return candidate;
      }
    }
  }
  return null;
}

function isStellarlinkStateShape(raw) {
  return raw?.version === 3 && Array.isArray(raw?.members) && Array.isArray(raw?.journals);
}

export function isSimplyPluralExport(raw) {
  if (isStellarlinkStateShape(raw)) return false;
  const unwrapped = simplyPluralUnwrap(raw);
  if (!unwrapped) return false;
  const members = Array.isArray(unwrapped.members)
    ? unwrapped.members
    : Object.values(unwrapped.members ?? {});
  return members.some((member) => member && typeof member === "object");
}

function spString(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function spTimestamp(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(value > 1e11 ? value : value * 1000);
    return Number.isNaN(date.getTime()) ? "" : date.toISOString();
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? "" : new Date(parsed).toISOString();
  }
  return "";
}

function spColor(value, fallback) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (validHexColor.test(trimmed)) return trimmed;
    if (/^[\da-f]{6}$/i.test(trimmed)) return `#${trimmed}`;
  }
  return fallback;
}

export function convertSimplyPluralExport(raw) {
  if (!isSimplyPluralExport(raw)) return null;
  const source = simplyPluralUnwrap(raw);
  const memberEntries = Array.isArray(source.members)
    ? source.members.map((member) => [member?.id ?? member?.uuid ?? "", member])
    : Object.entries(source.members ?? {});
  const byOriginalId = new Map();
  const byName = new Map();
  const members = [];
  for (const [key, rawMember] of memberEntries) {
    if (!rawMember || typeof rawMember !== "object") continue;
    const name = spString(rawMember.name, rawMember.displayName) || "Unnamed";
    const member = createMember(name, spString(rawMember.role) || "member");
    member.pronouns = spString(rawMember.pronouns, rawMember.pronoun).slice(
      0,
      maxProfilePronounsLength,
    );
    member.notes = spString(
      rawMember.description,
      rawMember.bio,
      rawMember.notes,
      rawMember.about,
    ).slice(0, maxProfileTextLength);
    member.birthday = spString(rawMember.birthday, rawMember.dateOfBirth);
    member.color = spColor(
      rawMember.color ?? rawMember.colour,
      profileColors[members.length % profileColors.length],
    );
    member.symbolColor = spColor(rawMember.symbolColor, member.color);
    const avatar = spString(rawMember.avatarUrl, rawMember.avatar, rawMember.imageUrl);
    member.avatarUrl = avatar ? cleanAvatarValue(avatar) : "";
    members.push(member);
    const originalId = spString(rawMember.id, rawMember.uuid, key);
    if (originalId) byOriginalId.set(originalId, member.id);
    byName.set(name.toLowerCase(), member.id);
  }
  if (members.length === 0) return null;
  let state = { ...createInitialState(), members };
  const history =
    source.frontingHistory ??
    source.frontHistory ??
    source.frontingSessions ??
    source.fronts ??
    source.history ??
    source.sessions ??
    [];
  if (Array.isArray(history)) {
    const resolveMember = (ref) => {
      if (typeof ref === "string") {
        return byOriginalId.get(ref) ?? byName.get(ref.toLowerCase()) ?? "";
      }
      if (ref && typeof ref === "object") {
        return resolveMember(spString(ref.id, ref.uuid, ref.name));
      }
      return "";
    };
    for (const rawSession of history) {
      if (!rawSession || typeof rawSession !== "object") continue;
      const refs = [
        rawSession.memberId,
        rawSession.member,
        rawSession.memberIds,
        rawSession.fronterId,
        rawSession.alterId,
      ].flatMap((ref) => (Array.isArray(ref) ? ref : [ref]));
      const memberIds = [...new Set(refs.map(resolveMember).filter(Boolean))];
      const startedAt = spTimestamp(
        rawSession.startedAt ?? rawSession.start ?? rawSession.from ?? rawSession.begin,
      );
      if (memberIds.length === 0 || !startedAt) continue;
      const endedAt = spTimestamp(
        rawSession.endedAt ?? rawSession.end ?? rawSession.to ?? rawSession.endTime,
      );
      const meta = {
        note: spString(rawSession.note, rawSession.notes, rawSession.comment),
        tags: Array.isArray(rawSession.tags)
          ? rawSession.tags.filter((tag) => typeof tag === "string")
          : [],
        approximate: rawSession.approximate === true,
      };
      try {
        state = createFrontEntry(state, memberIds, startedAt, endedAt, meta);
      } catch {
        continue;
      }
    }
  }
  const systemName = spString(source.systemName, source.system?.name, source.system?.displayName);
  if (systemName) {
    state = {
      ...state,
      systemProfile: {
        ...state.systemProfile,
        name: systemName.slice(0, maxProfileNameLength),
      },
    };
  }
  return validateState(state);
}
