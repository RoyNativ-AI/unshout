import type { Result } from "./check-page.ts";
import type { Finding, Part } from "./types.ts";

const byKind = (parts: Part[]) => Map.groupBy(parts, ({ kind }) => kind);

// A page may have a small and a large button. It is a second version only when it shares no look with the other page.
export function comparePages(first: Result, other: Result, firstName: string): Finding[] {
  const known = byKind(first.parts);
  return [...byKind(other.parts)].flatMap(([kind, parts]): Finding[] => {
    const looks = known.get(kind)?.map(({ look }) => look);
    if (!looks || parts.some(({ look }) => looks.includes(look))) return [];
    const [{ where, look }] = parts;
    return [{ level: "warning", rule: "A45", where, message: `${kind} looks different here: ${look}. On ${firstName}: ${looks[0]}` }];
  });
}
