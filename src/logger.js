// Structured, privacy-safe logging shared by desktop, mobile, and main.
//
// Callers pass an event name plus small numeric/boolean/key metadata
// only — never member names, notes, journal text, or file contents.
// Output is one JSON object per line on the matching console channel.
export function logEvent(level, event, meta = {}) {
  const entry = { ts: new Date().toISOString(), level, event, ...meta };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export function logInfo(event, meta) {
  logEvent("info", event, meta);
}

export function logWarn(event, meta) {
  logEvent("warn", event, meta);
}

export function logError(event, meta) {
  logEvent("error", event, meta);
}
