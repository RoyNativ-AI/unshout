import type { Page } from "playwright-core";
import type { Result } from "./check-page.ts";
import { settle } from "./settle.ts";
import type { Finding, Job } from "./types.ts";

const MOST = 6; // lists opened on one page
const LONG = 8;
type OpenList = { look: string; options: string[]; count: number; hasSearch: boolean } | null;

// Opens the lists of the page one by one, so that what is hidden is seen too. Returns the long ones without a search.
export async function openLists(page: Page, jobs: Job[], readOpenList: (index: number) => string): Promise<Finding[]> {
  const long: Finding[] = [];
  const start = page.url();
  for (const [index, job] of [...jobs.entries()].filter(([, { canOpen }]) => canOpen).slice(0, MOST)) {
    const button = page.locator(`[data-unshout-job="${index}"]`);
    if (
      !(await button.click({ timeout: 1_000 }).then(
        () => true,
        () => false,
      ))
    )
      return long;
    await settle(page);
    if (page.url() !== start) return long;
    const list = await page.evaluate<OpenList>(readOpenList(index));
    if (list) Object.assign(job, { options: list.options, open: list.look });
    if (list && list.count > LONG && !list.hasSearch) {
      const message = `"${job.name}" opens ${list.count} choices without a search, put one at the top of the list`;
      long.push({ level: "error", rule: "A69", where: job.where, message });
    }
    await page.keyboard.press("Escape");
    await settle(page);
    // It does not close with Escape, and an open list would cover the next one
    if (await page.evaluate<OpenList>(readOpenList(index))) return long;
  }
  return long;
}

const isSame = (one: Job, other: Job) => {
  if (one.type !== other.type) return false;
  if (one.subjects.some((subject) => other.subjects.includes(subject))) return true;
  // Other names, and the same things to choose from
  const shared = one.options.filter((option) => other.options.includes(option)).length;
  return shared >= 3 && shared >= 0.8 * Math.max(one.options.length, other.options.length);
};

// One subject, such as the repos, is chosen with one part on every page
export function compareJobs(first: Result, other: Result, firstName: string): Finding[] {
  return other.jobs.flatMap((job): Finding[] => {
    const twins = first.jobs.filter((known) => isSame(known, job));
    if (!twins.length) return [];
    const report = (here: string, there: string): Finding[] => [
      {
        level: job.type === "choice" ? "error" : "warning",
        rule: "A45",
        where: job.where,
        message: `"${job.name}" is built again here: ${here}. On ${firstName}: ${there}. Use one part`,
      },
    ];
    const alike = twins.filter(({ look }) => look === job.look);
    if (!alike.length) return report(job.look, twins[0].look);
    const { open } = job;
    if (!open || alike.some((twin) => !twin.open || twin.open === open)) return [];
    return report(`an open list with ${open}`, alike[0].open ?? "");
  });
}
