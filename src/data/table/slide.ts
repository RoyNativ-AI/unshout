import { STILL } from "../motion.ts";
import type { RecordLine } from "./state.ts";

const LENGTH = 450;

const topOf = (line: Element) => line.getBoundingClientRect().top;

// Rows slide to their new place instead of jumping
export function slideRows(body: HTMLTableSectionElement, update: () => void) {
  const before = new Map([...body.rows].map((line: RecordLine) => [line.record, topOf(line)]));
  update();
  if (STILL.matches || !body.offsetParent) return;
  const easing = getComputedStyle(body).getPropertyValue("--spring");
  for (const line of body.rows as HTMLCollectionOf<RecordLine>) {
    const from = line.record && before.get(line.record);
    const distance = from === undefined ? 0 : from - topOf(line);
    if (Math.abs(distance) > 1)
      line.animate([{ transform: `translateY(${distance}px)` }, { transform: "none" }], { duration: LENGTH, easing });
  }
}
