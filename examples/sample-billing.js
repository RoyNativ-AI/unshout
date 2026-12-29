// Sample data, so these pages work without a server and without an account at a payment company.
// In a real product this file is replaced by one line: const source = connectBilling("/api/billing");
const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString();
const usd = (id, interval, amount) => ({ id, interval, amount, currency: "usd" });
const samplePlans = [
  { id: "free", name: "Free", note: "No card needed", features: ["3 projects", "1 GB of files", "Help by email"], prices: [] },
  {
    id: "pro",
    name: "Pro",
    note: "For daily work",
    features: ["Unlimited projects", "50 GB of files", "Answers in a day"],
    highlight: { title: "Your brand", features: ["Your logo and colors", "Your own domain"] },
    prices: [usd("pro-month", "month", 1200), usd("pro-year", "year", 12000)],
  },
  {
    id: "team",
    name: "Team",
    note: "For working together",
    features: ["Everything in Pro", "Up to 10 members", "500 GB of files", "Shared folders", "Answers in an hour"],
    prices: [usd("team-month", "month", 3600), usd("team-year", "year", 36000)],
  },
];

function sampleSource() {
  const state = {
    publishableKey: "",
    plans: samplePlans,
    current: { planId: "pro", priceId: "pro-month", status: "active", renewsOn: day(18), isEnding: false },
    cards: [
      { id: "card-1", brand: "visa", last4: "1881", month: 8, year: 2029, isDefault: true },
      { id: "card-2", brand: "mastercard", last4: "4444", month: 3, year: 2028, isDefault: false },
    ],
    bills: [-12, -43, -73, -104].map((offset, index) => ({ id: `bill-${index}`, number: `ACME-00${24 - index}`, date: day(offset), amount: 1404, currency: "usd", status: "paid" })),
  };
  const priceOf = (id) => samplePlans.flatMap((plan) => plan.prices.map((price) => ({ plan, price }))).find(({ price }) => price.id === id);
  const answer = async (value) => {
    await new Promise((done) => setTimeout(done, 350));
    return structuredClone(value);
  };
  return {
    load: () => answer(state),
    quote(id) {
      const next = priceOf(id).price;
      const now = state.current ? priceOf(state.current.priceId).price.amount : 0;
      return answer({ today: next.amount - Math.round(now * 0.6), currency: "usd", quoteId: "sample" });
    },
    async choosePlan(id) {
      const { plan, price } = priceOf(id);
      state.current = { planId: plan.id, priceId: id, status: "active", renewsOn: day(price.interval === "year" ? 365 : 30), isEnding: false };
      return answer({ clientSecret: null });
    },
    async cancelPlan() {
      state.current.isEnding = true;
      return answer();
    },
    async keepPlan() {
      state.current.isEnding = false;
      return answer();
    },
    startCard: () => answer({ clientSecret: "" }),
    async setDefaultCard(id) {
      for (const card of state.cards) card.isDefault = card.id === id;
      return answer();
    },
    async removeCard(id) {
      state.cards = state.cards.filter((card) => card.id !== id);
      return answer();
    },
    addSampleCard() {
      const id = `card-${Date.now()}`;
      state.cards.push({ id, brand: "visa", last4: "4242", month: 11, year: 2030, isDefault: false });
      return answer(id);
    },
    bill(id) {
      const bill = state.bills.find((one) => one.id === id);
      return answer({
        ...bill,
        dueOn: null,
        paidOn: bill.date,
        from: { name: "Acme", lines: ["1 Example Street", "10001 New York", "United States"] },
        to: { name: "Dana Levi", lines: ["dana@example.com", "2 Sample Road", "94103 San Francisco"] },
        lines: [{ name: "Pro, one month", quantity: 1, amount: 1200 }],
        subtotal: 1200,
        discount: 0,
        tax: 204,
        paidWith: { brand: "visa", last4: "1881" },
      });
    },
    payBill: () => answer({ clientSecret: null }),
    startCheckout: () => answer({ clientSecret: "", publishableKey: "", countries: [] }),
    order: () => answer({ status: "paid", total: 0, currency: "usd" }),
  };
}

// The real card fields of Stripe, in its test mode, so what you see here is what people get. Nothing is charged, and real cards
// are refused. The key is the public example from the documentation of Stripe. Use your own with ?key=pk_test_...
const givenKey = new URLSearchParams(location.search).get("key") ?? "";
const testKey = givenKey.startsWith("pk_test_") ? givenKey : "pk_test_TYooMQauvdEDq54NiTphI7jx";

async function openTestForm(host, kind, { cards = [], logos = {}, title = "" } = {}) {
  if (location.protocol === "file:") throw new Error("The card fields need a local server. Run npm run examples.");
  const stripe = await loadStripe(testKey);
  const elements = stripe.elements({ ...kind, currency: "usd", allowedPaymentMethodTypes: ["card"], ...stripeLook(host) });
  const change = () => elements.update({ appearance: stripeLook(host).appearance });
  const dark = matchMedia("(prefers-color-scheme: dark)");
  dark.addEventListener("change", change);
  let element = null;
  const create = () => (element = elements.create("payment", cardFields));
  const chosenCard = await mountPayment(host, { cards, logos, title, create });
  if (!cards.length) {
    const hint = document.createElement("p");
    hint.className = "group-note";
    hint.textContent = "Test card: 4242 4242 4242 4242";
    host.append(hint);
  }
  return {
    async check() {
      if (chosenCard()) return;
      const { error } = await elements.submit();
      if (error) throw new Error(error.message);
    },
    close() {
      dark.removeEventListener("change", change);
      element?.destroy();
      host.replaceChildren();
    },
  };
}
const cardFields = { layout: "tabs", terms: { card: "never" }, wallets: { link: "never" } };

const sampleCardForm = (source) => async (host) => {
  const { check, close } = await openTestForm(host, { mode: "setup" });
  return {
    async confirm() {
      await check();
      return source.addSampleCard();
    },
    close,
  };
};

const samplePerson = {
  name: "Dana Levi",
  address: { line1: "2 Sample Road", city: "San Francisco", state: "CA", postal_code: "94103", country: "US" },
};
const sampleCheckout = (source, logos, total) => async (host, _lines, onTotal) => {
  const amount = total();
  onTotal(formatMoney(amount, "usd"));
  const { cards } = await source.load();
  const { check, close } = await openTestForm(host, { mode: "payment", amount }, { cards, logos, title: "Pay with" });
  return {
    email: "dana@example.com",
    countries: ["US", "CA", "GB", "FR", "DE", "IL"],
    async pay() {
      await check();
      return "paid";
    },
    close,
  };
};
