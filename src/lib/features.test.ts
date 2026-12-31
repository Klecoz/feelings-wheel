import { describe, expect, it } from "vitest";
import { CORES, EMOTIONS } from "../data/emotions";
import { createEntry, deleteEntry, restoreEntries, updateEntry } from "./entries";
import { labelLines, labelStylesFor } from "./labels";
import { computeLayout } from "./layout";
import { searchWords } from "./search";
import { sessionWindows } from "./sessions";
import { emptyStore, isEntry, parseStore, type Entry } from "./storage";
import { summaryText } from "./summary-text";
import { exportJson, importJson } from "./transfer";

const on = (day: number, id = `d${day}`): Entry => ({
  id,
  at: new Date(2026, 7, day, 12).toISOString(),
  emotionIds: ["sad"],
  tags: [],
  createdAt: new Date(2026, 7, day, 12).toISOString(),
});
const now = new Date(2026, 7, 25);

describe("stretches between sessions", () => {
  const store = {
    ...emptyStore(),
    sessions: ["2026-08-05", "2026-08-15", "2027-01-01"],
    entries: [on(1), on(5), on(10), on(15), on(20)],
  };

  it("puts every check-in in exactly one stretch, newest first", () => {
    expect(sessionWindows(store, now).map((w) => w.entries.map((e) => e.id))).toEqual([
      ["d15", "d20"],
      ["d5", "d10"],
      ["d1"],
    ]);
  });

  it("omits an empty stretch before the first session", () => {
    const later = { ...store, entries: [on(20)] };
    expect(sessionWindows(later, now)).toHaveLength(2);
  });

  it("dates copied text to the session that closed the stretch", () => {
    expect(summaryText(sessionWindows(store, now)[1]!, now)).toMatch(/5.* to .*15/);
  });
});

describe("notes", () => {
  it("are trimmed, and absent when blank", () => {
    const draft = { emotionIds: ["sad"], tags: [], at: now };
    expect(createEntry({ ...draft, note: "  a long day \n" }).note).toBe("a long day");
    expect(createEntry({ ...draft, note: "  " })).not.toHaveProperty("note");
  });

  it("survive storage, export and copying, and can be cleared", () => {
    const store = { ...emptyStore(), entries: [{ ...on(20), note: "a long day" }] };
    expect(parseStore(JSON.parse(JSON.stringify(store))).entries).toEqual(store.entries);
    expect(importJson(exportJson(store), emptyStore()).store.entries).toEqual(store.entries);
    expect(summaryText(sessionWindows(store, now)[0]!, now)).toContain("a long day");
    expect(updateEntry(store, "d20", { note: undefined }).entries[0]!.note).toBeUndefined();
    expect(isEntry({ ...on(1), note: 5 })).toBe(false);
  });
});

describe("undoing a delete", () => {
  it("restores the entry unchanged, once", () => {
    const store = { ...emptyStore(), entries: [on(1), on(2)] };
    const restored = restoreEntries(deleteEntry(store, "d1"), [on(1)]);
    expect(restored.entries).toHaveLength(2);
    expect(restored.entries).toContainEqual(on(1));
    expect(restoreEntries(restored, [on(1)]).entries).toHaveLength(2);
  });
});

describe("word search", () => {
  it("finds both Overwhelmeds, which sit in different families", () => {
    const ids = searchWords("over").slice(0, 2).map((n) => n.coreId);
    expect(ids.sort()).toEqual(["bad", "fearful"]);
  });
  it("puts names before definitions, and searches definitions", () => {
    expect(searchWords("sad")[0]!.id).toBe("sad");
    expect(searchWords("stomach").map((n) => n.label)).toContain("Nauseated");
  });
  it("returns nothing for blank or unknown text", () => {
    expect(searchWords("  ")).toEqual([]);
    expect(searchWords("zzzz")).toEqual([]);
  });
});

describe("type size with a core open", () => {
  const lines = new Map(EMOTIONS.map((n) => [n.id, labelLines(n.label)]));
  it.each(CORES.map((c) => c.id))("%s stays above 10.9px on a 390px phone", (core) => {
    const styles = labelStylesFor(computeLayout(core), core, 197, lines);
    for (const node of EMOTIONS.filter((n) => n.coreId === core && n.id !== core)) {
      // 382px of width shows a 400-unit drawing.
      expect((styles.get(node.id)!.fontSize * 382) / 400, node.label).toBeGreaterThan(10.9);
    }
  });
});
