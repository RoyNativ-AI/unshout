import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, "../skills/unshout/scripts/check.mjs");
type Finding = { level: "error" | "warning"; rule: string; where: string; message: string; widths: number[] };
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

  test("a black logo that disappears in dark mode is reported, one on a white tile is not", async () => {
    const { findings } = await check("lost-logo.html", "--widths", "375");
    const lost = findings.filter(({ message }) => message.includes("disappears")).map(({ where }) => where);
    assert.deepEqual(lost, ['img "Black"']);
  });

  test("a menu that is glued to the edge is reported, floating glass is not", async () => {
    const [flat, glass] = await Promise.all(["side-menu-flat.html", "side-menu-glass.html"].map((name) => check(name, "--widths", "1440")));
    const count = ({ findings }: typeof flat) => findings.filter(({ rule }) => rule === "A75").length;
    assert.deepEqual([count(flat), count(glass)], [1, 0]);
  });

  test("a closed list that is still seen is reported", async () => {
    const { findings } = await check("closed-menu.html", "--widths", "375");
    assert.ok(findings.some(({ message }) => message.includes("closed and still seen")));
  });

  test("question marks on every row and the hint of the browser are reported", async () => {
    const { findings } = await check("hints.html", "--widths", "1440");
    const places = findings.filter(({ rule }) => rule === "A48").map(({ where }) => where);
    assert.ok(places.some((where) => where.includes("places")) && places.some((where) => where.includes("native")), places.join(", "));
    assert.ok(
      findings.some(({ rule, message }) => rule === "A38" && message.includes("The arrow is")),
      "an arrow out of its line was not reported",
    );
    const long = findings.filter(({ message }) => message.includes("A feature takes"));
    assert.equal(long.length, 1, "only the feature with two lines is reported");
  });

  test("a landing page is larger than an app, and its real logos, numbers and rows are not mistakes", async () => {
    const { findings } = await check("landing.html", "--widths", "375,1440");
    const places = (rule: string) => findings.filter((finding) => finding.rule === rule).map(({ where }) => where);
    assert.equal(places("A76").length, 3, "the headline, the section titles and the header without a button");
    assert.deepEqual(places("A11"), ["div#melt"], "two colors with a clean edge are not a gradient");
    assert.equal(places("A21").length, 1, "one color is one finding, and the tile of a company is none");
    assert.match(findings.find(({ rule }) => rule === "A21")?.message ?? "", /1 more places/);
    assert.deepEqual(places("A24"), [], "the logo stands beside the name");
    assert.deepEqual(places("A38"), [], "the text of a numbered list follows its number");
    assert.ok(!places("A32").includes("button#faq"), "a question may take two lines");
    assert.ok(!places("A5").some((where) => where.includes("row")), "a row is not compared with its X");
  });

  test("a site that is only in Hebrew starts on the right, and a button that is cut is reported", async () => {
    const [right, left] = await Promise.all(
      ["hebrew-site.html", "hebrew-site-left.html"].map((name) => check(name, "--widths", "320,1440")),
    );
    const logo = ({ findings }: typeof right) => findings.filter(({ rule }) => rule === "A10").length;
    assert.deepEqual([logo(right), logo(left)], [0, 1]);
    assert.ok(right.findings.some(({ rule, where }) => rule === "A2" && where.includes("cut")));
  });

  test("a menu under its dark layer is reported", async () => {
    const { findings } = await check("covered.html", "--widths", "375", "--click", "#open");
    assert.ok(findings.some(({ rule, message }) => rule === "A67" && message.includes("div#shade")));
  });

  test("in fix mode the taste of the owner is a choice and not a mistake", async () => {
    const { stdout } = await run(fixture("landing.html"), "--fix", "--json", "--widths", "1440");
    const { findings, choices } = JSON.parse(stdout) as { findings: Finding[]; choices: Finding[] };
    const rules = (list: Finding[]) => new Set(list.map(({ rule }) => rule));
    assert.ok(["A11", "A21", "A76"].every((rule) => rules(choices).has(rule) && !rules(findings).has(rule)));
  });

  test("a typed table name, a tower of boxes and a repeated title are reported", async () => {
    const { findings } = await check("form.html", "--widths", "1440");
    const places = (rule: string) => [...new Set(findings.filter((finding) => finding.rule === rule).map(({ where }) => where))];
    assert.equal(places("A55").length, 1, "a name for something new may be typed");
    assert.match(places("A55")[0], /table/);
    assert.equal(places("A56").length, 1);
    assert.equal(places("A57").length, 1);
    assert.equal(places("A1").filter((where) => where.includes("list")).length, 1, "a list narrower than its field");
  });

  test("a chat with empty sides is reported, on a phone and on a computer", async () => {
    const { findings } = await check("chat.html", "--widths", "375,1440");
    const narrow = findings.filter(({ rule }) => rule === "A58");
    assert.equal(narrow.length, 1, "the wide one uses its area");
    assert.match(narrow[0].where, /narrow/);
    assert.deepEqual(narrow[0].widths, [375, 1440]);
  });

  test("a button and a talk off the lines of the message box are reported, and a button that is pushed out of it", async () => {
    const { findings } = await check("chat-line.html", "--widths", "375");
    const off = findings.filter(({ rule }) => rule === "A58").map(({ where }) => where);
    assert.equal(off.length, 2, "the button on the edge is fine");
    assert.ok(off.some((where) => where.includes("off")) && off.some((where) => where.includes("wide")), off.join());
    assert.equal(findings.filter(({ rule }) => rule === "A62").length, 1);
  });

  test("cards of different heights and controls without a design are reported", async () => {
    const { findings } = await check("automation.html", "--widths", "1200");
    const found = findings.filter(({ rule }) => rule === "A67" || rule === "A5").map(({ rule, where }) => `${rule} ${where}`);
    const expected = ["A5 section#credit", "A67 input#at-once", "A67 button#starts", "A67 input#daily", "A67 h2#credit-title"];
    assert.deepEqual(found.sort(), expected.sort(), "the finished dropdown is fine");
  });

  test("a refresh that leaves the screen is reported", async () => {
    const page = await readFile(fixture("refresh.html"));
    const server = createServer((_, answer) => answer.setHeader("Content-Type", "text/html").end(page)).listen(0, "127.0.0.1");
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    const isLost = async (query: string) => {
      const { stdout } = await run(`http://127.0.0.1:${port}/${query}`, "--json", "--widths", "1440");
      return (JSON.parse(stdout).findings as Finding[]).some(({ rule }) => rule === "A68");
    };
    const lost = await Promise.all([isLost(""), isLost("?keep=yes")]);
    server.close();
    assert.deepEqual(lost, [true, false]);
  });

  describe("a page that loads its content", () => {
    let address = "";
    const server = createServer(async ({ url = "" }, answer) => {
      if (url === "/late") {
        await new Promise((done) => setTimeout(done, 2_000));
        answer.end("Four orders came in");
      } else if (url === "/events") {
        answer.writeHead(200, { "Content-Type": "text/event-stream" }).write("data: hello\n\n");
      } else if (url !== "/never") {
        answer.setHeader("Content-Type", "text/html").end(await readFile(fixture("late.html")));
      }
    });
    before(async () => {
      server.listen(0, "127.0.0.1");
      await once(server, "listening");
      address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });
    after(() => {
      server.closeAllConnections();
      server.close();
    });
    const load = async (what: string) => {
      const { stdout, status } = await run(`${address}/?load=${what}`, "--json", "--widths", "1440");
      return { status, rules: (JSON.parse(stdout).findings as Finding[]).map(({ rule }) => rule) };
    };

    test("late content is waited for and checked", async () => {
      const { rules } = await load("late");
      assert.deepEqual(rules, ["A43"], "only the small words that came late are wrong");
    });

    test("a request that never ends is not a clean run", async () => {
      const { rules, status } = await load("never");
      assert.ok(rules.includes("LOAD"));
      assert.equal(status, 1);
    });

    test("event streams do not hold the check", async () => {
      const [stream, source] = await Promise.all([load("events"), load("events&source=yes")]);
      assert.deepEqual(
        [stream, source],
        [
          { status: 0, rules: [] },
          { status: 0, rules: [] },
        ],
      );
    });
  });

  test("a redesign that lost what helped people is reported", async () => {
    const lost = async (now: string, old: string) => {
      const { status, findings } = await check(now, "--before", old, "--widths", "1440");
      return { status, places: findings.filter(({ rule }) => rule === "A70").map(({ level, where }) => `${level} ${where}`) };
    };
    const rich = fixture("reports-rich.html");
    const [bare, same, orders] = await Promise.all([
      lost("reports-bare.html", rich),
      lost("reports-rich.html", rich),
      lost("orders-grey.html", join(here, "../examples/orders-before.html")),
    ]);
    assert.deepEqual(bare.places.sort(), [
      "error colors",
      "error logos",
      "error photos",
      'warning "Export"',
      "warning groups",
      "warning rows",
    ]);
    assert.deepEqual(same.places, [], "the same page twice lost nothing");
    assert.equal(orders.status, 1, `plain grey orders passed: ${orders.places}`);
    assert.ok(
      orders.places.some((place) => place.startsWith("error")),
      orders.places.join(),
    );
  });

  test("two places after # keep their own names and screenshots", async () => {
    const folder = await mkdtemp(join(tmpdir(), "unshout-shots-"));
    try {
      const page = fixture("bad.html");
      const { stdout } = await run(`${page}#one`, `${page}#two`, "--json", "--widths", "1440", "--shots", folder);
      const pages = new Set((JSON.parse(stdout).findings as { page: string }[]).map((finding) => finding.page));
      assert.deepEqual([...pages], ["bad.html#one", "bad.html#two"]);
      assert.equal((await readdir(folder)).length, 4);
    } finally {
      await rm(folder, { recursive: true });
    }
  });

  test("a part and a round button a little off the line of the page are reported", async () => {
    const { findings } = await check("lines.html", "--widths", "375");
    const off = findings.filter(({ rule }) => rule === "A66").map(({ where }) => where);
    assert.equal(off.length, 2, "the parts on the line, and the one far from it, are fine");
    assert.ok(off.some((where) => where.includes("menu")) && off.some((where) => where.includes("second")), off.join());
  });

  test("sizes, heading ranks, lines and heading space are measured", async () => {
    const { findings } = await check("type.html", "--widths", "1440");
    const expected: [rule: string, where: string, message: string][] = [
      ["A9", "body", "3 font families"],
      ["A43", "tiny", "10px is too small"],
      ["A43", "body", "text sizes on one page"],
      ["A43", "h2", "larger than the one above it in rank"],
      ["A43", "h4", "jumps from h2 to h4"],
      ["A43", "tight", "too tight"],
      ["A43", "loose", "too loose"],
      ["A44", "h2", "8px above and 32px below"],
      ["D15", "long", "characters in a line"],
    ];
    for (const [rule, where, message] of expected) {
      const isFound = findings.some(
        (finding) => finding.rule === rule && finding.where.includes(where) && finding.message.includes(message),
      );
      assert.ok(isFound, `${rule} ${message} was not reported`);
    }
  });

  test("a part that looks different on another page is reported", async () => {
    const { findings } = await check("product-dashboard.html", fixture("product-reports.html"), "--widths", "375,1440");
    const different = findings.filter(({ rule }) => rule === "A45");
    assert.equal(different.length, 1, "the button and the field are the same on both pages");
    assert.match(different[0].message, /^Date control looks different here: 36px high, 6px corners.+On product-dashboard\.html: 44px high/);
    assert.deepEqual(different[0].widths, [375, 1440]);
  });

  test("the same control that was built again on another page is reported, also when only its open list is different", async () => {
    // The page between them has none of these parts
    const { findings } = await check("repos-dashboard.html", fixture("good.html"), fixture("repos-access.html"), "--widths", "1440");
    const again = findings.filter(({ rule, message }) => rule === "A45" && message.includes("is built again"));
    assert.deepEqual(again.map(({ level, where }) => `${level} ${where}`).sort(), [
      "error button#people",
      "error select#repos",
      "warning body > section > h2",
    ]);
    const missing = await check("good.html", fixture("repos-dashboard.html"), fixture("repos-access.html"), "--widths", "1440");
    assert.equal(missing.findings.filter(({ message }) => message.includes("is built again")).length, 3, "it is not on the first page");
    const same = await check("repos-dashboard.html", fixture("repos-dashboard.html"), "--widths", "1440");
    assert.equal(same.findings.filter(({ rule }) => rule === "A45").length, 0);
  });

  test("a long list without a search is reported, also when it is closed", async () => {
    const { findings } = await check("long-list.html", "--widths", "1440");
    const long = findings.filter(({ rule }) => rule === "A69").map(({ where }) => where);
    assert.deepEqual(long.sort(), ["button#plain", "select#native"], "a short list, and a list with a search, are fine");
  });

  test("numbers and charts that ignore the filter are reported", async () => {
    const { findings } = await check("filter.html", "--widths", "1440", "--filter", "#month");
    const ignored = findings.filter(({ rule }) => rule === "A46").map(({ where }) => where);
    assert.deepEqual(ignored.sort(), ["strong#refunds", "svg#chart"]);
    const broken = await check("filter.html", "--widths", "1440", "--filter", "#nothing");
    assert.ok(
      broken.findings.some(({ rule, level, message }) => rule === "A46" && level === "error" && message.includes("changed nothing")),
    );
  });

  test("the dashboard follows its period", async () => {
    const period = ["--filter", ".range-trigger", "--filter", "[data-range-value='today']"];
    const { findings } = await check("../../examples/dashboard.html", "--widths", "375", ...period);
    // An average or a percentage can be equal by chance. Totals of one day and of seven cannot.
    const ignored = findings.filter(
      ({ rule, where }) => rule === "A46" && /svg|chart|numbers|button:nth-of-type\(2\) > strong/.test(where),
    );
    assert.deepEqual(ignored, []);
  });

  test("slow motion, too much glass and a late answer are reported", async () => {
    const { findings } = await check("slow.html", "--widths", "375,1440", "--click", "#open");
    const speed = findings.filter(({ rule }) => rule === "A47").map(({ where, message }) => `${where} ${message}`);
    assert.ok(speed.some((text) => text.includes("#grows") && text.includes("height")));
    assert.ok(speed.some((text) => text.includes("#all")));
    assert.ok(!speed.some((text) => text.includes("#fine")));
    assert.ok(speed.some((text) => text.includes("7 glass surfaces")));
    assert.ok(speed.some((text) => /answered after [3-9]\d\dms/.test(text)));
  });

  test("clicks need one page", async () => {
    const { status, stderr } = await run(fixture("good.html"), fixture("bad.html"), "--click", "#open");
    assert.equal(status, 2);
    assert.match(stderr, /one page at a time/);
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
    assert.ok(reported("A19", "short-end"), "a last line of two short words was not reported");
    assert.ok(reported("A29", "bare"), "a list without icons was not reported");
    assert.ok(reported("A29", "bare-buttons"), "a list of plain buttons without icons was not reported");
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
    assert.ok(reported("A36", "period-field"), "a period that looks like a form field was not reported");
    assert.ok(reported("A15", "narrow"), "a button that does not fill the width of a phone was not reported");
    const aboutDelete = findings.filter(({ rule, where }) => rule === "A15" && where.includes("delete")).map(({ message }) => message);
    assert.ok(
      aboutDelete.some((message) => message.includes("make it red")),
      "a delete button in a regular color was not reported",
    );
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

  test("words that touch the ends of a button are reported", async () => {
    const { findings } = await check("tight.html", "--widths", "1440");
    const tight = findings.filter(({ message }) => message.includes("from the end of the button")).map(({ where }) => where);
    assert.deepEqual(tight, ["button#tight"]);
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
