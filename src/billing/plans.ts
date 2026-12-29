import { make } from "../data/make.ts";
import { icon } from "../shared/icons.ts";
import { formatMoney } from "./money.ts";
import type { PlansOptions } from "./options.ts";
import { button } from "./parts.ts";
import type { Interval, Plan, Price } from "./types.ts";

const NAMES: Record<Interval, string> = { month: "Monthly", year: "Yearly" };
export const priceText = ({ amount, currency, interval }: Price) => `${formatMoney(amount, currency)} a ${interval}`;

// On the public page every plan is a full card. Inside the account it is a short list, and the chosen plan opens.
export function createPlans(root: HTMLElement, { plans, current, onChoose }: PlansOptions) {
  const intervals = (["month", "year"] as const).filter((interval) =>
    plans.some(({ prices }) => prices.some((price) => price.interval === interval)),
  );
  const priceOf = (plan: Plan, interval: Interval) => plan.prices.find((price) => price.interval === interval) ?? plan.prices[0] ?? null;
  const currency = plans.flatMap(({ prices }) => prices)[0]?.currency ?? "usd";
  const present = plans.findIndex(({ id, prices }) => (current ? id === current.planId : !prices.length));
  const next = plans[present + 1] ?? null; // the one step that is worth pointing at
  const isPublic = current === undefined;
  const list = make("div", isPublic ? { className: "plans" } : { className: "plan-list", role: "radiogroup", ariaLabel: "Plan" });
  const group = `plan-${crypto.randomUUID()}`;
  let opened = plans[present]?.id ?? plans[0]?.id;

  const money = (price: Price | null) => formatMoney(price?.amount ?? 0, price?.currency ?? currency);
  const about = (plan: Plan, price: Price | null) =>
    price?.interval === "year" ? `${formatMoney(Math.round(price.amount / 12), price.currency)} a month, paid once a year` : plan.note;
  const features = (names: string[]) => make("ul", {}, ...names.map((name) => make("li", {}, icon("check", 20), make("span", {}, name))));
  const details = ({ features: names, highlight }: Plan) => [
    features(names),
    ...(highlight ? [make("div", { className: "plan-highlight" }, make("strong", {}, highlight.title), features(highlight.features))] : []),
  ];
  const choose = (plan: Plan, price: Price | null, label: string) =>
    button(label, () => onChoose(plan, price), plan === next ? "button-main" : "");

  function drawCard(plan: Plan, interval: Interval) {
    const price = priceOf(plan, interval);
    return make(
      "article",
      { className: plan === next ? "plan plan-next" : "plan" },
      make("h3", {}, plan.name),
      make("p", { className: "plan-price" }, money(price), make("span", {}, `/${price?.interval ?? interval}`)),
      make("p", { className: "plan-note quiet" }, about(plan, price)),
      make("div", { className: "plan-details" }, ...details(plan)),
      choose(plan, price, price ? `Start with ${plan.name}` : "Start free"),
    );
  }

  function drawRow(plan: Plan, interval: Interval) {
    const price = priceOf(plan, interval);
    const isCurrent = current ? price?.id === current.priceId : !price;
    const isSamePlan = plan.id === current?.planId;
    const pick = make("input", { type: "radio", name: group, value: plan.id, checked: plan.id === opened });
    pick.addEventListener("change", () => {
      opened = plan.id;
    });
    return make(
      "div",
      { className: "plan-row" },
      make(
        "label",
        {},
        pick,
        make("span", { className: "plan-name" }, plan.name),
        make("span", { className: "plan-cost" }, money(price), ...(price ? [make("span", {}, `/${price.interval}`)] : [])),
        make("span", { className: "plan-note quiet" }, plan.note),
      ),
      make(
        "div",
        { className: "plan-more" },
        make(
          "div",
          {},
          ...details(plan),
          isCurrent
            ? make("p", { className: "plan-current" }, icon("check", 20), "Your plan")
            : choose(plan, price, isSamePlan && price ? `Pay by the ${price.interval}` : `Choose ${plan.name}`),
        ),
      ),
    );
  }

  const show = (interval: Interval) =>
    list.replaceChildren(...plans.map((plan) => (isPublic ? drawCard(plan, interval) : drawRow(plan, interval))));

  const first = plans.flatMap(({ prices }) => prices).find(({ id }) => id === current?.priceId)?.interval ?? intervals[0] ?? "month";
  const name = `interval-${crypto.randomUUID()}`;
  const saving = savingOf(plans);
  const segments = make(
    "fieldset",
    { className: "segments" },
    make("legend", {}, "How often to pay"),
    ...intervals.map((interval) => {
      const input = make("input", { type: "radio", name, value: interval, checked: interval === first });
      input.addEventListener("change", () => show(interval));
      return make(
        "label",
        {},
        input,
        make("span", {}, NAMES[interval]),
        ...(interval === "year" && saving ? [make("span", { className: "segment-note" }, saving)] : []),
      );
    }),
  );
  root.replaceChildren(...(intervals.length > 1 ? [segments] : []), list);
  show(first);
}

function savingOf(plans: Plan[]) {
  const shares = plans.flatMap(({ prices }) => {
    const [month, year] = [prices.find(({ interval }) => interval === "month"), prices.find(({ interval }) => interval === "year")];
    return month?.amount && year ? [Math.floor((1 - year.amount / (month.amount * 12)) * 100)] : [];
  });
  const most = Math.max(0, ...shares);
  if (!most) return "";
  return shares.every((share) => share === most) ? `Save ${most}%` : `Save up to ${most}%`;
}
