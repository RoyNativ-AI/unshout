import { make } from "../data/make.ts";
import { icon } from "../shared/icons.ts";
import { approve, openCardForm } from "./card-form.ts";
import { brandName, cardName, cardPicker, cardPicture } from "./card-picker.ts";
import { formatDay, formatMoney } from "./money.ts";
import type { BillingScreensOptions, CardForm } from "./options.ts";
import { savePaper } from "./paper.ts";
import { button, fact, group, link, note, problemLine, rows, run, screen } from "./parts.ts";
import { createPlans, priceText } from "./plans.ts";
import type { Bill, BillingState, Card, Plan, Price, Quote } from "./types.ts";

const SHOWN_BILLS = 3;
const defaultFirst = (cards: Card[]) => [...cards].sort((one, other) => Number(other.isDefault) - Number(one.isDefault));
const BILL_STATUS: Record<Bill["status"], string> = { paid: "Paid", open: "Not paid", void: "Canceled", failed: "Not paid" };

// Adds the billing screens to a sheet that already exists, such as the account. A row with data-go="billing" opens them.
export function createBilling(dialog: HTMLDialogElement, options: BillingScreensOptions) {
  const { source, logos = {}, cardForm = openCardForm } = options;
  const toBilling = { name: "billing", icon: "back", label: "Back to billing" } as const;
  const screens = {
    billing: screen("billing", "Billing", options.back ? { name: options.back, icon: "back", label: "Back" } : null),
    plans: screen("plans", "Plans", toBilling),
    confirm: screen("confirm-plan", "Your new plan", { name: "plans", icon: "back", label: "Back to plans" }),
    cancel: screen("cancel-plan", "Cancel plan", { name: "plans", icon: "back", label: "Back to plans" }),
    addCard: screen("add-card", "Add card", toBilling),
    card: screen("card", "Card", toBilling),
    bills: screen("bills", "Invoices", toBilling),
    bill: screen("bill", "Invoice", toBilling),
  };
  dialog.append(...Object.values(screens).map(({ element }) => element));
  const go = (name: string, isBack = false) => dialog.dispatchEvent(new CustomEvent("go", { detail: { name, isBack } }));

  let state: BillingState;
  let openForm: CardForm | null = null;
  let afterCard: (() => void) | null = null; // adding a card in the middle of choosing a plan leads back to it
  let latest = 0; // an answer that arrives after a newer request is dropped

  const refresh = async () => {
    state = await source.load();
    drawBilling();
    drawPlans();
    options.onChange?.(state);
  };

  function start() {
    const waiting = () => make("li", { className: "row-waiting", "aria-hidden": "true" }, make("span", {}), make("span", {}));
    screens.billing.fill(
      make("p", { className: "group-note", role: "status" }, "Loading"),
      rows(waiting(), waiting()),
      rows(waiting(), waiting(), waiting()),
    );
    refresh().catch((error: Error) => {
      const problem = problemLine();
      problem.textContent = error.message;
      screens.billing.fill(group("", problem, button("Try again", start)));
    });
  }

  const billRow = (bill: Bill) => {
    const value = bill.status === "paid" ? formatMoney(bill.amount, bill.currency) : BILL_STATUS[bill.status];
    return link(icon("bill"), formatDay(bill.date), value, "bill", () => showBill(bill.id));
  };
  const planOf = (id?: string) => state.plans.find((plan) => (id ? plan.id === id : !plan.prices.length));

  function drawBilling() {
    const { current, cards, bills } = state;
    const plan = planOf(current?.planId);
    const price = plan?.prices.find(({ id }) => id === current?.priceId);
    const unpaid = current?.status === "past_due" ? bills.find(({ status }) => status === "open") : null;
    const problem = problemLine();
    const about = note();
    if (current?.isEnding) about.textContent = `Ends on ${formatDay(current.renewsOn)}`;
    else if (current)
      about.textContent = `${current.status === "trialing" ? "First payment" : "Next payment"} on ${formatDay(current.renewsOn)}`;
    if (unpaid) problem.textContent = "The last payment did not go through";
    const keep = button("Keep plan", (element) => run(element, "Saving", problem, () => source.keepPlan().then(refresh)));
    const pay =
      unpaid &&
      button(`Pay ${formatMoney(unpaid.amount, unpaid.currency)}`, (element) => payBill(element, problem, unpaid.id), "button-main");
    screens.billing.fill(
      group(
        "",
        rows(link(icon("plan"), plan?.name ?? "No plan", price ? priceText(price) : "", "plans")),
        ...(unpaid || !current ? [] : [about]),
        problem,
        ...(pay ? [pay] : current?.isEnding ? [keep] : []),
      ),
      group(
        "Cards",
        rows(
          ...cards.map((card) =>
            link(cardPicture(card.brand, logos), cardName(card), card.isDefault ? "Default" : "", "card", () => drawCard(card)),
          ),
          link(icon("plus"), "Add card", "", "add-card", () => showCardForm()),
        ),
      ),
      ...(bills.length
        ? [
            group(
              "Invoices",
              rows(
                ...bills.slice(0, SHOWN_BILLS).map(billRow),
                ...(bills.length > SHOWN_BILLS ? [link(icon("bill"), "All invoices", String(bills.length), "bills")] : []),
              ),
            ),
          ]
        : []),
    );
    screens.bills.fill(rows(...bills.map(billRow)));
  }

  function drawPlans() {
    const root = make("div", { className: "plans-area" });
    createPlans(root, {
      plans: state.plans,
      current: state.current,
      onChoose: (plan, price) => (price ? showConfirm(plan, price) : showCancel()),
    });
    const canCancel = state.current && !state.current.isEnding && planOf() === undefined;
    screens.plans.fill(root, ...(canCancel ? [button("Cancel plan", showCancel)] : []));
  }

  function showCancel() {
    if (!state.current) return;
    const problem = problemLine();
    const name = planOf(state.current.planId)?.name ?? "the plan";
    screens.cancel.fill(
      make(
        "p",
        { className: "screen-question" },
        `You keep ${name} until ${formatDay(state.current.renewsOn)}, and you are not charged again.`,
      ),
      make(
        "div",
        { className: "screen-actions" },
        button(`Keep ${name}`, () => go("billing", true)),
        button(
          "Cancel plan",
          (element) =>
            run(element, "Canceling", problem, () =>
              source
                .cancelPlan()
                .then(refresh)
                .then(() => go("billing", true)),
            ),
          "button-danger",
        ),
        problem,
      ),
    );
    go("cancel-plan");
  }

  function aboutQuote(quote?: Quote) {
    if (!quote || !state.current) return "";
    if (quote.today < 0) return `${formatMoney(-quote.today, quote.currency)} is left for your next payments`;
    return "The days you did not use are taken off";
  }

  function showConfirm(plan: Plan, price: Price) {
    const request = ++latest;
    const addCard = () => {
      showCardForm(() => showConfirm(plan, price));
      go("add-card");
    };
    const card = state.cards.find(({ isDefault }) => isDefault);
    if (!card) return addCard();
    let chosen = card.id;
    const picker = cardPicker(defaultFirst(state.cards), chosen, logos, (cardId) => {
      if (!cardId) return addCard();
      chosen = cardId;
    });
    const problem = problemLine();
    const draw = (quote?: Quote) => {
      const today = quote && formatMoney(Math.max(0, quote.today), quote.currency);
      const pay = button(
        quote?.today && quote.today > 0 ? `Pay ${today}` : `Change to ${plan.name}`,
        (element) => {
          if (!quote) return;
          run(element, "Paying", problem, async () => {
            if (chosen !== card.id) await source.setDefaultCard(chosen);
            const { clientSecret } = await source.choosePlan(price.id, quote.quoteId);
            await approve(clientSecret, state.publishableKey);
            await refresh();
            go("billing", true);
          });
        },
        "button-main",
      );
      pay.disabled = !quote;
      screens.confirm.fill(
        group(
          "",
          rows(fact("Plan", plan.name), fact("Price", priceText(price)), fact("Today", today ?? "Counting")),
          note(aboutQuote(quote)),
        ),
        picker,
        make("div", { className: "screen-actions" }, pay, problem),
      );
    };
    draw();
    go("confirm-plan");
    source.quote(price.id).then(
      (quote) => request === latest && draw(quote),
      (error: Error) => {
        problem.textContent = error.message;
      },
    );
  }

  function closeForm() {
    openForm?.close();
    openForm = null;
  }

  function showCardForm(next: (() => void) | null = null) {
    closeForm();
    afterCard = next;
    const request = ++latest;
    const host = make("div", { className: "pay-fields" });
    const status = make("p", { className: "group-note", role: "status" }, "Loading");
    const problem = problemLine();
    const save = button(
      "Save card",
      (element) =>
        run(element, "Saving", problem, async () => {
          if (!openForm) return;
          const cardId = await openForm.confirm();
          if (!state.cards.length || afterCard) await source.setDefaultCard(cardId);
          await refresh();
          closeForm();
          if (afterCard) afterCard();
          else go("billing", true);
        }),
      "button-main",
    );
    save.disabled = true;
    screens.addCard.fill(
      status,
      host,
      make("div", { className: "screen-actions" }, save, problem),
      make(
        "p",
        { className: "screen-terms quiet" },
        `${options.seller} saves this card for your next payments, and charges it for your plan until you cancel.`,
      ),
    );
    source
      .startCard()
      .then(async ({ clientSecret }) => {
        const form = await cardForm(host, clientSecret, state.publishableKey);
        if (request !== latest || !host.isConnected) return form.close();
        openForm = form;
        status.remove();
        save.disabled = false;
      })
      .catch((error: Error) => {
        status.textContent = "";
        problem.textContent = error.message;
      });
  }

  function drawCard(card: Card) {
    const problem = problemLine();
    const isNeeded = card.isDefault && state.current !== null && !state.current.isEnding;
    const act = (element: HTMLButtonElement, busy: string, task: (id: string) => Promise<void>) =>
      run(element, busy, problem, () =>
        task(card.id)
          .then(refresh)
          .then(() => go("billing", true)),
      );
    screens.card.fill(
      group(
        "",
        rows(fact("Card", cardName(card)), fact("Expires", `${String(card.month).padStart(2, "0")}/${String(card.year).slice(-2)}`)),
        note(isNeeded ? "This card pays for your plan. To remove it, make another card the default." : ""),
      ),
      ...(isNeeded
        ? []
        : [
            make(
              "div",
              { className: "screen-actions" },
              ...(card.isDefault ? [] : [button("Make default", (element) => act(element, "Saving", source.setDefaultCard))]),
              button("Remove card", (element) => act(element, "Removing", source.removeCard), "button-danger"),
              problem,
            ),
          ]),
    );
  }

  const payBill = (element: HTMLButtonElement, problem: HTMLElement, billId: string) =>
    run(element, "Paying", problem, async () => {
      const { clientSecret } = await source.payBill(billId);
      await approve(clientSecret, state.publishableKey);
      await refresh();
      go("billing", true);
    });

  function showBill(billId: string) {
    const request = ++latest;
    screens.bill.fill(make("p", { className: "group-note", role: "status" }, "Loading"));
    source.bill(billId).then(
      (bill) => {
        if (request !== latest) return;
        const money = (amount: number) => formatMoney(amount, bill.currency);
        const problem = problemLine();
        screens.bill.fill(
          make(
            "div",
            { className: "bill-total" },
            make("strong", {}, money(bill.amount)),
            make("span", { className: "quiet" }, bill.paidOn ? `Paid on ${formatDay(bill.paidOn)}` : BILL_STATUS[bill.status]),
          ),
          rows(
            ...bill.lines.map(({ name, amount }) => fact(name, money(amount))),
            ...(bill.discount ? [fact("Discount", `-${money(bill.discount)}`)] : []),
            ...(bill.tax ? [fact("Tax", money(bill.tax))] : []),
          ),
          rows(
            fact("Number", bill.number),
            fact("Date", formatDay(bill.date)),
            ...(bill.paidWith ? [fact("Card", cardName(bill.paidWith))] : []),
          ),
          make(
            "div",
            { className: "screen-actions" },
            ...(bill.status === "open"
              ? [button(`Pay ${money(bill.amount)}`, (element) => payBill(element, problem, bill.id), "button-main")]
              : []),
            button("Save invoice", () => savePaper("Invoice", bill, brandName)),
            ...(bill.status === "paid" ? [button("Save receipt", () => savePaper("Receipt", bill, brandName))] : []),
            problem,
          ),
        );
      },
      (error: Error) => {
        const problem = problemLine();
        problem.textContent = error.message;
        screens.bill.fill(problem);
      },
    );
  }

  dialog.addEventListener("screenchange", (event) => {
    if (event instanceof CustomEvent && event.detail.name !== "add-card") closeForm();
  });
  // Nothing is asked from the server until someone opens the sheet
  const startOnce = () => {
    if (!isStarted) start();
    isStarted = true;
  };
  let isStarted = false;
  dialog.addEventListener("toggle", startOnce);
  dialog.addEventListener("screenchange", (event) => {
    if (event instanceof CustomEvent && event.detail.name === "billing") startOnce();
  });
  if (dialog.open) startOnce();
  return { refresh };
}
