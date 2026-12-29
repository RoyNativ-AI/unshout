import type { Finding, Screen } from "./types.ts";

const FEWER_ROWS = 2 / 3;
const MOST_NAMES = 5; // more than this is one finding with a number

const count = (number: number, one: string) => `${number} ${one}${number === 1 ? "" : "s"}`;

const wordsOf = (name: string) => name.toLowerCase().match(/\p{L}+|\p{N}+/gu) ?? [];

// Other words for the same action, such as "Late 5" and "Late 5 up to 82 min". More than half of the words stay.
const isSameAction = (old: string[], now: string[]) => {
  const same = old.filter((word) => now.includes(word)).length;
  return same === old.length || same > old.length / 2 || (now.length > 0 && now.every((word) => old.includes(word)));
};

// A new design that lost what helps people find things. These are signs and not proof: something may be gone on purpose.
export function compareScreens(old: Screen, now: Screen): Finding[] {
  const findings: Finding[] = [];
  const add = (level: Finding["level"], where: string, message: string) => findings.push({ level, rule: "A70", where, message });

  // A picture that got a better name counts as a logo now, and it is still here
  if (now.photos + Math.max(0, now.logos - old.logos) < old.photos / 2)
    add("error", "photos", `The old screen had ${count(old.photos, "photo")} and this one has ${now.photos || "none"}`);
  if (old.logos && !now.logos) add("error", "logos", `The old screen had ${count(old.logos, "logo")} and this one has none`);
  if ((old.colors.length >= 3 && now.colors.length <= 1) || (old.colors.length === 2 && !now.colors.length))
    add(
      "error",
      "colors",
      `The old screen told things apart with ${old.colors.join(", ")}, and this one has ${now.colors[0] ?? "only grey"}`,
    );
  if (old.cards && !now.cards) add("warning", "groups", `The old screen had ${count(old.cards, "card")} and this one has none`);
  if (now.rows < old.rows * FEWER_ROWS)
    add("warning", "rows", `The first screen showed ${count(old.rows, "row")} and now it shows ${now.rows || "none"}`);

  const known = now.known.map(wordsOf);
  const gone = old.actions.filter((name) => !known.some((words) => isSameAction(wordsOf(name), words)));
  for (const name of gone.slice(0, MOST_NAMES)) add("warning", `"${name}"`, "This action was on the old screen and it is gone");
  if (gone.length > MOST_NAMES)
    add("warning", "more actions", `${gone.length - MOST_NAMES} more are gone: ${gone.slice(MOST_NAMES).join(", ").slice(0, 200)}`);
  return findings;
}
