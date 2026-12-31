import { isEntry, parseStore, type Entry, type Store } from "./storage";

/**
 * Moving your record between phone and laptop, by hand. There is no server, so
 * this file is the sync mechanism.
 *
 * It is plain JSON and not encrypted: treat the file like a private document.
 */

export const EXPORT_KIND = "feelings-wheel-export";

export interface ExportFile {
  kind: typeof EXPORT_KIND;
  version: number;
  exportedAt: string;
  entries: Entry[];
  sessions: string[];
  /** Absent in files made before deletions were recorded. */
  deleted?: Record<string, string>;
}
// Note: the wheel preference is deliberately absent - it belongs to a device.

export function exportJson(store: Store, now: Date = new Date()): string {
  const file: ExportFile = {
    kind: EXPORT_KIND,
    version: store.version,
    exportedAt: now.toISOString(),
    entries: store.entries,
    sessions: store.sessions,
    deleted: store.deleted,
  };
  return JSON.stringify(file, null, 2);
}

export function suggestedFilename(now: Date = new Date()): string {
  // The local date, not the UTC one. Everywhere else in the app a day is the
  // day you were living in, and an export made at 8pm should not be filed
  // under tomorrow.
  const stamp =
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}` +
    `-${String(now.getDate()).padStart(2, "0")}`;
  return `feelings-wheel-${stamp}.json`;
}

export interface ImportResult {
  store: Store;
  added: number;
  /** Already here, but edited more recently in the file. */
  updated: number;
  /** Were here, but had been deleted on the other device. */
  removed: number;
  skipped: number;
  sessionsAdded: number;
}

export class ImportError extends Error {}

const lastTouched = (entry: Entry) => Date.parse(entry.updatedAt ?? entry.createdAt) || 0;

/**
 * Merge by id rather than replace. Importing the laptop's file onto the phone
 * must not delete what the phone already holds — that would turn a sync into
 * silent data loss, which is the worst thing this app could do.
 *
 * An id present on both sides keeps whichever copy was edited last, so a
 * correction made on one device reaches the other. A tie keeps the local copy.
 *
 * Deletions travel too, in both directions. An edit made after the deletion
 * wins over it, since losing words is worse than having to delete them again.
 */
export function importJson(text: string, existing: Store): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ImportError("That file isn't valid JSON.");
  }

  if (!raw || typeof raw !== "object") {
    throw new ImportError("That file doesn't look like a feelings wheel export.");
  }

  const file = raw as Partial<ExportFile>;
  if (file.kind !== EXPORT_KIND) {
    throw new ImportError("That file doesn't look like a feelings wheel export.");
  }

  const incoming = parseStore({
    version: existing.version,
    entries: Array.isArray(file.entries) ? file.entries.filter(isEntry) : [],
    sessions: file.sessions,
    deleted: file.deleted,
  });

  const deleted = { ...incoming.deleted };
  for (const [id, when] of Object.entries(existing.deleted)) {
    if (!deleted[id] || Date.parse(when) > Date.parse(deleted[id])) deleted[id] = when;
  }
  const survives = (entry: Entry) => {
    const when = deleted[entry.id];
    return !when || lastTouched(entry) > Date.parse(when);
  };

  const known = new Set(existing.entries.map((entry) => entry.id));
  const fresh = incoming.entries.filter((entry) => !known.has(entry.id) && survives(entry));
  const incomingById = new Map(incoming.entries.map((entry) => [entry.id, entry]));
  let updated = 0;
  const merged = existing.entries.map((entry) => {
    const other = incomingById.get(entry.id);
    if (!other || lastTouched(other) <= lastTouched(entry)) return entry;
    updated++;
    return other;
  });
  const kept = merged.filter(survives);
  const entries = [...kept, ...fresh];
  for (const entry of entries) delete deleted[entry.id];
  const sessions = new Set(existing.sessions);
  const sessionsBefore = sessions.size;
  for (const date of incoming.sessions) sessions.add(date);

  return {
    store: {
      version: existing.version,
      entries,
      deleted,
      sessions: [...sessions].sort(),
      // Kept from this device. How the wheel looks here is a preference of
      // this screen, not part of the record being carried over.
      overview: existing.overview,
    },
    added: fresh.length,
    updated,
    removed: merged.length - kept.length,
    skipped: incoming.entries.length - fresh.length - updated,
    sessionsAdded: sessions.size - sessionsBefore,
  };
}
