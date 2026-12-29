import type { Scheme } from "./check-page.ts";
import type { Finding } from "./types.ts";

export type PageFindings = { page: string; width: number; scheme: Scheme; findings: Finding[] };
export type MergedFinding = Finding & { page: string; widths: number[]; schemes: Scheme[] };

// One problem in one place is one finding, with every width and mode it was seen in
export function merge(results: PageFindings[]): MergedFinding[] {
  const merged = new Map<string, MergedFinding>();
  for (const { page, width, scheme, findings } of results) {
    for (const finding of findings) {
      const key = `${page}|${finding.rule}|${finding.where}`;
      const entry = merged.get(key) ?? { page, ...finding, widths: [], schemes: [] };
      merged.set(key, entry);
      if (finding.level === "error") entry.level = "error";
      if (finding.message !== entry.message && !entry.message.includes(" (at ")) entry.message += ` (at ${entry.widths[0]})`;
      if (!entry.widths.includes(width)) entry.widths.push(width);
      if (!entry.schemes.includes(scheme)) entry.schemes.push(scheme);
    }
  }
  const order = results.map(({ page }) => page);
  return [...merged.values()].sort(
    (a, b) => order.indexOf(a.page) - order.indexOf(b.page) || a.level.localeCompare(b.level) || a.rule.localeCompare(b.rule),
  );
}

export function print(findings: MergedFinding[]) {
  const hasPages = new Set(findings.map(({ page }) => page)).size > 1;
  let current = "";
  for (const { page, level, rule, where, message, widths, schemes } of findings) {
    if (hasPages && page !== current) console.log(`\n${page}`);
    current = page;
    const mode = schemes.length === 1 && rule !== "A27" ? `, ${schemes[0]} mode only` : "";
    console.log(`${level.padEnd(7)} ${rule.padEnd(4)} ${message}\n             at ${where} [${widths.join(", ")}${mode}]`);
  }
}
