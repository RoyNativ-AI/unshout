# Billing and shop

Only when the product takes payments. The rules are A49 and A50 in [core.md](core.md). The screens are ready, and Stripe works behind them. Another payment company works too: write an object with the same functions as `BillingSource` in `billing.d.ts`.

## What to copy

| File | Where it goes |
| --- | --- |
| `assets/billing.css`, `assets/billing.js`, and `billing.d.ts` for TypeScript | Next to the starter files, which they need |
| `assets/server/stripe.ts`, `assets/server/types.ts` | The server. Needs `npm install stripe` |

In React or Vue, keep the server files as they are and rebuild the screens as components with the same steps and words. `connectBilling` works from any of them, and `loadStripe`, `stripeLook` and `mountFields` give any other Stripe form the same look.

## 1. The server

The handler takes a standard `Request` and gives a `Response`. In Next.js:

```ts
// app/api/billing/[action]/route.ts
import Stripe from "stripe";
import { createBillingHandler } from "@/server/billing/stripe";

const need = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing`);
  return value;
};

const handler = createBillingHandler({
  stripe: new Stripe(need("STRIPE_SECRET_KEY")),
  publishableKey: need("STRIPE_PUBLISHABLE_KEY"),
  webhookSecret: need("STRIPE_WEBHOOK_SECRET"),
  siteUrl: need("SITE_URL"),
  plans: ["prod_...", "prod_..."],
  seller: { name: "Acme", lines: ["1 Example Street", "New York"] },
  getCustomerId: async () => (await currentUser())?.stripeCustomerId ?? null, // your own sign in
  saveAccess: async (access) => { /* save the plan of this customer in your database */ },
});
export { handler as GET, handler as POST };
```

With Hono: `app.all("/api/billing/:action", (c) => handler(c.req.raw))`.

- `getCustomerId` reads the signed in person on the server. Never take an ID from the page.
- Create the Stripe customer once with `createCustomer(stripe, { id, email })` and save its ID with the user.
- `saveAccess` can be called twice with the same truth. Save it, do not add to it.
- `fulfillOrder` can run twice for one order. Save the session ID and skip one that exists.
- The webhook address must not be behind the sign in.

## 2. The screens

```html
<link rel="stylesheet" href="billing.css">
<script defer src="billing.js"></script>
```

```js
const source = connectBilling("/api/billing");
createPlans(document.querySelector("#plans"), { plans, onChoose }); // the public pricing page
createBilling(document.querySelector("#settings"), { source, seller: "Acme", back: "settings", logos }); // inside the settings sheet
createCart(document.querySelector("#cart"), { source, shippingNote: "Delivery is free" }); // a shop
```

For a tinted box inside a plan, pass `highlights: { "prod_...": { title, features } }` to the handler.

`createCart` also takes `logos` for the saved cards and `deliverTo` with the last address of the person. Cards that were saved before this setup show at checkout only when their `allow_redisplay` in Stripe is `always`, which needs the agreement of the person.

A row with `data-go="billing"` opens billing. A button with `data-add` and the product as JSON adds to the cart. The markup is in `examples/settings.html`, `examples/pricing.html` and `examples/shop.html` of the repository. Their sample source holds invented data, never ship it. The card fields there are the real ones in test mode, and need a local server: `npm run examples` in the repository.

## 3. Stripe

1. Work in a [sandbox](https://docs.stripe.com/sandboxes), not with live keys.
2. Create a product for each plan, with a monthly and a yearly price. The description is the line under the name, and the marketing features are the list.
3. Create a [key with only the needed permissions](https://docs.stripe.com/keys). Write: customers, subscriptions, invoices, payment methods, setup intents, checkout sessions. Read: products, prices, payment intents, charges. If one is missing, the error in the sandbox names it.
4. Add a webhook to `/api/billing/webhook`. It is required, since a renewal or a failed payment happens when nobody is on the site. Events: `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`, `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`, `charge.dispute.created`, `radar.early_fraud_warning.created`.
5. Turn off Stripe's own emails to customers in the Dashboard, and send yours.
6. Set the name on the bank statement to the name of the product.

Turn on `collectsTax` only after Stripe Tax has an active registration where the customers are. Without one, nothing is collected and nobody tells you. Ask an accountant what an invoice must show in the seller's country.

| Name | Secret |
| --- | --- |
| `STRIPE_SECRET_KEY` | Yes, server only |
| `STRIPE_WEBHOOK_SECRET` | Yes, server only |
| `STRIPE_PUBLISHABLE_KEY` | No |
| `SITE_URL` | No |

## What people can still see

The card fields are small frames from Stripe that wear the look of the product, so card numbers never reach your server. A bank may open its own approval window. Tell the user about both.

## Before going live

In the sandbox: subscribe, change the plan, pay with a [card that needs approval](https://docs.stripe.com/testing), pay with a declined card, cancel, keep, remove a card, and print an invoice. Then look at every step on a phone and in dark mode.
