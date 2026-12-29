// The server side of the billing and shop screens. It answers standard Request objects, so it fits Next.js, Hono, Remix,
// Cloudflare Workers, Bun and Deno. The setup is in references/billing.md.
import Stripe from "stripe";
import type {
  Bill,
  BillDetails,
  BillingState,
  BillStatus,
  Card,
  CartLine,
  CurrentPlan,
  Highlight,
  Interval,
  Order,
  Party,
  PaymentStep,
  Plan,
  Quote,
} from "../billing/types.ts";

export type Access = { customerId: string; planId: string | null; status: string; until: Date | null };
export type PaidOrder = {
  sessionId: string;
  customerId: string | null;
  email: string | null;
  lines: { priceId: string; quantity: number }[];
};
export type Problem = { kind: "refund" | "dispute" | "fraud warning"; id: string; customerId: string | null };

export type BillingOptions = {
  stripe: Stripe;
  publishableKey: string;
  webhookSecret: string;
  siteUrl: string; // such as https://example.com
  plans: string[]; // Stripe product IDs, in the order they are shown
  highlights?: Record<string, Highlight>; // for a product ID, a box inside its card
  freePlan?: { name: string; note: string; features: string[] };
  shop?: { products: string[]; countries: string[]; shippingRates?: string[]; returnPath: string };
  seller: Party; // printed on invoices
  collectsTax?: boolean; // only after Stripe Tax has an active registration, otherwise nothing is collected
  // The Stripe customer of the signed in person, or null. Never take it from the request body.
  getCustomerId(request: Request): Promise<string | null>;
  // Called on every change with the present truth, so calling it twice does no harm
  saveAccess(access: Access): Promise<void>;
  // Can be called more than once for one order. Save the session ID, and skip an order that is already there.
  fulfillOrder?(order: PaidOrder): Promise<void>;
  onProblem?(problem: Problem): Promise<void>;
};

export class BillingError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type Context = { request: Request; url: URL; body: Record<string, unknown>; customerId: string; key: string };
type Action = (context: Context) => Promise<unknown>;

const LIVE = new Set<Stripe.Subscription.Status>(["active", "trialing", "past_due"]);
const MAX_BODY = 20_000;
const MAX_QUANTITY = 20;
const MAX_LINES = 50;
const QUOTE_AGE = 60 * 60; // seconds
const PLANS_AGE = 5 * 60_000; // milliseconds
const NOT_FOUND = () => new BillingError(404, "not_found", "This does not exist");

const idOf = (value: string | { id: string } | null | undefined) => (typeof value === "string" ? value : (value?.id ?? null));
const isInterval = (value: string): value is Interval => value === "month" || value === "year";
const dateOf = (seconds: number) => new Date(seconds * 1000).toISOString();

export function createBillingHandler(options: BillingOptions) {
  const { stripe } = options;
  const origin = new URL(options.siteUrl).origin;
  let knownPlans: { plans: Plan[]; until: number } | null = null;

  async function listPlans() {
    if (knownPlans && knownPlans.until > Date.now()) return knownPlans.plans;
    const paid = await Promise.all(
      options.plans.map(async (productId): Promise<Plan> => {
        const [product, prices] = await Promise.all([
          stripe.products.retrieve(productId),
          stripe.prices.list({ product: productId, active: true, type: "recurring", limit: 100 }),
        ]);
        return {
          id: product.id,
          name: product.name,
          note: product.description ?? "",
          features: product.marketing_features.flatMap(({ name }) => name ?? []),
          highlight: options.highlights?.[productId],
          prices: prices.data.flatMap(({ id, recurring, unit_amount: amount, currency }) =>
            recurring?.interval_count === 1 && isInterval(recurring.interval) && amount !== null
              ? [{ id, interval: recurring.interval, amount, currency }]
              : [],
          ),
        };
      }),
    );
    const plans = options.freePlan ? [{ id: "free", prices: [], ...options.freePlan }, ...paid] : paid;
    knownPlans = { plans, until: Date.now() + PLANS_AGE };
    return plans;
  }

  async function findSubscription(customerId: string) {
    const { data } = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 20 });
    return data.find(({ status }) => LIVE.has(status)) ?? null;
  }

  function describeSubscription(subscription: Stripe.Subscription): CurrentPlan {
    const [item] = subscription.items.data;
    return {
      planId: idOf(item.price.product) ?? "",
      priceId: item.price.id,
      status: subscription.status === "trialing" ? "trialing" : subscription.status === "past_due" ? "past_due" : "active",
      renewsOn: dateOf(item.current_period_end),
      isEnding: subscription.cancel_at_period_end,
    };
  }

  async function findCustomer(customerId: string) {
    const customer = await stripe.customers.retrieve(customerId);
    if (customer.deleted) throw NOT_FOUND();
    return customer;
  }

  // The card of the plan comes before the general card of the customer
  const defaultCardOf = (customer: Stripe.Customer, subscription: Stripe.Subscription | null) =>
    idOf(subscription?.default_payment_method) ?? idOf(customer.invoice_settings.default_payment_method);

  async function ownCard(cardId: unknown, customerId: string) {
    const card = await stripe.paymentMethods.retrieve(textOf(cardId, "pm_"));
    if (idOf(card.customer) !== customerId) throw NOT_FOUND();
    return card;
  }

  async function ownBill(billId: unknown, customerId: string) {
    const invoice = await stripe.invoices.retrieve(textOf(billId, "in_"), { expand: ["confirmation_secret"] });
    if (idOf(invoice.customer) !== customerId || invoice.status === "draft") throw NOT_FOUND();
    return invoice;
  }

  async function planPrice(value: unknown) {
    const priceId = textOf(value, "price_");
    const isOffered = (await listPlans()).some(({ prices }) => prices.some(({ id }) => id === priceId));
    if (!isOffered) throw new BillingError(400, "unknown_price", "This plan is not offered");
    return priceId;
  }

  // Tells the browser whether the bank wants an approval, and stops when the card was declined
  async function nextStep(invoice: Stripe.Invoice): Promise<PaymentStep> {
    const secret = invoice.confirmation_secret?.client_secret;
    if (invoice.status === "paid" || !secret) return { clientSecret: null };
    const payment = await stripe.paymentIntents.retrieve(secret.split("_secret_")[0]);
    if (payment.status === "succeeded" || payment.status === "processing") return { clientSecret: null };
    if (payment.status === "requires_action") return { clientSecret: secret };
    throw new BillingError(402, "card_declined", payment.last_payment_error?.message ?? "The card was declined");
  }

  const load: Action = async ({ customerId }): Promise<BillingState> => {
    const [plans, customer, subscription, cards, invoices] = await Promise.all([
      listPlans(),
      findCustomer(customerId),
      findSubscription(customerId),
      stripe.customers.listPaymentMethods(customerId, { type: "card", limit: 20 }),
      stripe.invoices.list({ customer: customerId, limit: 24 }),
    ]);
    const chosen = defaultCardOf(customer, subscription);
    return {
      publishableKey: options.publishableKey,
      plans,
      current: subscription && describeSubscription(subscription),
      cards: cards.data.flatMap(({ id, card }): Card[] =>
        card ? [{ id, brand: card.brand, last4: card.last4, month: card.exp_month, year: card.exp_year, isDefault: id === chosen }] : [],
      ),
      bills: invoices.data.filter(({ status }) => status !== "draft").map(describeBill),
    };
  };

  const quote: Action = async ({ customerId, body }): Promise<Quote> => {
    const price = await planPrice(body.priceId);
    const subscription = await findSubscription(customerId);
    const at = Math.floor(Date.now() / 1000);
    const preview = await stripe.invoices.createPreview({
      customer: customerId,
      ...(options.collectsTax ? { automatic_tax: { enabled: true } } : {}),
      ...(subscription
        ? {
            subscription: subscription.id,
            subscription_details: {
              items: [{ id: subscription.items.data[0].id, price }],
              proration_behavior: "always_invoice",
              proration_date: at,
            },
          }
        : { subscription_details: { items: [{ price }] } }),
    });
    return { today: preview.total, currency: preview.currency, quoteId: String(at) };
  };

  const choosePlan: Action = async ({ customerId, body, key }) => {
    const price = await planPrice(body.priceId);
    const [customer, subscription] = await Promise.all([findCustomer(customerId), findSubscription(customerId)]);
    const card = defaultCardOf(customer, subscription);
    if (!card) throw new BillingError(409, "card_needed", "Add a card first");

    if (!subscription) {
      // An attempt that the bank did not approve would stay beside the new plan
      const { data: unfinished } = await stripe.subscriptions.list({ customer: customerId, status: "incomplete", limit: 10 });
      await Promise.all(unfinished.map(({ id }) => stripe.subscriptions.cancel(id)));
      const created = await stripe.subscriptions.create(
        {
          customer: customerId,
          items: [{ price }],
          default_payment_method: card,
          payment_behavior: "allow_incomplete",
          ...(options.collectsTax ? { automatic_tax: { enabled: true } } : {}),
          expand: ["latest_invoice.confirmation_secret"],
        },
        { idempotencyKey: `${key}-create` },
      );
      return nextStep(expanded(created.latest_invoice));
    }

    const [item] = subscription.items.data;
    if (item.price.id === price) throw new BillingError(409, "same_plan", "This is already the plan");
    // The change costs what the person saw on the screen
    const at = Number(body.quoteId);
    const now = Date.now() / 1000;
    if (!Number.isInteger(at) || at > now + 60 || at < now - QUOTE_AGE) throw new BillingError(409, "old_quote", "The price was updated");
    if (subscription.cancel_at_period_end) await stripe.subscriptions.update(subscription.id, { cancel_at_period_end: false });
    const updated = await stripe.subscriptions.update(
      subscription.id,
      {
        items: [{ id: item.id, price }],
        proration_behavior: "always_invoice",
        proration_date: at,
        payment_behavior: "pending_if_incomplete",
        expand: ["latest_invoice.confirmation_secret"],
      },
      { idempotencyKey: `${key}-update` },
    );
    return nextStep(expanded(updated.latest_invoice));
  };

  const setEnding =
    (isEnding: boolean): Action =>
    async ({ customerId }) => {
      const subscription = await findSubscription(customerId);
      if (!subscription) throw NOT_FOUND();
      await stripe.subscriptions.update(subscription.id, { cancel_at_period_end: isEnding });
    };

  const startCard: Action = async ({ customerId, key }) => {
    const intent = await stripe.setupIntents.create(
      { customer: customerId, usage: "off_session", allowed_payment_method_types: ["card"] },
      { idempotencyKey: `${key}-card` },
    );
    return { clientSecret: intent.client_secret };
  };

  const setDefaultCard: Action = async ({ customerId, body }) => {
    const card = await ownCard(body.cardId, customerId);
    await stripe.customers.update(customerId, { invoice_settings: { default_payment_method: card.id } });
    const subscription = await findSubscription(customerId);
    if (subscription) await stripe.subscriptions.update(subscription.id, { default_payment_method: card.id });
  };

  const removeCard: Action = async ({ customerId, body }) => {
    const card = await ownCard(body.cardId, customerId);
    const [customer, subscription] = await Promise.all([findCustomer(customerId), findSubscription(customerId)]);
    if (subscription && !subscription.cancel_at_period_end && defaultCardOf(customer, subscription) === card.id)
      throw new BillingError(409, "card_in_use", "This card pays for the plan");
    await stripe.paymentMethods.detach(card.id);
  };

  const bill: Action = async ({ customerId, url }): Promise<BillDetails> => {
    const invoice = await ownBill(url.searchParams.get("id"), customerId);
    const [lines, payments] = await Promise.all([
      stripe.invoices.listLineItems(invoice.id, { limit: 100 }),
      stripe.invoicePayments.list({ invoice: invoice.id, status: "paid", expand: ["data.payment.payment_intent.payment_method"] }),
    ]);
    const payment = payments.data[0]?.payment.payment_intent;
    const method = typeof payment === "object" ? payment.payment_method : null;
    const card = method && typeof method === "object" ? method.card : null;
    const address = invoice.customer_address;
    const place = [address?.postal_code, address?.city, address?.state].filter(Boolean).join(" ");
    const sum = (list: { amount: number }[] | null) => (list ?? []).reduce((total, { amount }) => total + amount, 0);
    return {
      ...describeBill(invoice),
      dueOn: invoice.due_date ? dateOf(invoice.due_date) : null,
      paidOn: invoice.status_transitions.paid_at ? dateOf(invoice.status_transitions.paid_at) : null,
      from: options.seller,
      to: {
        name: invoice.customer_name ?? invoice.customer_email ?? "",
        lines: [
          invoice.customer_name ? invoice.customer_email : null,
          address?.line1,
          address?.line2,
          place,
          address?.country,
          ...(invoice.customer_tax_ids ?? []).map(({ value }) => value),
        ].filter((line): line is string => Boolean(line)),
      },
      lines: lines.data.map(({ description, quantity, amount }) => ({ name: description ?? "", quantity: quantity ?? 1, amount })),
      subtotal: invoice.subtotal,
      discount: sum(invoice.total_discount_amounts),
      tax: sum(invoice.total_taxes),
      paidWith: card ? { brand: card.brand, last4: card.last4 } : null,
    };
  };

  const payBill: Action = async ({ customerId, body, key }) => {
    const invoice = await ownBill(body.billId, customerId);
    if (invoice.status !== "open") return { clientSecret: null };
    try {
      await stripe.invoices.pay(invoice.id, { off_session: false }, { idempotencyKey: `${key}-pay` });
      return { clientSecret: null };
    } catch (error) {
      if (!(error instanceof Stripe.errors.StripeCardError)) throw error;
      return nextStep(await ownBill(invoice.id, customerId)); // an approval is waiting, or the card was declined
    }
  };

  // People can buy without an account
  async function startCheckout({ request, body, key }: Omit<Context, "customerId">) {
    if (!options.shop) throw NOT_FOUND();
    const { products, countries, shippingRates = [], returnPath } = options.shop;
    const lines = cartLines(body.lines);
    const prices = await Promise.all(lines.map(({ priceId }) => stripe.prices.retrieve(priceId)));
    const isForSale = ({ active, type, product }: Stripe.Price) => active && type === "one_time" && products.includes(idOf(product) ?? "");
    if (!prices.every(isForSale)) throw new BillingError(409, "not_for_sale", "Something in the cart is no longer for sale");
    const customerId = await options.getCustomerId(request);
    const back = new URL(returnPath, options.siteUrl);
    back.searchParams.set("order", "ORDER");
    const session = await stripe.checkout.sessions.create(
      {
        ui_mode: "elements",
        mode: "payment",
        line_items: lines.map(({ priceId, quantity }) => ({ price: priceId, quantity })),
        return_url: back.href.replace("ORDER", "{CHECKOUT_SESSION_ID}"),
        invoice_creation: { enabled: true },
        integration_identifier: "unshout_qmzvtkra",
        ...(customerId ? { customer: customerId, saved_payment_method_options: { payment_method_save: "enabled" as const } } : {}),
        ...(countries.length
          ? {
              shipping_address_collection: {
                allowed_countries: countries as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[],
              },
            }
          : {}),
        ...(shippingRates.length ? { shipping_options: shippingRates.map((shipping_rate) => ({ shipping_rate })) } : {}),
        ...(options.collectsTax ? { automatic_tax: { enabled: true } } : {}),
      },
      { idempotencyKey: `${key}-checkout` },
    );
    return { clientSecret: session.client_secret, publishableKey: options.publishableKey, countries };
  }

  // Shows only the state and the total, since whoever has the link can open it
  async function order(url: URL): Promise<Order> {
    const session = await stripe.checkout.sessions.retrieve(textOf(url.searchParams.get("id"), "cs_"));
    const status = session.status !== "complete" ? "failed" : session.payment_status === "unpaid" ? "waiting" : "paid";
    return { status, total: session.amount_total ?? 0, currency: session.currency ?? "usd" };
  }

  async function saveAccess(customerId: string) {
    const subscription = await findSubscription(customerId); // read it again, since events can arrive late or out of order
    const plan = subscription && describeSubscription(subscription);
    await options.saveAccess({
      customerId,
      planId: plan?.planId ?? null,
      status: subscription?.status ?? "none",
      until: plan ? new Date(plan.renewsOn) : null,
    });
  }

  async function fulfill(session: Stripe.Checkout.Session) {
    if (session.mode !== "payment" || session.payment_status === "unpaid") return;
    if (!options.fulfillOrder) throw new Error("An order was paid, and fulfillOrder is missing");
    const { data } = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100 });
    await options.fulfillOrder({
      sessionId: session.id,
      customerId: idOf(session.customer),
      email: session.customer_details?.email ?? null,
      lines: data.map(({ price, quantity }) => ({ priceId: price?.id ?? "", quantity: quantity ?? 1 })),
    });
  }

  async function report(kind: Problem["kind"], id: string, charge: string | Stripe.Charge) {
    const { customer } = typeof charge === "string" ? await stripe.charges.retrieve(charge) : charge;
    await options.onProblem?.({ kind, id, customerId: idOf(customer) });
  }

  async function webhook(request: Request) {
    const signature = request.headers.get("stripe-signature") ?? "";
    let event: Stripe.Event;
    try {
      event = await stripe.webhooks.constructEventAsync(await request.text(), signature, options.webhookSecret);
    } catch {
      throw new BillingError(400, "bad_signature", "The signature does not match");
    }
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
      case "invoice.paid":
      case "invoice.payment_failed": {
        const customerId = idOf(event.data.object.customer);
        if (customerId) await saveAccess(customerId);
        break;
      }
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await fulfill(event.data.object);
        break;
      case "charge.refunded":
        await report("refund", event.data.object.id, event.data.object);
        break;
      case "charge.dispute.created":
        await report("dispute", event.data.object.id, event.data.object.charge);
        break;
      case "radar.early_fraud_warning.created":
        await report("fraud warning", event.data.object.id, event.data.object.charge);
        break;
    }
    return { received: true };
  }

  const reads: Record<string, Action> = { state: load, bill };
  const writes: Record<string, Action> = {
    quote,
    "choose-plan": choosePlan,
    "cancel-plan": setEnding(true),
    "keep-plan": setEnding(false),
    "start-card": startCard,
    "set-default-card": setDefaultCard,
    "remove-card": removeCard,
    "pay-bill": payBill,
  };

  async function answer(request: Request) {
    const url = new URL(request.url);
    const name = url.pathname.split("/").filter(Boolean).at(-1) ?? "";
    const isRead = request.method === "GET";
    if (!isRead && request.method !== "POST") throw new BillingError(405, "wrong_method", "Use GET or POST");
    if (!isRead && name === "webhook") return webhook(request);
    if (isRead && name === "order") return order(url);

    // Other sites cannot send requests in the name of a signed in person
    if (!isRead && request.headers.get("origin") !== origin)
      throw new BillingError(403, "wrong_origin", "This request came from another site");
    const body = isRead ? {} : await readBody(request);
    const sent = request.headers.get("idempotency-key") ?? "";
    if (!isRead && !/^[\w-]{16,64}$/.test(sent)) throw new BillingError(400, "key_needed", "Send an Idempotency-Key header");
    if (!isRead && name === "start-checkout") return startCheckout({ request, url, body, key: sent });

    const action = Object.hasOwn(isRead ? reads : writes, name) ? (isRead ? reads : writes)[name] : null;
    if (!action) throw NOT_FOUND();
    const customerId = await options.getCustomerId(request);
    if (!customerId) throw new BillingError(401, "sign_in", "Sign in first");
    return action({ request, url, body, customerId, key: `${customerId}-${sent}` });
  }

  return async (request: Request): Promise<Response> => {
    try {
      return reply(200, (await answer(request)) ?? {});
    } catch (error) {
      if (error instanceof BillingError) return problem(error);
      if (error instanceof Stripe.errors.StripeCardError) return problem(new BillingError(402, "card_declined", error.message));
      // Only the kind of problem goes to the log. The message can hold personal details.
      const { type, code, requestId } =
        error instanceof Stripe.errors.StripeError ? error : { type: String(error), code: "", requestId: "" };
      console.error(JSON.stringify({ at: "billing", type, code, requestId }));
      return problem(new BillingError(502, "unavailable", "Billing is not available right now"));
    }
  };
}

// One Stripe customer for each user, also when two requests arrive together. Save the ID beside the user.
export async function createCustomer(stripe: Stripe, user: { id: string; email: string; name?: string }) {
  const customer = await stripe.customers.create(
    { email: user.email, name: user.name, metadata: { user_id: user.id } },
    { idempotencyKey: `customer-${user.id}` },
  );
  return customer.id;
}

function describeBill({ id, number, created, total, currency, status }: Stripe.Invoice): Bill {
  const names: Record<string, BillStatus> = { paid: "paid", void: "void", uncollectible: "failed" };
  return { id, number: number ?? "", date: dateOf(created), amount: total, currency, status: names[status ?? ""] ?? "open" };
}

function expanded(invoice: string | Stripe.Invoice | null) {
  if (!invoice || typeof invoice === "string") throw new Error("Stripe answered without the invoice");
  return invoice;
}

function textOf(value: unknown, prefix: string) {
  if (typeof value !== "string" || !value.startsWith(prefix) || value.length > 200) throw NOT_FOUND();
  return value;
}

function cartLines(value: unknown): CartLine[] {
  const wrong = new BillingError(400, "wrong_cart", "The cart is empty or not valid");
  if (!Array.isArray(value) || !value.length || value.length > MAX_LINES) throw wrong;
  return value.map(({ priceId, quantity }: Partial<CartLine>) => {
    if (!Number.isInteger(quantity) || Number(quantity) < 1 || Number(quantity) > MAX_QUANTITY) throw wrong;
    return { priceId: textOf(priceId, "price_"), quantity: Number(quantity) };
  });
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const wrong = new BillingError(400, "wrong_body", "Send a JSON object");
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw wrong;
  const text = await request.text();
  if (text.length > MAX_BODY) throw new BillingError(413, "too_large", "The request is too large");
  try {
    const body: unknown = JSON.parse(text || "{}");
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {}
  throw wrong;
}

const reply = (status: number, body: unknown, type = "application/json") =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": type, "cache-control": "no-store" } });
const problem = ({ status, code, message }: BillingError) =>
  reply(status, { type: "about:blank", title: message, status, code }, "application/problem+json");
