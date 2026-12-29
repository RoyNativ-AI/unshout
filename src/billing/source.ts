import type { BillingSource, ShopSource } from "./types.ts";

export class SourceError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

// Talks to the handler in server/stripe.ts, for example connectBilling("/api/billing")
export function connectBilling(address: string): BillingSource & ShopSource {
  // When an answer never arrived, the same request keeps its key, so trying again never charges twice
  const keys = new Map<string, string>();

  async function send<T>(name: string, body?: unknown): Promise<T> {
    const text = body === undefined ? undefined : JSON.stringify(body);
    const id = `${name} ${text}`;
    const key = keys.get(id) ?? crypto.randomUUID();
    if (text) keys.set(id, key);
    const response = await fetch(`${address}/${name}`, {
      method: text ? "POST" : "GET",
      headers: text ? { "content-type": "application/json", "idempotency-key": key } : {},
      body: text,
      signal: AbortSignal.timeout(30_000),
    }).catch(() => {
      throw new SourceError("offline", "No connection. Check it and try again.");
    });
    const answer = await response.json().catch(() => null);
    if (response.status < 500) keys.delete(id);
    if (!response.ok || !answer) throw new SourceError(answer?.code ?? "unavailable", answer?.title ?? "Something went wrong. Try again.");
    return answer;
  }

  return {
    load: () => send("state"),
    quote: (priceId) => send("quote", { priceId }),
    choosePlan: (priceId, quoteId) => send("choose-plan", { priceId, quoteId }),
    cancelPlan: () => send("cancel-plan", {}),
    keepPlan: () => send("keep-plan", {}),
    startCard: () => send("start-card", {}),
    setDefaultCard: (cardId) => send("set-default-card", { cardId }),
    removeCard: (cardId) => send("remove-card", { cardId }),
    bill: (billId) => send(`bill?id=${encodeURIComponent(billId)}`),
    payBill: (billId) => send("pay-bill", { billId }),
    startCheckout: (lines) => send("start-checkout", { lines }),
    order: (sessionId) => send(`order?id=${encodeURIComponent(sessionId)}`),
  };
}
