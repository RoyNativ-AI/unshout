import type { MergedFinding } from "./report.ts";

// When a product keeps its look, these are the choice of its owner and not mistakes. The same lists are in SKILL.md, under Fix.
const TASTE = "A7 A9 A10 A11 A13 A21 A23 A28 A29 A30 A56 A71 A72 A73 A74 A75 A76 C21 C33 C34".split(" ");
const ASK = "A26 A27".split(" "); // need facts or a decision that only the owner has

export function splitTaste(findings: MergedFinding[]) {
  const isTaste = ({ rule, message }: MergedFinding) =>
    TASTE.includes(rule) || ASK.includes(rule) || (rule === "A43" && message.includes("text sizes on one page"));
  return { problems: findings.filter((finding) => !isTaste(finding)), choices: findings.filter(isTaste) };
}

export function printChoices(choices: MergedFinding[]) {
  if (!choices.length) return;
  console.log("\nNot changed in Fix mode. Offer them to the owner, or ask:");
  for (const [rule, all] of Map.groupBy(choices, (finding) => finding.rule))
    console.log(`        ${rule.padEnd(4)} ${all[0].message}${all.length > 1 ? `, and ${all.length - 1} more` : ""}`);
}
