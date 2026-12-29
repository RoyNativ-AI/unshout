import { make } from "../data/make.ts";
import { need } from "../shared/dom.ts";
import { icon } from "../shared/icons.ts";
import { setUpSelect } from "../starter/select.ts";
import type { Card } from "./types.ts";

export type Logos = Record<string, string>;
export type SavedCard = Pick<Card, "id" | "brand" | "last4">;

const NEW = "new";
const BRANDS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
};

export const brandName = (brand: string) => BRANDS[brand] ?? "Card";
export const cardName = ({ brand, last4 }: Omit<SavedCard, "id">) => `${brandName(brand)} ${last4}`;
export const cardPicture = (brand: string, logos: Logos) =>
  logos[brand] ? make("img", { className: "card-logo", src: logos[brand], alt: "", width: 34, height: 24 }) : icon("card");

// The saved cards in a dropdown, with adding a new one at its end. onChange gets the ID of a card, or null for a new one.
export function cardPicker(cards: SavedCard[], chosenId: string, logos: Logos, onChange: (cardId: string | null) => void) {
  const id = `card-${crypto.randomUUID()}`;
  const pictureOf = (value: string) => {
    const card = cards.find((one) => one.id === value);
    return card ? cardPicture(card.brand, logos) : icon("plus");
  };
  const nameOf = (value: string) => {
    const card = cards.find((one) => one.id === value);
    return card ? cardName(card) : "Add card";
  };
  const field = make("input", { type: "hidden", value: chosenId });
  const picture = make("span", { className: "option-icon", "aria-hidden": "true" }, pictureOf(chosenId));
  const option = (value: string) =>
    make(
      "div",
      { className: "option", role: "option", "aria-selected": String(value === chosenId), "data-value": value },
      make("span", { className: "option-icon", "aria-hidden": "true" }, pictureOf(value)),
      make("span", { className: "option-label" }, nameOf(value)),
    );
  const row = make(
    "div",
    { className: "form-row card-picker" },
    field,
    make(
      "button",
      {
        className: "select-trigger",
        type: "button",
        "aria-haspopup": "listbox",
        "aria-expanded": "false",
        "aria-labelledby": `${id}-title ${id}-value`,
      },
      picture,
      make("span", { className: "select-value", id: `${id}-value` }, nameOf(chosenId)),
      icon("down", 18),
    ),
    make(
      "div",
      { className: "select-panel", popover: "auto", role: "listbox", "aria-labelledby": `${id}-title` },
      ...[...cards.map((card) => card.id), NEW].map(option),
    ),
  );
  setUpSelect(row);
  field.addEventListener("change", () => {
    need(row, ".select-trigger .option-icon").replaceChildren(pictureOf(field.value));
    onChange(field.value === NEW ? null : field.value);
  });
  return make(
    "div",
    { className: "group" },
    make("h3", { className: "group-title", id: `${id}-title` }, "Pay with"),
    make("div", { className: "form-card" }, row),
  );
}
