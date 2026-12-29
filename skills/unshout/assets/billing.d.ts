declare namespace Billing {
// What the billing screens show, and what they ask the server for. Amounts are in the smallest unit, such as cents.
type Interval = "month" | "year";
type Price = { id: string; interval: Interval; amount: number; currency: string };
type Highlight = { title: string; features: string[] }; // the few things that make people choose this plan
type Plan = { id: string; name: string; note: string; features: string[]; highlight?: Highlight; prices: Price[] }; // no prices: the free plan
type PlanStatus = "active" | "trialing" | "past_due";
type CurrentPlan = { planId: string; priceId: string; status: PlanStatus; renewsOn: string; isEnding: boolean };
type Card = { id: string; brand: string; last4: string; month: number; year: number; isDefault: boolean };
type BillStatus = "paid" | "open" | "void" | "failed";
type Bill = { id: string; number: string; date: string; amount: number; currency: string; status: BillStatus };
type Party = { name: string; lines: string[] };
type BillLine = { name: string; quantity: number; amount: number };
type BillDetails = Bill & {
  dueOn: string | null;
  paidOn: string | null;
  from: Party;
  to: Party;
  lines: BillLine[];
  subtotal: number;
  discount: number;
  tax: number;
  paidWith: { brand: string; last4: string } | null;
};
type BillingState = { publishableKey: string; plans: Plan[]; current: CurrentPlan | null; cards: Card[]; bills: Bill[] };
type Quote = { today: number; currency: string; quoteId: string }; // today is negative when money is left over

// A client secret means that the bank wants the person to approve the payment
type PaymentStep = { clientSecret: string | null };

type BillingSource = {
  load(): Promise<BillingState>;
  quote(priceId: string): Promise<Quote>;
  choosePlan(priceId: string, quoteId: string): Promise<PaymentStep>;
  cancelPlan(): Promise<void>;
  keepPlan(): Promise<void>;
  startCard(): Promise<{ clientSecret: string }>;
  setDefaultCard(cardId: string): Promise<void>;
  removeCard(cardId: string): Promise<void>;
  bill(billId: string): Promise<BillDetails>;
  payBill(billId: string): Promise<PaymentStep>;
};

type CartLine = { priceId: string; quantity: number };
type Order = { status: "paid" | "waiting" | "failed"; total: number; currency: string };
type ShopSource = {
  startCheckout(lines: CartLine[]): Promise<{ clientSecret: string; publishableKey: string; countries: string[] }>;
  order(sessionId: string): Promise<Order>;
};

type PlansOptions = {
  plans: Plan[];
  current?: CurrentPlan | null; // null: signed in, on the free plan. Leave it out on the public page.
  onChoose(plan: Plan, price: Price | null): void; // no price: the free plan
};

type CardForm = { confirm(): Promise<string>; close(): void }; // confirm gives the ID of the saved card
type OpenCardForm = (host: HTMLElement, clientSecret: string, publishableKey: string) => Promise<CardForm>;
type BillingScreensOptions = {
  source: BillingSource;
  seller: string; // the name in "You allow Acme to charge this card"
  back?: string; // the screen of the sheet that opened billing
  logos?: Record<string, string>; // the address of a logo for each card brand, such as { visa: "/logos/visa.svg" }
  cardForm?: OpenCardForm;
  onChange?(state: BillingState): void;
};

type CartItem = { priceId: string; name: string; note: string; amount: number; currency: string; image: string; max: number };
type Checkout = {
  email: string | null; // known already, so it is not asked
  countries: string[]; // where the shop sends to. Empty: nothing to deliver
  deliver?(to: DeliverTo): Promise<void>; // the total can change with the address
  pay(contact: { email: string | null; deliverTo: DeliverTo | null }): Promise<"paid" | "waiting">;
  close(): void;
};
type OpenCheckout = (
  host: HTMLElement,
  lines: { priceId: string; quantity: number }[],
  onTotal: (text: string) => void,
) => Promise<Checkout>;
type DeliverTo = {
  name: string;
  address: { line1: string; line2?: string; city: string; state?: string; postal_code: string; country: string };
};
type CartOptions = {
  source: ShopSource;
  shippingNote: string;
  logos?: Record<string, string>;
  deliverTo?: DeliverTo; // the last address of the signed in person, so nobody types it again
  storageKey?: string;
  openCheckout?: OpenCheckout;
};

}
declare function connectBilling(address: string): Billing.BillingSource & Billing.ShopSource;
declare function createPlans(root: HTMLElement, options: Billing.PlansOptions): void;
declare function createBilling(dialog: HTMLDialogElement, options: Billing.BillingScreensOptions): { refresh(): Promise<void> };
declare function createCart(dialog: HTMLDialogElement, options: Billing.CartOptions): void;
declare function loadStripe(publishableKey: string): Promise<import("@stripe/stripe-js").Stripe>;
declare function stripeLook(host: HTMLElement): Pick<import("@stripe/stripe-js").StripeElementsOptionsMode, "appearance" | "fonts">;
declare function mountFields(host: HTMLElement, fields: import("@stripe/stripe-js").StripeElementBase, title?: string): Promise<void>;
declare function mountPayment(
  host: HTMLElement,
  options: {
    cards: Pick<Billing.Card, "id" | "brand" | "last4">[];
    logos: Record<string, string>;
    title?: string;
    create: () => import("@stripe/stripe-js").StripeElementBase;
  },
): Promise<() => string | null>;
declare function haptic(kind: "tick" | "press" | "success" | "error"): void;
declare function formatMoney(amount: number, currency: string, language?: string): string;
