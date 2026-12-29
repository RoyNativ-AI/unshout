import type { Result, Scheme } from "./check-page.ts";
import type { Finding } from "./types.ts";

export type MergedFinding = Finding & { widths: number[]; schemes: Scheme[] };

// One problem in one place is one finding, with every width and mode it was seen in
export function merge(results: Result[]): MergedFinding[] {
  const merged = new Map<string, MergedFinding>();
  for (const { width, scheme, findings } of results) {
    for (const finding of findings) {
      const key = `${finding.rule}|${finding.where}`;
      const entry = merged.get(key) ?? { ...finding, widths: [], schemes: [] };
      merged.set(key, entry);
      if (!entry.widths.includes(width)) entry.widths.push(width);
      if (!entry.schemes.includes(scheme)) entry.schemes.push(scheme);
    }
  }
  return [...merged.values()].sort((a, b) => a.level.localeCompare(b.level) || a.rule.localeCompare(b.rule));
}

export function print(findings: MergedFinding[]) {
  for (const { level, rule, where, message, widths, schemes } of findings) {
    const mode = schemes.length === 1 && rule !== "A27" ? `, ${schemes[0]} mode only` : "";
    console.log(`${level.padEnd(7)} ${rule.padEnd(4)} ${message}\n             at ${where} [${widths.join(", ")}${mode}]`);
  }
}
