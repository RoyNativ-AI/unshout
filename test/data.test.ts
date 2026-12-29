import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { type Browser, type BrowserContextOptions, chromium, type Page } from "playwright-core";
import { boxOf } from "./helpers.ts";

describe("chart and table", { concurrency: 3 }, () => {
  let browser: Browser;
  before(async () => (browser = await chromium.launch({ channel: "chrome" })));
  after(() => browser.close());

  const open = async (name: string, options: BrowserContextOptions = {}) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, reducedMotion: "reduce", ...options });
    await page.clock.setFixedTime(new Date(2026, 11, 28, 15, 30));
    await page.goto(new URL(`../examples/${name}.html`, import.meta.url).href);
    return page;
  };
  const phone = { viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true };
  const names = (page: Page) => page.locator("tbody [data-key=customer]").allTextContents();
  const cell = (page: Page, row: number, key: string) => page.locator(`tbody tr:not(.group-row) [data-key=${key}]`).nth(row);

  test("the chart is read with the mouse and the keyboard, then returns to the total", async () => {
    const page = await open("dashboard");
    const value = page.locator(".summary strong").first();
    const total = await value.textContent();
    await page.locator(".chart-plot").hover();
    assert.notEqual(await value.textContent(), total);
    assert.match(await page.locator(".chart-note").innerText(), /^Dec 25, \$[\d,]+ before$/);
    await page.mouse.move(5, 5);
    assert.equal(await value.textContent(), total);
    await page.locator(".chart-plot").focus();
    await page.keyboard.press("Home");
    assert.match((await page.locator(".chart-plot").getAttribute("aria-valuetext")) ?? "", /^Dec 22: /);
    await page.keyboard.press("Escape");
    assert.equal(await value.textContent(), total);
    await page.close();
  });

  test("the parts and the points add up to the large number", async () => {
    const page = await open("dashboard");
    const numbers = (texts: string[]) => texts.reduce((sum, text) => sum + Number(text.replace(/[^\d]/g, "")), 0);
    for (const period of ["7d", "today", "month"]) {
      await page.locator("[data-range] .range-trigger").click();
      await page.locator(`[data-range-value="${period}"]`).click();
      const total = numbers([await page.locator(".summary strong").first().innerText()]);
      const parts = numbers(await page.locator("#places .numbers").allTextContents());
      const points = numbers(await page.locator(".for-readers td:nth-child(2)").allTextContents());
      assert.ok(Math.abs(total - parts) <= 3, `${period}: ${parts} is not ${total}`);
      assert.ok(Math.abs(total - points) <= 20, `${period}: ${points} is not ${total}`);
    }
    await page.close();
  });

  test("a cell is edited, and Escape brings the old value back", async () => {
    const page = await open("table");
    await cell(page, 0, "customer").click();
    await page.keyboard.press("Enter");
    await page.keyboard.type("Maya Cole");
    await page.keyboard.press("Enter");
    assert.equal(await cell(page, 0, "customer").textContent(), "Maya Cole");
    assert.ok(await cell(page, 1, "customer").evaluate((element) => element === document.activeElement), "Enter did not move down");
    await page.keyboard.type("Nobody");
    await page.keyboard.press("Escape");
    assert.equal(await cell(page, 1, "customer").textContent(), "Tom Baker");
    await cell(page, 0, "amount").click();
    await page.keyboard.type("50");
    await page.keyboard.press("Tab");
    assert.equal(await cell(page, 0, "amount").textContent(), "$50.00");
    assert.equal(await page.locator("tfoot [data-type=money]").textContent(), "$1,259.00");
    await page.close();
  });

  test("a status is chosen from the list with the keyboard", async () => {
    const page = await open("table");
    await cell(page, 0, "status").focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    assert.equal(await cell(page, 0, "status").textContent(), "Packing");
    assert.equal(await page.locator(".choice-panel:popover-open").count(), 0);
    await page.close();
  });

  test("pressing a summary card shows it over time", async () => {
    const page = await open("dashboard");
    await page.locator(".summary button", { hasText: "Orders" }).click();
    assert.match(await page.locator(".chart-note").innerText(), /^Orders, /);
    const orders = Number(await page.locator(".summary strong").nth(1).textContent());
    const points = (await page.locator(".for-readers td:nth-child(2)").allTextContents()).reduce((sum, text) => sum + Number(text), 0);
    assert.ok(Math.abs(orders - points) <= 7, `${points} is not ${orders}`);
    await page.close();
  });

  const column = (page: Page, key: string) => page.locator(`thead [data-sort=${key}] button`).click();
  const press = (page: Page, name: string) => page.locator(".filter-panel").getByRole("button", { name, exact: true }).click();

  test("a column sorts both ways and back", async () => {
    const page = await open("table");
    const first = await names(page);
    await column(page, "customer");
    await press(page, "A to Z");
    assert.deepEqual(await names(page), [...first].sort());
    await press(page, "Z to A");
    assert.deepEqual(await names(page), [...first].sort().reverse());
    await press(page, "Z to A");
    assert.deepEqual(await names(page), first);
    await page.close();
  });

  test("every column can be filtered, together and with a way back", async () => {
    const page = await open("table");
    const count = () => page.locator("tfoot .main-cell").textContent();
    await column(page, "status");
    await press(page, "New");
    await press(page, "Packing");
    assert.equal(await count(), "6 of 14 orders");
    await page.keyboard.press("Escape");
    await column(page, "amount");
    await page.locator(".filter-panel").getByLabel("From").fill("100");
    assert.deepEqual(await names(page), ["Tom Baker", "Max Weber"]);
    await press(page, "Clear filter");
    assert.equal(await count(), "6 of 14 orders");
    await column(page, "customer");
    await page.locator(".filter-panel").getByLabel("Contains").fill("maya");
    assert.deepEqual(await names(page), ["Maya Cohen"]);
    await page.locator(".filter-panel").getByLabel("Contains").fill("");
    await column(page, "date");
    await press(page, "Last 7 days");
    assert.deepEqual(await names(page), ["Maya Cohen", "Tom Baker"]);
    assert.equal(await page.locator("thead [data-filtered]").count(), 2);
    await page.close();
  });

  test("a second press on the column closes its panel", async () => {
    const page = await open("table");
    await column(page, "status");
    assert.ok(await page.locator(".filter-panel").isVisible());
    await column(page, "status");
    assert.ok(await page.locator(".filter-panel").isHidden());
    await page.close();
  });

  test("on a phone one button filters every column", async () => {
    const page = await open("table", phone);
    await page.locator("[data-filter]").tap();
    await page.locator(".filter-panel .option", { hasText: "Status" }).tap();
    await press(page, "Returned");
    assert.equal(await page.locator("tbody tr").count(), 1);
    await page.getByLabel("Back to the columns").tap();
    assert.match(await page.locator(".filter-panel .option", { hasText: "Status" }).innerText(), /Returned/);
    await page.close();
  });

  test("on a phone the search has the whole row and grouping still works", async () => {
    const page = await open("table", phone);
    const box = await boxOf(page.locator(".search"));
    assert.equal(box.width, 335);
    await page.getByLabel("Group by status").tap();
    assert.equal(await page.locator(".group-name").first().textContent(), "New3 orders, $140.00");
    await page.close();
  });

  test("search, group, and one change for several rows", async () => {
    const page = await open("table");
    await page.locator("[data-search]").fill("market");
    assert.equal(await page.locator("tfoot .main-cell").textContent(), "3 of 14 orders");
    await page.locator("[data-search]").fill("");
    await page.locator("[data-group]").click();
    assert.match(await page.locator(".group-row").first().innerText(), /^New3 orders, \$140\.00$/);
    await page.locator("[data-group]").click();
    for (const row of [0, 3]) await page.locator("tbody .pick label").nth(row).click();
    assert.equal(await page.locator("[data-count]").textContent(), "2 selected");
    await page.locator("[data-set]").click();
    await page.locator(".choice-panel .option", { hasText: "Sent" }).click();
    assert.equal(await cell(page, 0, "status").textContent(), "Sent");
    assert.equal(await cell(page, 3, "status").textContent(), "Sent");
    assert.ok(await page.locator(".table-bar").isHidden());
    await page.close();
  });

  test("a new row is named right away", async () => {
    const page = await open("table");
    await page.locator("[data-add-row]").click();
    await page.keyboard.type("Rita Moss");
    await page.keyboard.press("Enter");
    assert.equal((await names(page)).at(-1), "Rita Moss");
    await page.close();
  });

  test("on a phone the table scrolls inside itself and the names stay", async () => {
    const page = await open("table", phone);
    const place = () =>
      page.evaluate(() => {
        const boxAt = (selector: string) => document.querySelector(selector)?.getBoundingClientRect() ?? new DOMRect();
        const left = (selector: string) => Math.round(boxAt(selector).left);
        const { top } = boxAt("thead th.main-cell");
        return { name: left("tbody .main-cell"), amount: left("tbody [data-key=amount]"), top: Math.round(top), page: [scrollX, scrollY] };
      });
    const first = await place();
    assert.ok(first.name >= 16, "the table touches the edge of the screen");
    assert.ok(first.amount > 375, "the amount should start outside the screen");
    await page.locator(".table-frame").evaluate((frame) => frame.scrollTo(400, 200));
    const then = await place();
    assert.deepEqual([then.name, then.top, then.page], [first.name, first.top, [0, 0]]);
    assert.ok(then.amount < 375, "the amount was not reached");
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollHeight - innerHeight),
      0,
      "the page scrolls together with the table",
    );
    await page.close();
  });

  test("on a phone a name opens the whole record", async () => {
    const page = await open("table", phone);
    await cell(page, 1, "customer").tap();
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), "DIALOG", "a field was chosen, which opens the keyboard");
    await page.locator("[data-choices] label", { hasText: "Sent" }).tap();
    await page.locator("[data-record] [data-close]").tap();
    assert.equal(await cell(page, 1, "status").textContent(), "Sent");
    await page.close();
  });
});
