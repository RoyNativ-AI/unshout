import { fail, messageOf } from "../shared/errors.ts";
import { launch, loadChromium } from "./browser.ts";
import { checkWidth } from "./check-page.ts";
import { comparePages } from "./compare.ts";
import { readOptions, type Target } from "./options.ts";
import { type MergedFinding, merge, type PageFindings, print } from "./report.ts";
import { checkAnswer } from "./response.ts";

const options = readOptions();
const browser = await launch(await loadChromium()).catch((error) => fail(`Could not start the browser: ${messageOf(error)}`));
let findings: MergedFinding[];
try {
  const pages: PageFindings[] = [];
  const [first, ...others] = options.targets;
  const check = (target: Target) =>
    Promise.all(options.widths.map((width) => checkWidth(browser, options, target, width))).then((all) => all.flat());
  const firstResults = await check(first);
  const slow = checkAnswer(firstResults); // presses work with one page, see options
  pages.push(...firstResults.map((result) => ({ ...result, page: first.name, findings: [...result.findings, ...slow] })));
  for (const target of others) {
    const results = await check(target);
    results.forEach((result, i) => {
      const different = comparePages(firstResults[i], result, first.name);
      pages.push({ ...result, page: target.name, findings: [...result.findings, ...different] });
    });
  }
  findings = merge(pages);
} catch (error) {
  await browser.close();
  fail(`Could not check the page: ${messageOf(error)}`);
}
await browser.close();

const errors = findings.filter((finding) => finding.level === "error").length;
if (options.json) {
  console.log(JSON.stringify({ targets: options.targets.map(({ url }) => url), widths: options.widths, findings }, null, 2));
} else {
  print(findings);
  console.log(`${errors} errors, ${findings.length - errors} warnings`);
}
process.exitCode = errors > 0 ? 1 : 0;
