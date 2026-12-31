import { EMOTIONS, type EmotionNode } from "../data/emotions";

/**
 * Best match first: words starting with the query, then words containing it,
 * then words whose definition mentions it — for when you can describe a feeling
 * but not name it.
 */
export function searchWords(query: string, limit = 8): EmotionNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const rank = (node: EmotionNode) => {
    const label = node.label.toLowerCase();
    if (label.startsWith(q)) return 0;
    if (label.includes(q)) return 1;
    // Short fragments turn up in almost every definition.
    return q.length >= 3 && node.gloss.toLowerCase().includes(q) ? 2 : 3;
  };
  return EMOTIONS.map((node) => ({ node, score: rank(node) }))
    .filter((match) => match.score < 3)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((match) => match.node);
}
