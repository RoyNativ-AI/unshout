import type { StripeCheckoutElementsSdk } from "@stripe/stripe-js";
import type { Logos } from "../billing/card-picker.ts";
import { formatMoney } from "../billing/money.ts";
import type { CartItem, CartOptions, Checkout, OpenCheckout } from "../billing/options.ts";
import { button, fact, note, problemLine, rows, run, screen } from "../billing/parts.ts";
import { mountPayment, PAY_FIELDS, stripeLook } from "../billing/pay-fields.ts";
import { loadStripe, onThemeChange } from "../billing/stripe-form.ts";
import type { ShopSource } from "../billing/types.ts";
import { make } from "../data/make.ts";
import { closest, need } from "../shared/dom.ts";
import { haptic } from "../shared/haptic.ts";
import { icon } from "../shared/icons.ts";
import { deliveryForm } from "./delivery.ts";

type Line = CartItem & { quantity: number };

const isLine = (value: unknown): value is Line => {
  const line = value as Partial<Line> | null;
  return typeof line?.priceId === "string" && Number.isInteger(line.quantity) && Number(line.quantity) > 0 && Number.isInteger(line.amount);
};

// The cart sheet, the number on the cart button, and every button with data-add='{"priceId": ...}'.
// The prices here are only shown. The server reads the real ones from Stripe.
export function createCart(
  dialog: HTMLDialogElement,
  { source, shippingNote, logos = {}, storageKey = "cart", deliverTo, openCheckout = stripeCheckout(source, logos) }: CartOptions,
) {
  const screens = {
    cart: screen("cart", "Cart", null),
    checkout: screen("checkout", "Checkout", { name: "cart", icon: "back", label: "Back to the cart" }),
    done: screen("order-done", "Thank you", null),
  };
  dialog.append(...Object.values(screens).map(({ element }) => element));
  screens.cart.element.hidden = false;
  const go = (name: string) => dialog.dispatchEvent(new CustomEvent("go", { detail: { name } }));

  let lines = read();
  let checkout: Checkout | null = null;
  let latest = 0;

  function read(): Line[] {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      return Array.isArray(saved) ? saved.filter(isLine) : [];
    } catch {
      return []; // private windows can block the storage, and the cart still works until the page closes
    }
  }

  function change(next: Line[]) {
    lines = next;
    try {
      localStorage.setItem(storageKey, JSON.stringify(lines));
    } catch {}
    draw();
  }

  const setQuantity = (priceId: string, quantity: number) =>
    change(
      lines.flatMap((line) =>
        line.priceId !== priceId ? [line] : quantity > 0 ? [{ ...line, quantity: Math.min(quantity, line.max) }] : [],
      ),
    );

  function draw() {
    const count = lines.reduce((sum, { quantity }) => sum + quantity, 0);
    for (const badge of document.querySelectorAll<HTMLElement>("[data-cart-count]")) {
      badge.textContent = String(count);
      badge.hidden = !count;
      badge.closest("button")?.setAttribute("aria-label", count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart, empty");
    }
    for (const add of document.querySelectorAll<HTMLElement>("[data-add]")) drawAdd(add);
    if (!lines.length)
      return screens.cart.fill(
        make("p", { className: "cart-empty" }, "Your cart is empty"),
        button("Back to the shop", () => dialog.close()),
      );
    const [{ currency }] = lines;
    const total = formatMoney(
      lines.reduce((sum, { amount, quantity }) => sum + amount * quantity, 0),
      currency,
    );
    screens.cart.fill(
      make("ul", { className: "rows cart-lines" }, ...lines.map(drawLine)),
      make("div", { className: "group" }, rows(fact("Total", total)), note(shippingNote)),
      make("div", { className: "screen-actions" }, button("Checkout", showCheckout, "button-main")),
    );
  }

  function drawLine({ priceId, name, note: about, amount, currency, image, quantity, max }: Line) {
    const step = (by: number, label: string, isOff = false) => {
      const element = make(
        "button",
        { className: "icon-button", type: "button", "aria-label": label, disabled: isOff, "data-step": `${priceId} ${by}` },
        icon(by > 0 ? "plus" : quantity === 1 ? "trash" : "minus", 18),
      );
      element.addEventListener("click", () => {
        haptic("tick");
        setQuantity(priceId, quantity + by);
        const next = dialog.querySelector<HTMLElement>(`[data-step="${CSS.escape(`${priceId} ${by}`)}"]`); // the row was drawn again
        (next ?? dialog.querySelector<HTMLElement>(".screen:not([hidden]) button"))?.focus();
      });
      return element;
    };
    return make(
      "li",
      {},
      make("img", { src: image, alt: "", width: 64, height: 80 }),
      make(
        "div",
        { className: "cart-text" },
        make("span", {}, name),
        make("span", { className: "quiet" }, about),
        make("span", {}, formatMoney(amount * quantity, currency)),
      ),
      make(
        "div",
        { className: "stepper" },
        step(-1, quantity === 1 ? `Remove ${name}` : `One less ${name}`),
        make("span", { "aria-live": "polite", "aria-label": `${quantity} in the cart` }, String(quantity)),
        step(1, `One more ${name}`, quantity >= max),
      ),
    );
  }

  // After adding, the same button leads to the cart, so nobody has to look for it
  function drawAdd(element: HTMLElement) {
    const isAdded = lines.some(({ priceId }) => priceId === itemOf(element)?.priceId);
    element.dataset.label ??= need(element, "span").textContent ?? "";
    need(element, "span").textContent = isAdded ? "View cart" : element.dataset.label;
  }

  async function showCheckout() {
    closeCheckout();
    const request = ++latest;
    const host = make("div", { className: "pay-fields" });
    const status = make("p", { className: "group-note", role: "status" }, "Loading");
    const problem = problemLine();
    const pay = button(
      "Pay",
      (element) =>
        run(element, "Paying", problem, async () => {
          const who = contact?.read();
          if (checkout && who) showDone((await checkout.pay(who)) === "waiting");
        }),
      "button-main",
    );
    let contact: ReturnType<typeof deliveryForm> | null = null;
    pay.disabled = true;
    screens.checkout.fill(status, host, make("div", { className: "screen-actions" }, pay, problem));
    go("checkout");
    try {
      const wanted = lines.map(({ priceId, quantity }) => ({ priceId, quantity }));
      const opened = await openCheckout(host, wanted, (text) => {
        if (pay.ariaBusy !== "true") need(pay, "span").textContent = `Pay ${text}`;
      });
      if (request !== latest || !host.isConnected) return opened.close();
      checkout = opened;
      const fail = (error: Error) => {
        problem.textContent = error.message;
      };
      contact = deliveryForm({ hasEmail: !opened.email, countries: opened.countries, saved: deliverTo }, (to) => {
        problem.textContent = "";
        opened.deliver?.(to).catch(fail);
      });
      host.before(contact.element);
      contact.report();
      status.remove();
      pay.disabled = false;
    } catch (error) {
      status.textContent = "";
      problem.textContent = error instanceof Error ? error.message : "Something went wrong. Try again.";
    }
  }

  function closeCheckout() {
    checkout?.close();
    checkout = null;
  }

  function showDone(isWaiting = false) {
    closeCheckout();
    change([]);
    screens.done.fill(
      make("div", { className: "order-done" }, icon("check", 40)),
      make(
        "p",
        { className: "screen-question" },
        isWaiting ? "Your bank is still working on the payment. We write to you when it is done." : "Your order is in.",
      ),
      button("Back to the shop", () => dialog.close()),
    );
    go("order-done");
  }

  // Some banks lead away from the page and back to it
  async function finishReturn() {
    const address = new URL(location.href);
    const sessionId = address.searchParams.get("order");
    if (!sessionId) return;
    address.searchParams.delete("order");
    history.replaceState(null, "", address);
    const { status } = await source.order(sessionId);
    if (!dialog.open) dialog.showModal();
    if (status !== "failed") return showDone(status === "waiting");
    const problem = problemLine();
    problem.textContent = "The payment did not go through. Nothing was charged.";
    dialog.querySelector(".screen-body .screen-actions")?.append(problem);
  }

  document.addEventListener("click", (event) => {
    const element = closest(event, "[data-add]");
    const item = element && itemOf(element);
    if (!item) return;
    if (!lines.some(({ priceId }) => priceId === item.priceId)) {
      haptic("tick");
      return change([...lines, { ...item, quantity: 1 }]);
    }
    for (const other of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) other.close();
    dialog.showModal();
  });
  // A button changes when another size is chosen
  new MutationObserver((changes) => {
    for (const { target } of changes) if (target instanceof HTMLElement) drawAdd(target);
  }).observe(document.body, { subtree: true, attributeFilter: ["data-add"] });
  addEventListener("storage", ({ key }) => {
    if (key !== storageKey) return;
    lines = read(); // the cart changed in another tab
    draw();
  });
  dialog.addEventListener("screenchange", (event) => {
    if (event instanceof CustomEvent && event.detail.name !== "checkout") closeCheckout();
  });
  draw();
  finishReturn().catch(() => {});
}

function itemOf(element: HTMLElement): CartItem | null {
  try {
    return JSON.parse(element.dataset.add ?? "null");
  } catch {
    return null;
  }
}

function stripeCheckout(source: ShopSource, logos: Logos): OpenCheckout {
  return async (host, lines, onTotal) => {
    const { clientSecret, publishableKey, countries } = await source.startCheckout(lines);
    const stripe = await loadStripe(publishableKey);
    const sdk: StripeCheckoutElementsSdk = stripe.initCheckoutElementsSdk({
      clientSecret,
      elementsOptions: { ...stripeLook(host), savedPaymentMethod: { enableRedisplay: "never" } }, // the saved cards are in our dropdown,
    });
    const result = await sdk.loadActions();
    if (result.type === "error") throw new Error(result.error.message);
    const { actions } = result;
    onTotal(actions.getSession().total.total.amount);
    sdk.on("change", ({ total }) => onTotal(total.total.amount));
    const cards = (actions.getSession().savedPaymentMethods ?? []).map(({ id, card }) => ({ id, brand: card.brand, last4: card.last4 }));
    const chosenCard = await mountPayment(host, { cards, logos, title: "Pay with", create: () => sdk.createPaymentElement(PAY_FIELDS) });
    const stop = onThemeChange(host, (appearance) => sdk.changeAppearance(appearance));
    return {
      email: actions.getSession().email,
      countries,
      async deliver(to) {
        const answer = await actions.updateShippingAddress(to);
        if (answer.type === "error") throw new Error(answer.error.message);
      },
      async pay({ email, deliverTo }) {
        const cardId = chosenCard();
        const answer = await actions.confirm({
          redirect: "if_required",
          ...(cardId ? { paymentMethod: cardId } : {}),
          ...(email ? { email } : {}),
          ...(deliverTo ? { shippingAddress: deliverTo } : {}),
        });
        if (answer.type === "error") throw new Error(answer.error.message);
        const { status } = answer.session;
        return status.type === "complete" && status.paymentStatus === "unpaid" ? "waiting" : "paid";
      },
      close() {
        stop();
        host.replaceChildren();
      },
    };
  };
}
