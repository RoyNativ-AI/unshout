import type { DataSnapshot } from "./page/data.ts";
import type { Finding } from "./types.ts";

// What stayed the same after a filter was changed
export function compareData(before: DataSnapshot, after: DataSnapshot): Finding[] {
  const places = Object.keys(before).filter((place) => place in after);
  const same = places.filter((place) => before[place].value === after[place].value);
  if (Object.keys(before).length && same.length === places.length && places.length === Object.keys(after).length) {
    return [{ level: "error", rule: "A46", where: "body", message: "The filter changed nothing on the page" }];
  }
  return same.map((place) => {
    const { where, value, isChart } = before[place];
    const name = isChart ? "The chart" : `"${value.slice(0, 40)}"`;
    return {
      level: "warning",
      rule: "A46",
      where,
      message: `${name} did not change with the filter. Connect it, or say on the screen that it is not filtered`,
    };
  });
}
