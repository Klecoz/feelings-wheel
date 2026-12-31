import { longDate } from "./datetime";
import { sortEntries } from "./entries";
import { summarise, type SummaryWindow, type Tally } from "./sessions";
import { pathLabels } from "./tree";

const times = (t: Tally) => (t.count > 1 ? `${t.label} (${t.count})` : t.label);

/**
 * The summary as plain text, to paste into a message or notes. It lets you
 * share this page alone instead of handing over an unlocked phone.
 */
export function summaryText(window: SummaryWindow, now: Date): string {
  const summary = summarise(window.entries);
  const count = `${summary.total} ${summary.total === 1 ? "check-in" : "check-ins"}`;
  const end = longDate(window.to ?? now);
  const lines = [
    window.from
      ? `Feelings from ${longDate(window.from)} to ${end}`
      : `Feelings up to ${end}`,
    count,
    "",
    `Broadly: ${summary.byCore.map(times).join(", ")}`,
  ];
  if (summary.tags.length) lines.push(`Alongside: ${summary.tags.map(times).join(", ")}`);
  lines.push("");

  // Oldest first: read aloud, it should run forwards.
  for (const entry of sortEntries(window.entries).reverse()) {
    const day = new Date(entry.at).toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    const words = entry.emotionIds.map((id) => {
      const [word, ...family] = pathLabels(id);
      return family.length ? `${word} (${family.reverse().join(" › ")})` : (word ?? id);
    });
    const tags = entry.tags.length ? ` [${entry.tags.join(", ")}]` : "";
    lines.push(`${day}: ${words.join(", ")}${tags}`);
    if (entry.note) lines.push(`  "${entry.note}"`);
  }
  return lines.join("\n");
}
