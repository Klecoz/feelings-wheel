import { describe, expect, it } from "vitest";
import { deleteEntry, restoreEntries, updateEntry } from "./entries";
import { emptyStore, parseStore, type Entry } from "./storage";
import { exportJson, importJson } from "./transfer";

const entry = (id: string): Entry => ({
  id,
  at: "2026-08-20T10:00:00.000Z",
  emotionIds: ["sad"],
  tags: [],
  createdAt: "2026-08-20T10:00:00.000Z",
});
const both = { ...emptyStore(), entries: [entry("a"), entry("b")] };
const ids = (store: { entries: Entry[] }) => store.entries.map((e) => e.id);

describe("deletions across devices", () => {
  const gone = deleteEntry(both, "a");

  it("does not bring a deleted entry back from an older file", () => {
    expect(ids(importJson(exportJson(both), gone).store)).toEqual(["b"]);
  });

  it("removes it on the other device, and only it", () => {
    const result = importJson(exportJson(gone), both);
    expect(ids(result.store)).toEqual(["b"]);
    expect(result).toMatchObject({ added: 0, removed: 1 });
    // and it stays gone there too
    expect(ids(importJson(exportJson(both), result.store).store)).toEqual(["b"]);
  });

  it("lets an edit made after the deletion win", () => {
    const early = { ...gone, deleted: { a: "2026-08-21T00:00:00.000Z" } };
    const edited = updateEntry(both, "a", { note: "kept" });
    for (const store of [
      importJson(exportJson(early), edited).store,
      importJson(exportJson(edited), early).store,
    ]) {
      expect(ids(store).sort()).toEqual(["a", "b"]);
      expect(store.deleted).toEqual({});
    }
  });

  it("forgets the deletion on undo", () => {
    const undone = restoreEntries(gone, [entry("a")]);
    expect(undone.deleted).toEqual({});
    expect(ids(importJson(exportJson(undone), both).store).sort()).toEqual(["a", "b"]);
  });

  it("reads stores and files from before deletions were recorded", () => {
    expect(parseStore({ entries: [entry("a")], sessions: [] }).deleted).toEqual({});
    const old = JSON.parse(exportJson(both));
    delete old.deleted;
    expect(ids(importJson(JSON.stringify(old), emptyStore()).store)).toEqual(["a", "b"]);
  });

  it("keeps the record through storage, without any content", () => {
    const stored = parseStore(JSON.parse(JSON.stringify(gone)));
    expect(stored.deleted).toEqual(gone.deleted);
    expect(Object.keys(stored.deleted)).toEqual(["a"]);
    expect(parseStore({ deleted: { a: "junk", b: 3 } }).deleted).toEqual({});
  });
});
