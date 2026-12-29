import type { BillingSource, BillingState, CurrentPlan, Plan, Price, ShopSource } from "./types.ts";

export type PlansOptions = {
  plans: Plan[];
  current?: CurrentPlan | null; // null: signed in, on the free plan. Leave it out on the public page.
  onChoose(plan: Plan, price: Price | null): void; // no price: the free plan
};

export type CardForm = { confirm(): Promise<string>; close(): void }; // confirm gives the ID of the saved card
export type OpenCardForm = (host: HTMLElement, clientSecret: string, publishableKey: string) => Promise<CardForm>;
export type BillingScreensOptions = {
  source: BillingSource;
  seller: string; // the name in "You allow Acme to charge this card"
  back?: string; // the screen of the sheet that opened billing
  logos?: Record<string, string>; // the address of a logo for each card brand, such as { visa: "/logos/visa.svg" }
  cardForm?: OpenCardForm;
  onChange?(state: BillingState): void;
};

export type CartItem = { priceId: string; name: string; note: string; amount: number; currency: string; image: string; max: number };
export type Checkout = {
  email: string | null; // known already, so it is not asked
  countries: string[]; // where the shop sends to. Empty: nothing to deliver
  deliver?(to: DeliverTo): Promise<void>; // the total can change with the address
  pay(contact: { email: string | null; deliverTo: DeliverTo | null }): Promise<"paid" | "waiting">;
  close(): void;
};
export type OpenCheckout = (
  host: HTMLElement,
  lines: { priceId: string; quantity: number }[],
  onTotal: (text: string) => void,
) => Promise<Checkout>;
export type DeliverTo = {
  name: string;
  address: { line1: string; line2?: string; city: string; state?: string; postal_code: string; country: string };
};
export type CartOptions = {
  source: ShopSource;
  shippingNote: string;
  logos?: Record<string, string>;
  deliverTo?: DeliverTo; // the last address of the signed in person, so nobody types it again
  storageKey?: string;
  openCheckout?: OpenCheckout;
};
