import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { type Browser, chromium } from "playwright-core";
import type { ChatOptions } from "../src/chat/types.ts";
import { serve } from "../tools/serve.ts";
import { boxOf, settled } from "./helpers.ts";

declare global {
  function createChat(root: HTMLElement, options: ChatOptions): unknown;
}

let browser: Browser;
let site: Awaited<ReturnType<typeof serve>>;
before(async () => {
  [browser, site] = await Promise.all([chromium.launch({ channel: "chrome" }), serve()]);
});
after(async () => {
  await browser?.close();
  site?.close();
});

const open = async ({ search = "", isPhone = false } = {}) => {
  const viewport = isPhone ? { width: 375, height: 760 } : { width: 1200, height: 800 };
  const page = await browser.newPage({ viewport, hasTouch: isPhone, isMobile: isPhone });
  await page.goto(`${site.address}/examples/chat.html${search}`);
  const box = page.getByRole("textbox");
  const ask = async (text: string) => {
    await box.fill(text);
    await page.getByRole("button", { name: "Send" }).click();
  };
  const answered = (count = 1) =>
    page
      .locator(".chat-theirs .chat-actions")
      .nth(count - 1)
      .waitFor();
  return { page, box, ask, answered };
};

describe("the chat", { concurrency: true }, () => {
  test("it says what happens now, and folds the steps when the answer starts", async () => {
    const { page, ask } = await open();
    await ask("Three days in Lisbon");
    const now = page.locator(".chat-now");
    for (const step of ["Planning the answer", "Searching the web", "Reading 3 pages"]) await now.getByText(step).waitFor();
    await now.getByText(/^Read 3 sources in \d seconds$/).waitFor();
    await now.click();
    assert.equal(await page.locator(".chat-steps li").count(), 3);
    await page.close();
  });

  test("stop keeps what was written, and later words are thrown away", async () => {
    const { page, box, ask } = await open();
    await ask("Three days in Lisbon"); // a long answer, so a slow computer still presses Stop in time
    const text = page.locator(".chat-text");
    await text.getByText("Three days are enough").waitFor();
    const send = await boxOf(page.locator(".chat-send"));
    await page.getByRole("button", { name: "Stop" }).click();
    await page.getByText("You stopped the answer").first().waitFor();
    const kept = await text.textContent();
    await page.waitForTimeout(300);
    assert.equal(await text.textContent(), kept);
    await box.fill("Next");
    assert.deepEqual(await boxOf(page.getByRole("button", { name: "Send" })), send, "the button moved");
    await page.close();
  });

  test("a failure says what happened, and trying again answers", async () => {
    const { page, ask, answered } = await open({ search: "?fail" });
    await ask("Which train?");
    await page.locator(".chat-end").getByText("The connection was lost").waitFor();
    await page.getByRole("button", { name: "Try again" }).click();
    await answered();
    assert.equal(await page.locator(".chat-end").count(), 0);
    assert.equal(await page.locator(".chat-bubble").count(), 1, "the question is not written twice");
    await page.close();
  });

  test("a reply quotes the message, sends it, and leads back to it", async () => {
    const { page, box, ask, answered } = await open();
    await ask("Which train?");
    await answered();
    const reply = page.locator(".chat-theirs").getByRole("button", { name: "Reply" });
    await reply.click();
    await page.locator(".chat-about").getByText("Yes. Take the one").waitFor();
    await box.press("Escape");
    assert.ok(await page.locator(".chat-about").isHidden(), "Escape removes the reply");
    await reply.click();
    await page.getByRole("button", { name: "Think" }).click();
    await ask("Why the left side?");
    assert.equal(await page.locator("[value=think]").getAttribute("aria-pressed"), "false", "a mode belongs to one message");
    const quote = page.locator(".chat-mine .chat-quote");
    const width = page.viewportSize()?.width ?? 0;
    const { x, width: size } = await boxOf(quote);
    assert.ok(x >= 0 && x + size <= width, "a long quote stays on the screen");
    await quote.click();
    await page.locator(".chat-theirs[data-found]").waitFor();
    await page.close();
  });

  test("on a phone the message box has only a plus, and the modes are in its menu", async () => {
    const phone = await browser.newPage({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });
    await phone.goto(`${site.address}/examples/chat.html`);
    const think = phone.locator("[value=think]");
    const choose = async (name: string) => {
      await phone.locator("[data-add]").tap();
      await settled(phone);
      await phone.getByRole("menuitemcheckbox", { name }).tap();
    };
    assert.ok(await think.isHidden());
    await choose("Think");
    await think.waitFor();
    await choose("Search");
    const [mode, send] = [await boxOf(phone.locator("[value=search]")), await boxOf(phone.locator(".chat-send"))];
    assert.ok(mode.x + mode.width <= send.x && send.x + send.width <= 320, "nothing is pushed out or cut");
    await think.tap();
    assert.ok(await think.isHidden(), "a press turns the mode off");
    await phone.close();
  });

  test("editing a question replaces it and what came after", async () => {
    const { page, box, ask, answered } = await open();
    await ask("Which train?");
    await answered();
    await page.locator(".chat-mine").hover();
    await page.getByRole("button", { name: "Edit" }).click();
    assert.equal(await box.inputValue(), "Which train?");
    await ask("Which bus?");
    assert.deepEqual(await page.locator(".chat-bubble").allTextContents(), ["Which bus?"]);
    await page.close();
  });

  test("the page stays still while a long answer is written, and finished parts stay the same", async () => {
    const { page, ask, answered } = await open({ isPhone: true });
    await ask("Three days in Lisbon");
    await page.locator(".chat-text h3").first().waitFor();
    await page.waitForTimeout(500);
    const top = await page.locator(".chat-page").evaluate((element) => element.scrollTop);
    const first = await page.locator(".chat-text > p").first().elementHandle();
    await answered();
    assert.equal(await page.locator(".chat-page").evaluate((element) => element.scrollTop), top);
    assert.ok(await first?.evaluate((element) => element.isConnected), "the first lines were drawn again");
    await page.getByRole("button", { name: "Go to the end" }).click();
    await page.getByText("Where should I stay?").waitFor();
    await page.close();
  });

  test("a Hebrew question stands on the left, an English one on the right, and each has its time", async () => {
    const { page, ask, answered } = await open({ isPhone: true });
    const middle = async (index: number) => {
      const { x, width } = await boxOf(page.locator(".chat-bubble").nth(index));
      return x + width / 2;
    };
    await ask("איזו רכבת?");
    await answered();
    await ask("Which train?");
    await answered(2);
    assert.ok((await middle(0)) < 187, "Hebrew on the left");
    assert.ok((await middle(1)) > 187, "English on the right");
    assert.equal(await page.locator(".chat-time").count(), 4);
    await page.close();
  });

  test("a talk from before shows its times, its days and the words of the page", async () => {
    const { page } = await open();
    await page.evaluate(() => {
      const root = document.createElement("main");
      root.lang = "he";
      document.querySelector("#chat")?.replaceWith(root);
      const yesterday = Date.now() - 86_400_000;
      createChat(root, {
        async *send() {},
        history: [
          { role: "user", text: "איזו רכבת?", at: yesterday },
          { role: "assistant", text: "זו שיוצאת בתשע.", at: yesterday },
          { role: "user", text: "תודה", at: Date.now() },
          { role: "assistant", text: "בשמחה.", at: Date.now() },
        ],
      });
    });
    assert.deepEqual(await page.locator(".chat-day").allTextContents(), ["אתמול", "היום"]);
    await page.locator(".chat-theirs").first().getByRole("button", { name: "העתקה" }).waitFor();
    await page.close();
  });

  test("on a phone, a long press opens the actions and a pull to the side replies", async () => {
    const { page, ask, answered } = await open({ isPhone: true });
    await ask("Which train?");
    await answered();
    const touch = await page.context().newCDPSession(page);
    const finger = (type: "touchStart" | "touchMove" | "touchEnd", points: { x: number; y: number }[]) =>
      touch.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    const bubble = await boxOf(page.locator(".chat-bubble"));
    await finger("touchStart", [{ x: bubble.x + 30, y: bubble.y + 20 }]);
    await page.waitForTimeout(600);
    await finger("touchEnd", []);
    await page.getByRole("menuitem", { name: "Copy" }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("menuitem", { name: "Copy" }).waitFor({ state: "hidden" });

    const y = (await boxOf(page.locator(".chat-text"))).y + 20;
    await finger("touchStart", [{ x: 60, y }]);
    for (let x = 70; x <= 150; x += 10) await finger("touchMove", [{ x, y }]);
    await finger("touchEnd", []);
    await page.locator(".chat-about").getByText("Yes. Take the one").waitFor();
    await page.close();
  });
});
