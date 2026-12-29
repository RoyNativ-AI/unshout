import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { type Browser, chromium, type Page } from "playwright-core";
import { serve } from "../tools/serve.ts";

// The public test card of Stripe, typed into the real fields of Stripe in its test mode
async function typeCard(view: Page) {
  const fields = view.frameLocator('iframe[title="Secure payment input frame"]').first();
  await fields.locator("[name=number]").pressSequentially("4242424242424242");
  await fields.locator("[name=expiry]").pressSequentially("1230");
  await fields.locator("[name=cvc]").pressSequentially("123");
  const country = fields.locator("select[name=country]");
  if (await country.isVisible()) await country.selectOption("IL");
}

// The screens run on the sample source of the examples. The server is tested in server.test.ts.
describe("billing and cart screens", { concurrency: 3 }, () => {
  let browser: Browser;
  let site: Awaited<ReturnType<typeof serve>>;
  before(async () => {
    [browser, site] = await Promise.all([chromium.launch({ channel: "chrome" }), serve()]);
  });
  after(async () => {
    await browser.close();
    site.close();
  });

  const open = async (name: string, width = 375) => {
    const view = await browser.newPage({ viewport: { width, height: 800 } });
    view.setDefaultTimeout(15_000);
    const errors: string[] = [];
    view.on("pageerror", ({ message }) => errors.push(message));
    await view.goto(`${site.address}/examples/${name}.html`);
    const screen = () => view.locator("dialog[open] .screen:not([hidden])");
    const press = (text: string) => screen().getByRole("button", { name: text, exact: false }).first().click();
    const title = (text: string) => screen().getByRole("heading", { name: text, level: 2, exact: true }).waitFor();
    return { view, errors, screen, press, title };
  };

  test("a plan is changed after its price for today is shown", async () => {
    const { view, errors, screen, press, title } = await open("settings");
    await press("Billing");
    await screen().getByText("$12 a month").click();
    await screen().getByLabel("Yearly").check();
    await screen().getByLabel("Team").check();
    await press("Choose Team");
    await title("Your new plan");
    await press("Pay $352.80");
    await title("Billing");
    assert.match((await screen().textContent()) ?? "", /Team\$360 a year/);
    assert.equal(await view.locator("dialog[open]").count(), 1, "a popup opened on a popup");
    await view.getByRole("button", { name: "Back" }).click();
    assert.equal(await view.locator("#plan-value").textContent(), "Team");
    assert.deepEqual(errors, []);
  });

  test("the card that pays cannot be removed, and another one can take its place", async () => {
    const { view, screen, press, title } = await open("settings");
    await press("Billing");
    await press("Visa 1881");
    assert.equal(await screen().getByRole("button", { name: "Remove card" }).count(), 0);
    await press("Back to billing");
    await press("Mastercard 4444");
    await press("Make default");
    await title("Billing");
    await press("Visa 1881");
    await press("Remove card");
    await title("Billing");
    assert.equal(await screen().getByText("Visa 1881").count(), 0);
    await press("Add card");
    await view.getByText("Test card").waitFor();
    await press("Save card");
    await view.locator(".screen:not([hidden]) [role=alert], .screen:not([hidden]) .problem").first().waitFor(); // an empty form is refused
    await typeCard(view);
    await press("Save card");
    await title("Billing");
    assert.equal(await screen().getByText("Visa 4242").count(), 1);
    await view.close();
  });

  test("a plan can be paid with another saved card", async () => {
    const { view, screen, press, title } = await open("settings");
    await press("Billing");
    await screen().getByText("$12 a month").click();
    await screen().getByLabel("Team").check();
    await press("Choose Team");
    await title("Your new plan");
    await view.locator(".card-picker .select-trigger").click();
    await view.locator(".card-picker .option", { hasText: "Mastercard" }).click();
    await press("Pay $28.80");
    await title("Billing");
    assert.match((await screen().textContent()) ?? "", /Mastercard 4444Default/);
    await view.close();
  });

  test("a plan is canceled, and can be kept", async () => {
    const { view, screen, press, title } = await open("settings");
    await press("Billing");
    await press("Pro");
    await screen().getByRole("radio", { name: "Free" }).check();
    await press("Choose Free");
    await title("Cancel plan");
    await press("Cancel plan");
    await title("Billing");
    await screen().getByText("Ends on").waitFor();
    await press("Keep plan");
    await screen().getByText("Next payment on").waitFor();
    await view.close();
  });

  test("a receipt is printed alone, with its number as the file name", async () => {
    const { view, press } = await open("settings");
    await view.evaluate(() => {
      window.print = () => {
        document.body.dataset.printed = document.title;
      };
    });
    await press("Billing");
    await view.locator("[data-go=bill]").first().click();
    await press("Save receipt");
    assert.equal(await view.locator("body").getAttribute("data-printed"), "Receipt ACME-0024");
    await view.emulateMedia({ media: "print" });
    assert.ok(await view.locator(".paper").isVisible());
    assert.ok(await view.locator("dialog.sheet").isHidden());
    await view.evaluate(() => dispatchEvent(new Event("afterprint")));
    assert.equal(await view.locator(".paper").count(), 0);
    assert.equal(await view.title(), "Settings");
    await view.close();
  });

  test("a device is signed out, and going back returns to its row", async () => {
    const { view, press, title } = await open("settings");
    await press("Dana Levi");
    await press("Devices");
    await press("Sign out");
    await press("Back to account");
    await title("Account");
    assert.equal(await view.locator("#devices-value").textContent(), "2");
    assert.ok(await view.locator("[data-go=devices]").evaluate((row) => row === document.activeElement));
    await view.close();
  });

  test("the cart remembers, counts and is empty after paying", async () => {
    const { view, errors, screen, press, title } = await open("shop");
    const add = view.locator("[data-add]");
    await add.click();
    assert.equal(await add.textContent(), "View cart");
    await view.getByLabel("50 x 70").check();
    await view.waitForFunction(() => document.querySelector("[data-add]")?.textContent === "Add to cart");
    await add.click();
    await view.reload();
    assert.equal(await view.locator("[data-cart-count]").textContent(), "2");
    await view.locator(".cart-button").click();
    await press("One more Hills at noon");
    await screen().getByText("$230").waitFor();
    await press("Remove Hills at noon");
    await press("Checkout");
    await view.locator(".card-picker .select-trigger").click();
    assert.deepEqual(await view.locator(".card-picker .option-label").allTextContents(), ["Visa 1881", "Mastercard 4444", "Add card"]);
    await view.locator(".card-picker .option", { hasText: "Add card" }).click();
    await typeCard(view);
    await press("Pay $1");
    await title("Thank you");
    assert.ok(await view.locator("[data-cart-count]").isHidden());
    assert.deepEqual(errors, []);
    await view.close();
  });

  test("a hint waits on hover, and a press on another place closes it", async () => {
    const { view } = await open("table", 1200);
    const tip = view.locator(".tip");
    await view.locator("[data-filter]").hover();
    assert.ok(await tip.isHidden(), "the hint did not wait");
    await tip.waitFor();
    assert.equal(await tip.textContent(), "Sort and filter");
    await view.keyboard.press("Escape");
    await tip.waitFor({ state: "hidden", timeout: 1000 });
    await view.close();
  });

  test("a phone vibrates for a switch, not for opening a screen, and stops when it is off", async () => {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 }, hasTouch: true, isMobile: true });
    const view = await context.newPage();
    await view.addInitScript(() => {
      const felt: number[] = [];
      Object.assign(window, { felt });
      navigator.vibrate = (pattern) => felt.push(Array.isArray(pattern) ? pattern.length : 1) > 0;
    });
    const felt = () => view.evaluate(() => (window as unknown as { felt: number[] }).felt);
    await view.goto(`${site.address}/examples/settings.html`);
    await view.locator("[data-go=notifications]").tap();
    assert.deepEqual(await felt(), [], "opening a screen was felt");
    await view.getByRole("switch", { name: "Weekly summary" }).tap();
    assert.deepEqual(await felt(), [1]);
    await view.evaluate(() => {
      document.documentElement.dataset.haptics = "off";
    });
    await view.getByRole("switch", { name: "Weekly summary" }).tap();
    assert.deepEqual(await felt(), [1], "it vibrated after it was turned off");
    await context.close();
  });
});
