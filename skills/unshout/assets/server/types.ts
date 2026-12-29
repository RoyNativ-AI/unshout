// What the billing screens show, and what they ask the server for. Amounts are in the smallest unit, such as cents.
export type Interval = "month" | "year";
export type Price = { id: string; interval: Interval; amount: number; currency: string };
export type Highlight = { title: string; features: string[] }; // the few things that make people choose this plan
export type Plan = { id: string; name: string; note: string; features: string[]; highlight?: Highlight; prices: Price[] }; // no prices: the free plan
export type PlanStatus = "active" | "trialing" | "past_due";
export type CurrentPlan = { planId: string; priceId: string; status: PlanStatus; renewsOn: string; isEnding: boolean };
export type Card = { id: string; brand: string; last4: string; month: number; year: number; isDefault: boolean };
export type BillStatus = "paid" | "open" | "void" | "failed";
export type Bill = { id: string; number: string; date: string; amount: number; currency: string; status: BillStatus };
export type Party = { name: string; lines: string[] };
export type BillLine = { name: string; quantity: number; amount: number };
export type BillDetails = Bill & {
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
export type BillingState = { publishableKey: string; plans: Plan[]; current: CurrentPlan | null; cards: Card[]; bills: Bill[] };
export type Quote = { today: number; currency: string; quoteId: string }; // today is negative when money is left over

// A client secret means that the bank wants the person to approve the payment
export type PaymentStep = { clientSecret: string | null };

export type BillingSource = {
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

export type CartLine = { priceId: string; quantity: number };
export type Order = { status: "paid" | "waiting" | "failed"; total: number; currency: string };
export type ShopSource = {
  startCheckout(lines: CartLine[]): Promise<{ clientSecret: string; publishableKey: string; countries: string[] }>;
  order(sessionId: string): Promise<Order>;
};
