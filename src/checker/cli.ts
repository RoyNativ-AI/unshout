import { fail, messageOf } from "../shared/errors.ts";
import { STILL_LOADING } from "./arrive.ts";
import { compareScreens } from "./before.ts";
import { launch, loadChromium } from "./browser.ts";
import { checkWidth, readOld } from "./check-page.ts";
import { comparePages } from "./compare.ts";
import { compareJobs } from "./jobs.ts";
import { readOptions, type Target } from "./options.ts";
import { inTurn } from "./pool.ts";
import { checkRefresh } from "./refresh.ts";
import { type MergedFinding, merge, type PageFindings, print } from "./report.ts";
import { checkAnswer } from "./response.ts";
import { printChoices, splitTaste } from "./taste.ts";

const OLD_LOADING = "The old screen was still loading, so the comparison is not complete";

const options = readOptions();
const browser = await launch(await loadChromium(options.folders)).catch((error) =>
  fail(`Could not start the browser: ${messageOf(error)}`),
);
let findings: MergedFinding[];
try {
  const pages: PageFindings[] = [];
  const [first, ...others] = options.targets;
  const check = (target: Target) =>
    Promise.all(options.widths.map((width) => inTurn(() => checkWidth(browser, options, target, width)))).then((all) => all.flat());
  const refresh = async (target: Target) =>
    options.steps.length || options.filter.length ? [] : inTurn(() => checkRefresh(browser, options, target));
  const { old } = options;
  const [firstResults, otherResults, refreshed, before] = await Promise.all([
    check(first),
    Promise.all(others.map(check)),
    Promise.all(options.targets.map(refresh)),
    Promise.all(old ? options.widths.map((width) => inTurn(() => readOld(browser, options, old, width))) : []),
  ]);
  // The results have both modes of every width, in order
  for (const [index, { screens, hasArrived }] of before.entries())
    screens.forEach((screen, mode) => {
      const result = firstResults[index * screens.length + mode];
      result.findings.push(...compareScreens(screen, result.screen));
      if (!hasArrived) result.findings.push({ ...STILL_LOADING, where: "old screen", message: OLD_LOADING });
    });
  const slow = checkAnswer(firstResults); // presses work with one page, see options
  pages.push(...firstResults.map((result) => ({ ...result, page: first.name, findings: [...result.findings, ...slow] })));
  for (const [index, target] of others.entries()) {
    otherResults[index].forEach((result, i) => {
      // The part may be missing on the first page, so every page before this one is asked
      const earlier = [
        { name: first.name, results: firstResults },
        ...others.slice(0, index).map(({ name }, at) => ({ name, results: otherResults[at] })),
      ];
      const rebuilt = earlier
        .flatMap(({ name, results }) => compareJobs(results[i], result, name))
        .filter(({ where }, at, all) => all.findIndex((finding) => finding.where === where) === at);
      const isNamed = (where: string) => rebuilt.some((finding) => finding.where === where);
      const different = [...rebuilt, ...comparePages(firstResults[i], result, first.name).filter(({ where }) => !isNamed(where))];
      pages.push({ ...result, page: target.name, findings: [...result.findings, ...different] });
    });
  }
  // It was looked at once, so it is written with the widest screen
  const widest = Math.max(...options.widths);
  for (const [index, { name }] of options.targets.entries())
    pages.push({ width: widest, scheme: "light", page: name, findings: refreshed[index] });
  findings = merge(pages);
} catch (error) {
  await browser.close();
  fail(`Could not check the page: ${messageOf(error)}`);
}
await browser.close();

const { problems, choices } = options.fix ? splitTaste(findings) : { problems: findings, choices: [] };
findings = problems;
const errors = findings.filter((finding) => finding.level === "error").length;
if (options.json) {
  console.log(JSON.stringify({ targets: options.targets.map(({ url }) => url), widths: options.widths, findings, choices }, null, 2));
} else {
  print(findings);
  printChoices(choices);
  if (!options.steps.length) console.log("Menus, panels and popups were closed. Check each one with --click.");
  if (options.targets.length === 1 && !options.steps.length)
    console.log("One page was checked. Give all pages in one command, to find parts that were built twice.");
  console.log(`${errors} errors, ${findings.length - errors} warnings`);
}
process.exitCode = errors > 0 ? 1 : 0;
