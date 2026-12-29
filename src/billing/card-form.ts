import type { OpenCardForm } from "./options.ts";
import { mountFields, PAY_FIELDS, stripeLook } from "./pay-fields.ts";
import { loadStripe, onThemeChange } from "./stripe-form.ts";

export const openCardForm: OpenCardForm = async (host, clientSecret, publishableKey) => {
  const stripe = await loadStripe(publishableKey);
  const elements = stripe.elements({ clientSecret, ...stripeLook(host) });
  const fields = elements.create("payment", PAY_FIELDS);
  const stop = onThemeChange(host, (appearance) => elements.update({ appearance }));
  await mountFields(host, fields);
  return {
    async confirm() {
      const { error, setupIntent } = await stripe.confirmSetup({
        elements,
        redirect: "if_required",
        // People agreed to it in the sentence under the button, so the card is offered again at checkout
        confirmParams: { return_url: location.href, payment_method_data: { allow_redisplay: "always" } },
      });
      if (error) throw new Error(error.message);
      const card = setupIntent.payment_method;
      if (!card) throw new Error("The card was not saved. Try again.");
      return typeof card === "string" ? card : card.id;
    },
    close() {
      stop();
      fields.destroy();
    },
  };
};

// The bank opens its own window here, and only when it asks for one
export async function approve(clientSecret: string | null, publishableKey: string) {
  if (!clientSecret) return;
  const stripe = await loadStripe(publishableKey);
  const { error } = await stripe.handleNextAction({ clientSecret });
  if (error) throw new Error(error.message);
}
