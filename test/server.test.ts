import assert from "node:assert/strict";
import { describe, test } from "node:test";
import Stripe from "stripe";
import { type Access, type BillingOptions, createBillingHandler, createCustomer } from "../src/server/stripe.ts";

const site = "https://shop.example.com";
const webhookSecret = "whsec_only_for_this_test";
const offline = new Stripe("rk_test_not_a_real_key", { host: "127.0.0.1", port: 9, protocol: "http", maxNetworkRetries: 0 });

const handlerWith = (changes: Partial<BillingOptions> = {}) =>
  createBillingHandler({
    stripe: offline,
    publishableKey: "pk_test_not_a_real_key",
    webhookSecret,
    siteUrl: site,
    plans: [],
    seller: { name: "Acme", lines: [] },
    getCustomerId: async () => "cus_1",
    saveAccess: async () => {},
    ...changes,
  });
const post = (name: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${site}/api/billing/${name}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: site, "idempotency-key": crypto.randomUUID(), ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const codeOf = async (answer: Promise<Response>) => {
  const response = await answer;
  return [response.status, (await response.json()).code];
};

describe("billing server, before it talks to Stripe", () => {
  const handle = handlerWith();

  test("requests that should not pass are refused", async () => {
    assert.deepEqual(await codeOf(handle(post("cancel-plan", {}, { origin: "https://other.example" }))), [403, "wrong_origin"]);
    assert.deepEqual(await codeOf(handle(post("cancel-plan", {}, { "idempotency-key": "" }))), [400, "key_needed"]);
    assert.deepEqual(await codeOf(handle(post("cancel-plan", "[1]"))), [400, "wrong_body"]);
    assert.deepEqual(await codeOf(handle(post("cancel-plan", { text: "a".repeat(30_000) }))), [413, "too_large"]);
    assert.deepEqual(await codeOf(handle(post("constructor", {}))), [404, "not_found"]);
    assert.deepEqual(await codeOf(handle(post("remove-card", { cardId: "in_1" }))), [404, "not_found"]);
    assert.deepEqual(await codeOf(handle(post("quote", { priceId: "price_of_someone" }))), [400, "unknown_price"]);
    assert.deepEqual(await codeOf(handle(new Request(`${site}/api/billing/state`, { method: "DELETE" }))), [405, "wrong_method"]);
    const nobody = handlerWith({ getCustomerId: async () => null });
    assert.deepEqual(await codeOf(nobody(post("cancel-plan", {}))), [401, "sign_in"]);
  });

  test("a cart takes only whole numbers in the range", async () => {
    const shop = handlerWith({ shop: { products: [], countries: [], returnPath: "/" } });
    for (const lines of [
      [],
      "x",
      [{ priceId: "price_1", quantity: 0 }],
      [{ priceId: "price_1", quantity: 1.5 }],
      [{ priceId: "price_1", quantity: 999 }],
    ])
      assert.deepEqual(await codeOf(shop(post("start-checkout", { lines }))), [400, "wrong_cart"]);
  });

  test("when Stripe is away, the answer says so without details", async (context) => {
    const log = context.mock.method(console, "error", () => {});
    assert.deepEqual(await codeOf(handle(new Request(`${site}/api/billing/state`))), [502, "unavailable"]);
    assert.equal(log.mock.callCount(), 1);
  });

  test("only a signed event is read", async () => {
    const payload = JSON.stringify({
      id: "evt_1",
      object: "event",
      type: "charge.refunded",
      data: { object: { id: "ch_1", object: "charge", customer: "cus_1" } },
    });
    const problems: string[] = [];
    const listening = handlerWith({ onProblem: async ({ kind, id, customerId }) => void problems.push(`${kind} ${id} ${customerId}`) });
    const send = (signature: string) =>
      listening(new Request(`${site}/api/billing/webhook`, { method: "POST", headers: { "stripe-signature": signature }, body: payload }));
    assert.deepEqual(await codeOf(send("t=1,v1=wrong")), [400, "bad_signature"]);
    const old = offline.webhooks.generateTestHeaderString({
      payload,
      secret: webhookSecret,
      timestamp: Math.floor(Date.now() / 1000) - 3600,
    });
    assert.deepEqual(await codeOf(send(old)), [400, "bad_signature"]);
    assert.deepEqual(problems, []);
    const good = offline.webhooks.generateTestHeaderString({ payload, secret: webhookSecret });
    assert.equal((await send(good)).status, 200);
    assert.deepEqual(problems, ["refund ch_1 cus_1"]);
  });
});

// The whole way through a real Stripe sandbox: STRIPE_SANDBOX_KEY=rk_test_... npm test
const key = process.env.STRIPE_SANDBOX_KEY ?? "";
describe("billing server, in a Stripe sandbox", { skip: /^(sk|rk)_test_/.test(key) ? false : "STRIPE_SANDBOX_KEY is not set" }, () => {
  test("subscribe, change the plan, read the invoice, cancel", { timeout: 60_000 }, async () => {
    const stripe = new Stripe(key);
    const products = await Promise.all(
      [1200, 3600].map((amount) =>
        stripe.products.create({
          name: `Unshout test ${amount}`,
          default_price_data: { currency: "usd", unit_amount: amount, recurring: { interval: "month" } },
        }),
      ),
    );
    const [small, large] = products.map(({ default_price: price }) => (typeof price === "string" ? price : (price?.id ?? "")));
    const [customerId, stranger] = await Promise.all(
      ["a", "b"].map((name) => createCustomer(stripe, { id: crypto.randomUUID(), email: `${name}@example.com` })),
    );
    try {
      const access: Access[] = [];
      const options = { stripe, plans: products.map(({ id }) => id), saveAccess: async (change: Access) => void access.push(change) };
      const handle = handlerWith({ ...options, getCustomerId: async () => customerId });
      const send = async (name: string, body: unknown = {}) => {
        const response = await handle(post(name, body));
        const answer = await response.json();
        assert.equal(response.status, 200, `${name}: ${JSON.stringify(answer)}`);
        return answer;
      };
      const read = async (name: string) => (await handle(new Request(`${site}/api/billing/${name}`))).json();

      assert.deepEqual(await codeOf(handle(post("choose-plan", { priceId: small }))), [409, "card_needed"]);
      const { clientSecret } = await send("start-card");
      assert.match(clientSecret, /^seti_/);
      const card = await stripe.paymentMethods.attach("pm_card_visa", { customer: customerId });
      await send("set-default-card", { cardId: card.id });

      assert.equal((await send("quote", { priceId: small })).today, 1200);
      assert.deepEqual(await send("choose-plan", { priceId: small }), { clientSecret: null });
      const quote = await send("quote", { priceId: large });
      assert.ok(Math.abs(quote.today - 2400) <= 5, `the change costs ${quote.today}`);
      assert.deepEqual(await send("choose-plan", { priceId: large, quoteId: quote.quoteId }), { clientSecret: null });

      const state = await read("state");
      assert.equal(state.current.priceId, large);
      assert.deepEqual([state.cards.length, state.cards[0].isDefault, state.bills.length], [1, true, 2]);
      assert.equal(state.bills[0].amount, quote.today, "the person paid another amount than the one on the screen");
      const bill = await read(`bill?id=${state.bills[1].id}`);
      assert.deepEqual([bill.status, bill.amount, bill.paidWith], ["paid", 1200, { brand: "visa", last4: "4242" }]);
      const other = handlerWith({ ...options, getCustomerId: async () => stranger });
      assert.deepEqual(await codeOf(other(new Request(`${site}/api/billing/bill?id=${state.bills[1].id}`))), [404, "not_found"]);
      assert.deepEqual(await codeOf(other(post("remove-card", { cardId: card.id }))), [404, "not_found"]);

      assert.deepEqual(await codeOf(handle(post("remove-card", { cardId: card.id }))), [409, "card_in_use"]);
      await send("cancel-plan");
      assert.equal((await read("state")).current.isEnding, true);
      await send("keep-plan");
      assert.equal((await read("state")).current.isEnding, false);
    } finally {
      await Promise.all([customerId, stranger].map((id) => stripe.customers.del(id)));
      await Promise.all(products.map(({ id }) => stripe.products.update(id, { active: false })));
    }
  });
});
