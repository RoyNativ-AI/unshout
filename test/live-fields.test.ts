import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { type Browser, chromium } from "playwright-core";
import { serve } from "../tools/serve.ts";

let browser: Browser;
let site: Awaited<ReturnType<typeof serve>>;
before(async () => {
  [browser, site] = await Promise.all([chromium.launch({ channel: "chrome" }), serve()]);
});
after(async () => {
  await browser?.close();
  site?.close();
});

const open = async (search = "") => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  await page.goto(`${site.address}/examples/connections.html${search}`);
  await page.locator("[data-open=airtable]").click();
  const row = (label: string) => page.locator("#source .form-row").filter({ has: page.locator(".label", { hasText: label }) });
  const choose = async (label: string, option: string) => {
    await row(label).locator(".select-trigger").click();
    await row(label).locator(".option", { hasText: option }).click();
  };
  return { page, row, choose };
};

describe("dropdowns that fill themselves", { concurrency: true }, () => {
  test("each choice loads the next one, and changing it clears what is below", async () => {
    const { page, row, choose } = await open();
    await row("Table").getByText("Choose a base first").waitFor();
    await choose("Base", "Store");
    await choose("Table", "Orders");
    await choose("View", "Open");
    await page.locator("#save:enabled").waitFor();
    await choose("Base", "Marketing");
    await row("Table").getByText("Campaigns").first().waitFor(); // the only table is chosen alone
    await row("View").getByText("Choose", { exact: true }).waitFor();
    assert.ok(await page.locator("#save").isDisabled(), "the old view was kept");
    await page.close();
  });

  test("a base with no tables says so, and a failure can be tried again", async () => {
    const { page, row, choose } = await open("?fail");
    await row("Base").getByRole("button", { name: "Try again" }).click();
    await choose("Base", "Archive");
    await row("Table").getByText("No tables yet").waitFor();
    await page.close();
  });

  test("a long list is searched with the keyboard", async () => {
    const { page, row, choose } = await open();
    await choose("Base", "Store");
    await row("Table").locator(".select-trigger").click();
    await row("Table").locator(".select-search:focus").waitFor(); // the list is open and ready for typing
    await page.keyboard.type("zzz");
    await row("Table").getByText('Nothing found for "zzz"').waitFor();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("re");
    const marked = row("Table").locator(".option[data-marked]");
    assert.equal(await marked.textContent(), "Returns", "the first match is marked");
    await page.keyboard.press("ArrowDown");
    assert.equal(await marked.textContent(), "Reviews");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("gift");
    assert.deepEqual(await row("Table").locator(".option:visible").allTextContents(), ["Gift cards"]);
    await page.keyboard.press("Enter");
    assert.equal(await row("Table").locator(".select-value").textContent(), "Gift cards");
    await page.close();
  });
});
