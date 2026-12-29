import { make } from "../data/make.ts";
import { cardPicker, type Logos, type SavedCard } from "./card-picker.ts";
import { readAppearance, readFonts } from "./stripe-form.ts";

// The page shows its own sentence about saving a card, so the one from Stripe is off.
// One payment form for the whole product. Adding a card and paying for a cart show the same fields of Stripe, with the card logos.
export const PAY_FIELDS = { layout: "tabs", terms: { card: "never" }, wallets: { link: "never" } } as const;

type Fields = {
  mount(host: HTMLElement): void;
  on(event: "ready", listener: () => void): unknown;
  on(event: "loaderror", listener: (event: { error: { message?: string } }) => void): unknown;
};

// Ready when people can type in it. The title is for a form with several parts.
export function mountFields(host: HTMLElement, fields: Fields, title = "") {
  const place = make("div", {});
  host.classList.add("pay-fields");
  host.append(title ? make("div", { className: "group" }, make("h3", { className: "group-title" }, title), place) : place);
  return new Promise<void>((ready, failed) => {
    fields.on("ready", () => ready());
    fields.on("loaderror", ({ error }) => failed(new Error(error.message ?? "The card form did not load. Try again.")));
    fields.mount(place);
  });
}

// The look of the page, for any form of Stripe
export const stripeLook = (host: HTMLElement) => ({ appearance: readAppearance(host), fonts: readFonts() });

type Payment = { cards: SavedCard[]; logos: Logos; title?: string; create: () => Fields };

// How to pay. People with saved cards choose one in a dropdown, and the fields open only for a new card.
export async function mountPayment(host: HTMLElement, { cards, logos, title = "", create }: Payment) {
  let chosen: string | null = cards[0]?.id ?? null;
  if (chosen === null) {
    await mountFields(host, create(), title);
    return () => null;
  }
  const place = make("div", { hidden: true });
  const problem = make("p", { className: "group-note error", role: "alert" });
  const picker = cardPicker(cards, chosen, logos, (cardId) => {
    chosen = cardId;
    place.hidden = cardId !== null;
    if (cardId || place.childElementCount) return;
    mountFields(place, create()).catch((error: Error) => {
      problem.textContent = error.message;
    });
  });
  host.classList.add("pay-fields");
  host.append(make("div", { className: "pay-choice" }, picker, place, problem)); // the dropdown has its own title
  return () => chosen;
}
