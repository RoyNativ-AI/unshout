import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { chromium } from "playwright-core";

const example = new URL("../skills/minimal-ui/assets/example.html", import.meta.url).href;

describe("starter components", { concurrency: 3 }, () => {
  let browser;
  before(async () => (browser = await chromium.launch({ channel: "chrome" })));
  after(() => browser.close());

  const open = async (width) => {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto(example);
    return page;
  };
  const settled = (page) => page.evaluate(() => Promise.allSettled(document.getAnimations({ subtree: true }).filter((animation) => animation.effect.getTiming().iterations === 1).map((animation) => animation.finished)));
  const isOpen = (page) => page.locator("#delete").evaluate((dialog) => dialog.open);
  const drag = async (page, distance) => {
    await settled(page);
    const box = await page.locator("#delete .handle").boundingBox();
    const x = box.x + box.width / 2;
    await page.mouse.move(x, box.y + 5);
    await page.mouse.down();
    await page.mouse.move(x, box.y + 5 + distance / 2);
    await page.waitForTimeout(400);
    await page.mouse.move(x, box.y + 5 + distance);
    await page.mouse.up();
  };

  test("the dropdown works with the keyboard alone", async () => {
    const page = await open(1440);
    const trigger = page.locator(".select-trigger");
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("[name=language]").inputValue(), "he");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement.matches(".option"));
    await page.keyboard.press("f");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.value), "fr");
    await page.keyboard.press("Escape");
    assert.ok(await trigger.evaluate((element) => element === document.activeElement), "focus did not return to the trigger");
    assert.equal(await page.locator("[name=language]").inputValue(), "he");
  });

  test("a disabled option cannot be chosen", async () => {
    const page = await open(375);
    await page.locator(".select-trigger").click();
    await settled(page);
    await page.locator("[data-value=la]").click({ force: true });
    assert.equal(await page.locator("[name=language]").inputValue(), "en");
  });

  test("the open dropdown stays inside the screen", async () => {
    for (const width of [320, 1440]) {
      const page = await open(width);
      await page.locator(".select-trigger").click();
      await settled(page);
      const box = await page.locator(".select-panel").boundingBox();
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= 800, `cut off at ${width}`);
    }
  });

  test("the sheet closes with Escape, the X and a tap outside", async () => {
    const page = await open(375);
    const closers = [
      () => page.keyboard.press("Escape"),
      () => page.locator("#delete [aria-label=Close]").click(),
      () => page.mouse.click(180, 60),
    ];
    for (const close of closers) {
      await page.locator("[data-open=delete]").click();
      await settled(page);
      assert.ok(await isOpen(page));
      await close();
      assert.ok(!(await isOpen(page)));
      await settled(page);
    }
  });

  test("a long drag closes the sheet and a short one does not", async () => {
    const page = await open(375);
    await page.locator("[data-open=delete]").click();
    await drag(page, 24);
    assert.ok(await isOpen(page), "a short slow drag closed the sheet");
    await drag(page, 200);
    assert.ok(!(await isOpen(page)), "a long drag did not close the sheet");
  });

  test("opening a second popup closes the first", async () => {
    const page = await open(375);
    await page.locator("[data-open=delete]").click();
    await settled(page);
    await page.locator("#delete .button").first().evaluate((button) => {
      button.removeAttribute("data-close");
      button.dataset.open = "menu";
    });
    await page.locator("#delete [data-open=menu]").click();
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("dialog[open]")].map(({ id }) => id)), ["menu"]);
  });

  test("a dropdown inside a sheet stays attached to its field on a phone", async () => {
    const page = await open(375);
    await page.evaluate(() => document.querySelector("#delete .sheet-body").prepend(document.querySelector("[data-select]")));
    await page.locator("[data-open=delete]").click();
    await settled(page);
    await page.locator(".select-trigger").click();
    await settled(page);
    const [panel, trigger] = await Promise.all([page.locator(".select-panel").boundingBox(), page.locator(".select-trigger").boundingBox()]);
    assert.ok(panel.y >= 0 && panel.y + panel.height <= 800, "cut off");
    assert.ok(panel.width < 375, "opened as a second sheet");
    assert.ok(Math.min(Math.abs(panel.y + panel.height - trigger.y), Math.abs(panel.y - trigger.y - trigger.height)) <= 12, "not beside its field");
    await page.locator("[data-value=he]").click();
    assert.equal(await page.locator("[name=language]").inputValue(), "he");
    assert.ok(await isOpen(page));
  });
});
