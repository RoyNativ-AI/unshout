import { fail, messageOf } from "../shared/errors.ts";
import { launch, loadChromium } from "./browser.ts";
import { checkWidth } from "./check-page.ts";
import { readOptions } from "./options.ts";
import { type MergedFinding, merge, print } from "./report.ts";

const options = readOptions();
const browser = await launch(await loadChromium()).catch((error) => fail(`Could not start the browser: ${messageOf(error)}`));
let findings: MergedFinding[];
try {
  const results = await Promise.all(options.widths.map((width) => checkWidth(browser, options, width)));
  findings = merge(results.flat());
} catch (error) {
  await browser.close();
  fail(`Could not check the page: ${messageOf(error)}`);
}
await browser.close();

const errors = findings.filter((finding) => finding.level === "error").length;
if (options.json) {
  console.log(JSON.stringify({ target: options.target, widths: options.widths, findings }, null, 2));
} else {
  print(findings);
  console.log(`${errors} errors, ${findings.length - errors} warnings`);
}
process.exitCode = errors > 0 ? 1 : 0;
