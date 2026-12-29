import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, "../skills/unshout/scripts/check.mjs");
type Finding = { rule: string; where: string; message: string; widths: number[] };
type Output = { status: number; stdout: string; stderr: string };

const run = (...args: string[]) =>
  new Promise<Output>((done) => {
    execFile(process.execPath, [script, ...args], { cwd: join(here, "..") }, (error, stdout, stderr) =>
      done({ status: Number(error?.code ?? 0), stdout, stderr }),
    );
  });
const fixture = (name: string) => join(here, "fixtures", name);
const check = async (name: string, ...args: string[]) => {
  const result = await run(fixture(name), "--json", ...args);
  assert.ok(result.stdout, `nothing was printed, exit ${result.status}: ${result.stderr}`);
  assert.notEqual(result.status, 2, result.stderr);
  return { status: result.status, findings: JSON.parse(result.stdout).findings as Finding[] };
};

describe("check.mjs", { concurrency: 3 }, () => {
  test("a large title on an app screen is reported", async () => {
    const { findings } = await check("large-title.html", "--widths", "375");
    assert.ok(findings.some(({ rule, where }) => rule === "A37" && where.includes("h1")));
  });

  test("a clean page passes with no findings", async () => {
    const { status, findings } = await check("good.html");
    assert.deepEqual(findings, []);
    assert.equal(status, 0);
  });

  test("a bottom sheet passes on a phone", async () => {
    const { findings } = await check("good.html", "--click", "#open", "--widths", "375");
    assert.deepEqual(findings, []);
  });

  test("every planted problem is reported", async () => {
    const { status, findings } = await check("bad.html");
    const rules = new Set(findings.map(({ rule }) => rule));
    for (const rule of ["A1", "A2", "A5", "A6", "A10", "A11", "C3", "C15", "C17", "C21", "C33", "A25", "A26", "A27"]) {
      assert.ok(rules.has(rule), `${rule} was not reported`);
    }
    assert.ok(
      findings.some(({ message }) => message.includes("scrolls sideways")),
      "overflow was not reported",
    );
    assert.ok(
      findings.some(({ message }) => message.includes("logo sits on the right")),
      "logo was not reported",
    );
    const reported = (rule: string, place: string) => findings.some((finding) => finding.rule === rule && finding.where.includes(place));
    assert.ok(reported("A5", "chips"), "uneven buttons were not reported");
    assert.ok(reported("C3", "typed"), "typed capitals were not reported");
    assert.ok(reported("A19", "lonely"), "a lonely last word was not reported");
    assert.ok(reported("A20", "dash"), "a long dash was not reported");
    assert.ok(reported("A21", "neon"), "a neon color was not reported");
    assert.ok(reported("A22", "auth"), "twin sign in buttons were not reported");
    assert.ok(reported("A24", "provider"), "a service without its logo was not reported");
    assert.ok(reported("D19", "nameless"), "a control without a name was not reported");
    assert.ok(reported("B17", "uneven"), "rows of different heights were not reported");
    const sideways = findings.filter(({ message, widths }) => message.includes("scrolls sideways") && widths.includes(375));
    assert.equal(sideways.length, 1, "one overflow was reported more than once");
    assert.ok(
      findings.some(({ rule }) => rule === "A28"),
      "icons of different weights were not reported",
    );
    assert.ok(reported("A29", "bare"), "a list without icons was not reported");
    assert.ok(reported("A30", "long"), "a wrapping headline was not reported");
    assert.ok(reported("A31", "dropped"), "a lonely button was not reported");
    assert.ok(reported("A32", "wrapped"), "a label on two lines was not reported");
    assert.ok(reported("C41", "stripe"), "a side stripe was not reported");
    assert.ok(reported("A37", "page-title"), "a huge settings title was not reported");
    // One place is one finding: on a phone it is about the width, on a computer about the column names
    const tableWidths = findings.find(({ rule, where }) => rule === "A41" && where.includes("long"))?.widths ?? [];
    assert.ok(tableWidths.includes(375), "a table wider than the phone was not reported");
    assert.ok(tableWidths.includes(1440), "column names that scroll away were not reported");
    assert.ok(reported("A42", "odd"), "a field and a button of different shapes were not reported");
    assert.ok(reported("A36", "periods"), "a long list of periods was not reported");
    assert.ok(reported("A35", "drag-words"), "dragging on a phone was not reported");
    assert.ok(reported("A38", "off-line"), "a text beside the start line was not reported");
    assert.ok(reported("C8", "hype"), "a hype word was not reported");
    assert.ok(reported("C53", "reveal"), "a hidden section was not reported");
    assert.ok(reported("C66", "amount"), "a badly aligned amount was not reported");
    assert.ok(reported("C45", "arrow"), "an arrow on a button was not reported");
    assert.ok(reported("A36", "date"), "a browser date field was not reported");
    assert.ok(reported("A35", "file"), "a plain file button was not reported");
    assert.ok(reported("A32", "cut"), "a cut off button was not reported");
    assert.equal(status, 1);
  });

  test("typing into a field shows what appears after leaving it", async () => {
    const { findings } = await check("bad.html", "--type", ".mail => 🚀", "--widths", "1440");
    assert.ok(findings.some(({ rule, where }) => rule === "C17" && where.includes("late")));
  });

  test("a centered popup fails on a phone and passes on desktop", async () => {
    const rulesAt = async (width: string) => {
      const { findings } = await check("popup.html", "--click", "#open", "--widths", width);
      return findings.map(({ rule }) => rule);
    };
    assert.ok((await rulesAt("375")).includes("A3"));
    assert.ok(!(await rulesAt("1440")).includes("A3"));
  });

  test("a popup on top of a popup fails, a single one does not", async () => {
    const stacked = await check("stacked.html", "--widths", "375");
    assert.ok(stacked.findings.some(({ rule }) => rule === "A33"));
    const single = await check("popup.html", "--click", "#open", "--widths", "375");
    assert.ok(!single.findings.some(({ rule }) => rule === "A33"));
  });

  for (const name of ["account", "orders", "files"]) {
    test(`the ${name} example fails before and is clean after`, async () => {
      const [before, after] = await Promise.all([check(`../../examples/${name}-before.html`), check(`../../examples/${name}-after.html`)]);
      assert.ok(before.findings.length > 20);
      assert.deepEqual(after.findings, []);
    });
  }

  test("a small popup with an X is reported", async () => {
    const { findings } = await check("small.html", "--widths", "375");
    assert.ok(findings.some(({ rule, message }) => rule === "A13" && message.includes("small popup")));
  });

  test("a close button on the right, beside a large title, fails", async () => {
    const { findings } = await check("popup.html", "--click", "#open", "--widths", "1440");
    assert.equal(findings.filter(({ rule }) => rule === "A13").length, 2);
  });

  test("uneven buttons and small field text in a popup are reported", async () => {
    const { findings } = await check("popup.html", "--click", "#open", "--widths", "375");
    const rules = findings.map(({ rule }) => rule);
    assert.ok(rules.includes("A15"));
    assert.ok(rules.includes("A2"));
  });

  test("wrong input gives a clear message and exit code 2", async () => {
    for (const args of [[], ["missing.html"], [fixture("good.html"), "--widths", "abc"], ["--nope"]]) {
      const result = await run(...args);
      assert.equal(result.status, 2);
      assert.doesNotMatch(result.stderr, /\n\s+at /);
    }
  });
});
