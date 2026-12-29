/*! Plans, cards, invoices and a cart. It needs starter.js. The payments run on the site's own server, see references/billing.md.
connectBilling(address)          talks to server/stripe.ts
createPlans(element, options)    the pricing cards, on the public page
createBilling(dialog, options)   the billing screens inside the account sheet
createCart(dialog, options)      the cart sheet, and every button with data-add
loadStripe, stripeLook, mountFields   for another Stripe form of your own, in the same look */
import { createCart } from "../shop/cart.ts";
import { createBilling } from "./billing.ts";
import { formatMoney } from "./money.ts";
import { mountFields, mountPayment, stripeLook } from "./pay-fields.ts";
import { createPlans } from "./plans.ts";
import { connectBilling } from "./source.ts";
import { loadStripe } from "./stripe-form.ts";

Object.assign(window, {
  connectBilling,
  createBilling,
  createCart,
  createPlans,
  formatMoney,
  loadStripe,
  mountFields,
  mountPayment,
  stripeLook,
});
