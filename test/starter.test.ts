import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { type Browser, chromium, type Page } from "playwright-core";
import { boxOf, focusedValue, settled } from "./helpers.ts";

// What the tests leave on the page to look at later
declare global {
  interface Window {
    dragged: DataTransfer;
    range: { from: Date; to: Date; minutes: number };
  }
}

const example = new URL("../skills/unshout/assets/example.html", import.meta.url).href;

describe("starter components", { concurrency: 3 }, () => {
  let browser: Browser;
  before(async () => (browser = await chromium.launch({ channel: "chrome" })));
  after(() => browser.close());

  const open = async (width: number) => {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto(example);
    await page.evaluate(() => document.fonts.ready);
    return page;
  };
  const isOpen = (page: Page) => page.locator("#delete").evaluate((dialog: HTMLDialogElement) => dialog.open);
  const drag = async (page: Page, distance: number) => {
    await settled(page);
    const box = await boxOf(page.locator("#delete .handle"));
    const x = box.x + box.width / 2;
    await page.mouse.move(x, box.y + 5);
    await page.mouse.down();
    await page.mouse.move(x, box.y + 5 + distance / 2);
    await page.waitForTimeout(400);
    await page.mouse.move(x, box.y + 5 + distance);
    await page.mouse.up();
  };

  test("a deeper screen opens in the same sheet and going back returns to its row", async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 700 } });
    await page.goto(new URL("../examples/account-after.html", import.meta.url).href);
    await page.locator("[data-go=notifications]").click();
    assert.equal(await page.locator("dialog[open]").count(), 1);
    assert.ok(await page.locator("[data-screen=account]").isHidden());
    await page.locator("#notification-list .switch").nth(2).click();
    await page.locator("[data-screen=notifications] [data-go=account]").click();
    assert.equal(await page.locator("#notifications-value").textContent(), "2 of 3");
    assert.ok(await page.locator("[data-go=notifications]").evaluate((row) => row === document.activeElement));
    await page.close();
  });

  test("a side panel keeps its actions in view and its row marked", async () => {
    for (const [width, side] of [
      [1440, "right"],
      [375, "left"],
    ] as const) {
      const page = await browser.newPage({ viewport: { width, height: 600 } });
      await page.goto(new URL("../examples/tickets.html", import.meta.url).href);
      const row = page.locator(".item").nth(1);
      await row.click();
      await settled(page);
      const [panel, close, actions] = await Promise.all(
        [".panel", ".panel-top button", ".panel-actions"].map((name) => boxOf(page.locator(name))),
      );
      assert.equal(await page.locator(".panel h2").textContent(), "Parcel shows delivered and never came");
      assert.ok(actions.y + actions.height <= 600, "the actions are out of the screen");
      assert.equal(close.x > panel.x + panel.width / 2 ? "right" : "left", side);
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("dialog[open]").count(), 0);
      assert.deepEqual(await page.locator(".item[aria-current=true] strong").allTextContents(), ["Parcel shows delivered and never came"]);
      await page.close();
    }
  });

  test("the dropdown works with the keyboard alone", async () => {
    const page = await open(1440);
    const trigger = page.locator("[data-select] .select-trigger");
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("[name=language]").inputValue(), "he");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement?.matches(".option"));
    await page.keyboard.press("f");
    assert.equal(await focusedValue(page, "value"), "fr");
    await page.keyboard.press("Escape");
    assert.ok(await trigger.evaluate((element) => element === document.activeElement), "focus did not return to the trigger");
    assert.equal(await page.locator("[name=language]").inputValue(), "he");
  });

  test("a disabled option cannot be chosen", async () => {
    const page = await open(375);
    await page.locator("[data-select] .select-trigger").click();
    await settled(page);
    await page.locator("[data-value=la]").click({ force: true });
    assert.equal(await page.locator("[name=language]").inputValue(), "en");
  });

  test("the open dropdown stays inside the screen", async () => {
    for (const width of [320, 1440]) {
      const page = await open(width);
      await page.locator("[data-select] .select-trigger").click();
      await settled(page);
      const box = await boxOf(page.locator("[data-select] .select-panel"));
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= 800, `cut off at ${width}`);
    }
  });

  test("the sheet closes with Escape, its own button and a tap outside", async () => {
    const page = await open(375);
    const closers = [
      () => page.keyboard.press("Escape"),
      () => page.locator("#delete .button").first().click(),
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

  test("the menu has no visible X, and the keyboard still reaches a close button", async () => {
    const page = await open(375);
    await page.locator("[data-open=menu]").click();
    await settled(page);
    const close = page.locator("#menu .menu-close");
    assert.ok((await boxOf(close)).width <= 1);
    for (let press = 0; press < 12 && !(await close.evaluate((button) => button === document.activeElement)); press++)
      await page.keyboard.press("Tab");
    assert.ok((await boxOf(close)).width > 100);
    await page.keyboard.press("Enter");
    assert.ok(!(await page.locator("#menu").evaluate((menu: HTMLDialogElement) => menu.open)));
  });

  test("the menu button opens a floating sidebar over the height, and a swipe closes it", async () => {
    const page = await open(375);
    await page.locator("[data-open=menu]").click();
    await settled(page);
    const menu = page.locator("#menu");
    const box = await boxOf(menu);
    assert.deepEqual([box.x, box.y, box.height], [8, 8, 784]);
    assert.ok(box.width > 300 && box.width < 340, "the page beside it should stay in view");
    const swipe = (distance: number) =>
      menu.evaluate((element, distance) => {
        const send = (type: string, x: number) =>
          element.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: 300, pointerId: 1, pointerType: "touch", bubbles: true }));
        element.setPointerCapture = () => {}; // a made up finger cannot be captured
        send("pointerdown", 280);
        send("pointermove", 280 - distance);
        send("pointerup", 280 - distance);
      }, distance);
    await swipe(8);
    assert.ok(await menu.evaluate((element: HTMLDialogElement) => element.open), "a press closed the sidebar");
    await swipe(200);
    assert.ok(!(await menu.evaluate((element: HTMLDialogElement) => element.open)), "a swipe did not close the sidebar");
  });

  test("tabs change the screen, keep its place, and the pill can be dragged", async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 600 } });
    await page.goto(new URL("../examples/tabs.html", import.meta.url).href);
    const state = () =>
      page.evaluate(() => ({
        screens: [...document.querySelectorAll("main")].filter((screen) => screen.offsetHeight > 0).map(({ id }) => id),
        chosen: [...document.querySelectorAll(".tabs [aria-current]")].map((tab) => tab.getAttribute("aria-label")),
        isLifted: document.querySelector(".tabs")?.hasAttribute("data-lifted"),
      }));
    const tab = (name: string) => page.locator(".tabs").getByRole("link", { name });
    const middle = async (name: string) => {
      const box = await boxOf(tab(name));
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    assert.deepEqual((await state()).screens, ["overview"]);
    await tab("Orders").click();
    assert.deepEqual(await state(), { screens: ["orders"], chosen: ["Orders"], isLifted: true });
    await page.waitForTimeout(700);
    assert.equal((await state()).isLifted, false, "the pill did not land");
    const pill = await boxOf(page.locator(".tabs-pill"));
    assert.ok(Math.abs(pill.x + pill.width / 2 - (await middle("Orders")).x) < 1, "the pill is not on its tab");

    await page.evaluate(() => scrollTo(0, 120));
    await tab("Customers").click();
    await tab("Orders").click();
    assert.equal(await page.evaluate(() => scrollY), 120, "the tab lost its place");

    const [from, to] = [await middle("Orders"), await middle("Settings")];
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x - 10, to.y, { steps: 5 });
    await page.mouse.up();
    assert.deepEqual((await state()).screens, ["settings"]);
    await page.close();
  });

  test("a refresh stays on the screen, at its top, and the back button returns", async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 600 } });
    await page.goto(new URL("../examples/tabs.html", import.meta.url).href);
    const shown = () => page.evaluate(() => [...document.querySelectorAll("main")].find((screen) => screen.offsetHeight > 0)?.id);
    await page.locator(".tabs").getByRole("link", { name: "Orders" }).click();
    await page.evaluate(() => scrollTo(0, 120));
    await page.reload();
    await page.waitForTimeout(200);
    assert.equal(await shown(), "orders");
    assert.equal(await page.evaluate(() => scrollY), 0, "it opened in the middle");
    await page.locator(".tabs").getByRole("link", { name: "Settings" }).click();
    await page.goBack();
    assert.equal(await shown(), "orders");
    await page.goBack();
    assert.equal(await shown(), "overview");
    await page.close();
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
    await page
      .locator("#delete .button")
      .first()
      .evaluate((button: HTMLElement) => {
        button.removeAttribute("data-close");
        button.dataset.open = "menu";
      });
    await page.locator("#delete [data-open=menu]").click();
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("dialog[open]")].map(({ id }) => id)), ["menu"]);
  });

  test("a dropdown inside a sheet stays attached to its field on a phone", async () => {
    const page = await open(375);
    await page.evaluate(() => document.querySelector("#delete .sheet-body")?.prepend(document.querySelector("[data-select]") ?? ""));
    await page.locator("[data-open=delete]").click();
    await settled(page);
    await page.locator("[data-select] .select-trigger").click();
    assert.ok(
      await page
        .locator("[data-select] .select-panel")
        .evaluate((element) => getComputedStyle(element).visibility === "hidden" || element.getBoundingClientRect().top > 0),
      "flashed in the corner",
    );
    await page.locator("[data-select] .select-panel").waitFor();
    await settled(page);
    const [panel, field] = await Promise.all([boxOf(page.locator("[data-select] .select-panel")), boxOf(page.locator("[data-select]"))]);
    assert.deepEqual([panel.x, panel.width], [field.x, field.width], "not as wide as its field");
    assert.ok(panel.y >= 0 && panel.y + panel.height <= 800, "cut off");
    assert.ok(panel.width < 375, "opened as a second sheet");
    assert.ok(
      Math.min(Math.abs(panel.y + panel.height - field.y), Math.abs(panel.y - field.y - field.height)) <= 12,
      "not beside its field",
    );
    await page.locator("[data-value=he]").click();
    assert.equal(await page.locator("[name=language]").inputValue(), "he");
    assert.ok(await isOpen(page));
  });

  const names = (page: Page) =>
    page
      .locator("[data-upload] input")
      .first()
      .evaluate((input: HTMLInputElement) => [...(input.files ?? [])].map(({ name }) => name));
  const pdf = (name: string, size = 2048) => ({ name, mimeType: "application/pdf", buffer: Buffer.alloc(size) });
  const dragOver = (page: Page, target: string) =>
    page
      .locator(target)
      .first()
      .evaluate((element) => {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(["a"], "dragged.pdf", { type: "application/pdf" }));
        dataTransfer.items.add(new File(["a"], "movie.mov", { type: "video/quicktime" }));
        window.dragged = dataTransfer;
        const event = new DragEvent("dragover", { dataTransfer, bubbles: true, cancelable: true });
        element.dispatchEvent(event);
        return event.defaultPrevented;
      });
  const drop = (page: Page, target: string) =>
    page
      .locator(target)
      .first()
      .evaluate((element) =>
        element.dispatchEvent(new DragEvent("drop", { dataTransfer: window.dragged, bubbles: true, cancelable: true })),
      );
  const dragState = (page: Page) => page.locator("[data-upload]").getAttribute("data-drag");

  test("files can be added by pressing, and removed", async () => {
    const page = await open(1440);
    for (const name of ["one.pdf", "two.pdf"]) {
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator(".drop").click()]);
      await chooser.setFiles(pdf(name));
    }
    assert.deepEqual(await names(page), ["one.pdf", "two.pdf"]);
    await page.getByLabel("Remove one.pdf").click();
    assert.deepEqual(await names(page), ["two.pdf"]);
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator(".drop").click()]);
    await chooser.setFiles(pdf("huge.pdf", 11 * 1024 * 1024));
    assert.deepEqual(await names(page), ["two.pdf"]);
    assert.equal(await page.locator("#upload-note").textContent(), "huge.pdf is over 10 MB");
  });

  test("on a phone the plus button offers camera, photos and files", async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true });
    await page.goto(example);
    assert.ok(await page.locator(".drop").isHidden());
    const pick = async (source: string, file: ReturnType<typeof pdf>) => {
      await page.locator("[data-add]").click();
      await settled(page);
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator(`[data-source=${source}]`).click()]);
      const { accept, capture } = await chooser
        .element()
        .evaluate((input: HTMLInputElement) => ({ accept: input.accept, capture: input.hasAttribute("capture") }));
      await chooser.setFiles(file);
      assert.equal(await page.locator(".add-menu:popover-open").count(), 0);
      return { accept, capture };
    };
    const picture = { name: "photo.png", mimeType: "image/png", buffer: Buffer.alloc(100) };
    assert.deepEqual(await pick("camera", picture), { accept: "image/*", capture: true });
    assert.deepEqual(await pick("photos", { ...picture, name: "other.png" }), { accept: "image/*", capture: false });
    assert.deepEqual(await pick("files", pdf("trip.pdf")), { accept: ".pdf", capture: false });
    assert.deepEqual(await names(page), ["photo.png", "other.png", "trip.pdf"]);
    await page.getByLabel("Remove trip.pdf").click();
    assert.ok(await page.locator("[data-add]").evaluate((button) => button === document.activeElement));
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement?.matches("[data-source=camera]"));
    await page.keyboard.press("ArrowDown");
    assert.equal(await focusedValue(page, "source"), "photos");
    await page.keyboard.press("Escape");
    assert.ok(await page.locator("[data-add]").evaluate((button) => button === document.activeElement));
    await page.close();
  });

  test("on a computer a plus button opens the file picker without a menu", async () => {
    const page = await open(1440);
    await page.locator(".drop").evaluate((area: HTMLElement) => (area.style.display = "none"));
    await page.locator(".add").evaluate((row: HTMLElement) => (row.style.display = "flex"));
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator("[data-add]").click()]);
    await chooser.setFiles(pdf("one.pdf"));
    assert.equal(await page.locator(".add-menu:popover-open").count(), 0);
    assert.deepEqual(await names(page), ["one.pdf"]);
    await page.close();
  });

  test("files can be dropped, and a miss does nothing", async () => {
    const page = await open(1440);
    assert.ok(await dragOver(page, "h1"), "the browser would open the file");
    assert.equal(await dragState(page), "ready");
    await drop(page, "h1");
    assert.deepEqual(await names(page), []);
    assert.equal(await dragState(page), null);
    await dragOver(page, ".drop svg");
    assert.equal(await dragState(page), "over");
    assert.ok(await page.getByText("Drop to add").isVisible());
    await drop(page, ".drop svg");
    assert.deepEqual(await names(page), ["dragged.pdf"]);
    assert.equal(await page.locator("#upload-note").textContent(), "movie.mov is not a supported type");
  });

  const openRange = async (width: number) => {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.clock.setFixedTime(new Date(2026, 11, 28, 10, 30));
    await page.goto(example);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() =>
      document.querySelector("[data-range]")?.addEventListener("rangechange", (event) => {
        const { from, to } = (event as CustomEvent<{ from: Date; to: Date }>).detail;
        window.range = { from, to, minutes: (+to - +from) / 60_000 };
      }),
    );
    await page.locator("[data-range] .range-trigger").click();
    await settled(page);
    return page;
  };

  test("a time range offers short, daily and exact periods", async () => {
    const page = await openRange(1440);
    const expected = { "Last hour": 60, Today: 630, "Last 7 days": 6 * 1440 + 630 };
    for (const [name, minutes] of Object.entries(expected)) {
      if (!(await page.locator(".range-panel").isVisible())) await page.locator("[data-range] .range-trigger").click();
      await page.getByRole("button", { name, exact: true }).click();
      assert.equal(await page.evaluate(() => window.range.minutes), minutes, name);
      assert.equal(await page.locator("#range-value").textContent(), name);
    }
  });

  test("exact dates are chosen in the same panel, also with the keyboard", async () => {
    for (const width of [320, 1440]) {
      const page = await openRange(width);
      await page.getByRole("button", { name: "Between dates" }).click();
      await settled(page);
      const box = await boxOf(page.locator(".range-panel"));
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= 800, `cut off at ${width}`);
      assert.ok(await page.getByLabel("Tuesday, December 29, 2026").isDisabled());
      await page.getByLabel("Saturday, December 19, 2026").click();
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: "Apply" }).click();
      assert.match(await page.locator("#range-value").innerText(), /^Dec 12 to Dec 19$/);
      assert.equal(await page.evaluate(() => Math.round(window.range.minutes)), 8 * 1440);
      assert.equal(await page.evaluate(() => window.range.from.getHours()), 0);
    }
  });
});
