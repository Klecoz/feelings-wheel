import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { paletteFor } from "../data/colors";
import { CORE_IDS } from "../data/emotions";
import { Wheel } from "../components/Wheel";
import { WordSearch } from "../components/WordSearch";
import { InfoStrip } from "../components/InfoStrip";
import { SelectionTray } from "../components/SelectionTray";
import { SaveSheet } from "../components/SaveSheet";
import { toggleSelection } from "../lib/selection";
import { addEntry, createEntry, knownTags, updateEntry } from "../lib/entries";
import { relativeDay } from "../lib/datetime";
import { loadDraft, saveDraft } from "../lib/draft";
import { useStore } from "../lib/store-context";

/**
 * Keying the screen on the edit target is what lets the selection be seeded
 * straight from the entry: changing which entry you are editing remounts the
 * screen instead of leaving stale words behind.
 */
export function WheelRoute() {
  const [params] = useSearchParams();
  return <WheelScreen key={params.get("edit") ?? "new"} />;
}

function WheelScreen() {
  const { coreId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { store, update } = useStore();

  // Editing an existing check-in reuses this whole screen, so you can change
  // which feelings it holds — not just its date and tags. The id rides in the
  // query string rather than router state so a refresh does not lose it.
  const editingId = params.get("edit");
  const editing = editingId
    ? store.entries.find((entry) => entry.id === editingId)
    : undefined;

  // Seeded once from the entry being edited. WheelRoute keys this component on
  // the edit id, so switching to a different entry remounts and reseeds rather
  // than needing an effect to reconcile the two.
  const [selectedIds, setSelectedIds] = useState<string[]>(
    () => editing?.emotionIds ?? loadDraft(),
  );
  // Edits are left out: a half-changed old entry should not become a new one.
  const isEditing = editing !== undefined;
  useEffect(() => {
    if (!isEditing) saveDraft(selectedIds);
  }, [isEditing, selectedIds]);
  const [touched, setTouched] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  const focusedCoreId = coreId && CORE_IDS.includes(coreId) ? coreId : null;

  // Focus lives in the URL, so the phone's back button closes a core for free.
  // The edit id has to survive that trip.
  const suffix = editingId ? `?edit=${encodeURIComponent(editingId)}` : "";

  const onFocus = useCallback(
    (next: string | null) => {
      setTouched(next);
      navigate(next ? `/c/${next}${suffix}` : `/${suffix}`);
    },
    [navigate, suffix],
  );

  const onPick = useCallback((id: string) => {
    setTouched(id);
    setSelectedIds((current) => toggleSelection(current, id));
  }, []);

  const tags = useMemo(() => knownTags(store.entries), [store.entries]);

  const save = (at: Date, chosenTags: string[], note: string) => {
    if (editing) {
      const id = editing.id;
      update((current) =>
        updateEntry(current, id, {
          at: at.toISOString(),
          tags: chosenTags,
          note: note.trim() || undefined,
          emotionIds: selectedIds,
        }),
      );
      return;
    }
    update((current) =>
      addEntry(current, createEntry({ emotionIds: selectedIds, tags: chosenTags, note, at })),
    );
    // Straight away, so a reload cannot offer the same words for saving twice.
    saveDraft([]);
  };

  const closeSheet = (didSave: boolean) => {
    setSaving(false);
    if (!didSave) return;
    if (editing) {
      navigate("/history");
      return;
    }
    const count = selectedIds.length;
    setSelectedIds([]);
    setSaved(`Saved ${count} ${count === 1 ? "feeling" : "feelings"}`);
    window.setTimeout(() => setSaved(null), 2600);
  };

  // Everything on this screen takes on a little of the open feeling's color.
  const tint = focusedCoreId ? paletteFor(focusedCoreId) : null;
  const tinted = tint
    ? ({
        backgroundColor: `color-mix(in srgb, ${tint.core} 5%, var(--color-ground))`,
        "--color-accent": tint.core,
        "--color-on-accent": tint.on,
      } as CSSProperties)
    : undefined;

  return (
    <div
      className="flex min-h-0 flex-1 flex-col bg-[var(--color-ground)] transition-colors duration-500 lg:flex-row"
      style={tinted}
    >
      {/* The SVG has a square viewBox and the default xMidYMid meet, so it
          sizes itself to the smaller of this box's two dimensions. Forcing a
          square wrapper instead made the wheel take its size from the taller
          axis and overflow the width of a phone. */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <WordSearch
          onChoose={(node) => {
            onFocus(node.coreId);
            setTouched(node.id);
            setSelectedIds((current) =>
              current.includes(node.id) ? current : toggleSelection(current, node.id),
            );
          }}
        />
        {editing && (
          <div className="flex items-center gap-3 border-b border-[var(--color-line)] bg-[var(--color-accent-soft)] px-4 py-2 text-sm">
            <span className="flex-1">
              Editing your check-in from {relativeDay(new Date(editing.at)).toLowerCase()}
            </span>
            <button
              type="button"
              onClick={() => navigate("/history")}
              className="min-h-9 rounded-lg border border-[var(--color-ink-faint)] px-3 text-xs font-medium"
            >
              Cancel
            </button>
          </div>
        )}
        {!editing && (
          <h1 className="hidden px-5 pt-5 pr-20 text-[28px] leading-tight font-bold tracking-tight [@media(min-height:640px)]:block lg:px-8 lg:pt-7">
            What are you feeling?
          </h1>
        )}
        <div className="flex min-h-0 flex-1 items-center justify-center p-1 sm:p-4">
          <Wheel
            focusedCoreId={focusedCoreId}
            overviewMode={store.overview}
            selectedIds={selectedIds}
            onFocus={onFocus}
            onPick={onPick}
          />
        </div>
      </div>

      <div className="flex shrink-0 flex-col border-t border-[var(--color-line)] bg-[var(--color-surface)] lg:w-84 lg:border-t-0 lg:border-l">
        <InfoStrip
          id={touched}
          onPickCore={
            focusedCoreId && touched === focusedCoreId && !selectedIds.includes(focusedCoreId)
              ? () => onPick(focusedCoreId)
              : undefined
          }
        />
        <SelectionTray
          selectedIds={selectedIds}
          saveLabel={editing ? "Save changes" : undefined}
          onRemove={(id) => setSelectedIds((c) => c.filter((s) => s !== id))}
          onClear={() => setSelectedIds([])}
          onSave={() => setSaving(true)}
        />
      </div>

      {saved && (
        <p
          role="status"
          className="passing fixed inset-x-0 bottom-24 z-20 mx-auto flex w-fit items-center gap-2 rounded-full bg-[var(--color-ink)] py-2.5 pr-5 pl-3.5 text-sm font-semibold text-[var(--color-surface)] shadow-lg"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
          {saved}
        </p>
      )}

      {saving && (
        <SaveSheet
          title={editing ? "Save your changes" : "Save this check-in"}
          selectedIds={selectedIds}
          initialAt={editing ? new Date(editing.at) : new Date()}
          initialTags={editing ? editing.tags : []}
          initialNote={editing?.note ?? ""}
          knownTags={tags}
          onClosed={closeSheet}
          onSave={save}
        />
      )}
    </div>
  );
}
