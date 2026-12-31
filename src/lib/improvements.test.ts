import { beforeEach, describe, expect, it } from "vitest";
import { loadDraft, saveDraft } from "./draft";
import { updateEntry } from "./entries";
import { windowSinceLastSession } from "./sessions";
import { emptyStore, type Entry } from "./storage";
import { summaryText } from "./summary-text";
import { exportJson, importJson } from "./transfer";

const entry = (over: Partial<Entry> = {}): Entry => ({
  id: "a",
  at: new Date(2026, 7, 20, 12).toISOString(),
  emotionIds: ["sad.lonely.isolated"],
  tags: ["work"],
  createdAt: "2026-08-20T10:00:00.000Z",
  ...over,
});

describe("carrying edits between devices", () => {
  const original = { ...emptyStore(), entries: [entry()] };
  const edited = updateEntry(original, "a", { emotionIds: ["sad.guilty.ashamed"] });

  it("takes the copy edited last", () => {
    const result = importJson(exportJson(edited), original);
    expect(result.store.entries).toEqual(edited.entries);
    expect(result).toMatchObject({ added: 0, updated: 1, skipped: 0 });
  });

  it("does not let an older file undo a newer edit", () => {
    const result = importJson(exportJson(original), edited);
    expect(result.store.entries).toEqual(edited.entries);
    expect(result).toMatchObject({ added: 0, updated: 0, skipped: 1 });
  });
});

describe("the unsaved selection", () => {
  beforeEach(() => sessionStorage.clear());

  it("survives, and clears when emptied", () => {
    saveDraft(["sad", "angry.mad"]);
    expect(loadDraft()).toEqual(["sad", "angry.mad"]);
    saveDraft([]);
    expect(loadDraft()).toEqual([]);
  });

  it("ignores corrupt or unknown values", () => {
    sessionStorage.setItem("feelings-wheel/draft", "{oops");
    expect(loadDraft()).toEqual([]);
    sessionStorage.setItem("feelings-wheel/draft", '["sad","nope",7]');
    expect(loadDraft()).toEqual(["sad"]);
  });
});

describe("the summary as text", () => {
  it("covers only the session window, oldest first, with families and tags", () => {
    const store = {
      ...emptyStore(),
      sessions: ["2026-08-15"],
      entries: [
        entry({ id: "late", at: new Date(2026, 7, 22, 12).toISOString(), emotionIds: ["bad"], tags: [] }),
        entry(),
        entry({ id: "old", at: new Date(2026, 7, 1, 12).toISOString(), emotionIds: ["happy"] }),
      ],
    };
    const now = new Date(2026, 7, 25);
    const text = summaryText(windowSinceLastSession(store, now), now);
    expect(text).toContain("2 check-ins");
    expect(text).toContain("Isolated (Sad › Lonely) [work]");
    expect(text).not.toContain("Happy");
    expect(text.indexOf("Isolated")).toBeLessThan(text.lastIndexOf("Bad"));
  });
});
