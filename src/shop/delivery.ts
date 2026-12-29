import type { DeliverTo } from "../billing/options.ts";
import { make } from "../data/make.ts";
import { selectRow } from "../starter/select-row.ts";
import { regionsOf } from "./regions.ts";

export type Contact = { email: string | null; deliverTo: DeliverTo | null };
type Options = { hasEmail: boolean; countries: string[]; saved?: DeliverTo };

const NO_POSTAL_CODE = new Set(["AE", "AG", "BS", "BZ", "FJ", "GH", "HK", "JM", "KE", "PA", "QA", "UG", "ZW"]);

// Who gets the order and where: connected rows in one card, like every form of the product. Only the card number belongs to Stripe.
export function deliveryForm({ hasEmail, countries, saved }: Options, onChange: (deliverTo: DeliverTo) => void) {
  const names = new Intl.DisplayNames([document.documentElement.lang || "en"], { type: "region" });
  const id = `delivery-${crypto.randomUUID()}`;
  const inputs = new Map<string, HTMLInputElement>();
  const row = (name: string, label: string, value: string, props: Record<string, unknown>) => {
    const input = make("input", { className: "input", id: `${id}-${name}`, value, required: true, ...props });
    input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
    inputs.set(name, input);
    return make("div", { className: "form-row" }, make("label", { htmlFor: input.id }, label), input);
  };
  const rows: HTMLElement[] = [];
  if (hasEmail) rows.push(row("email", "Email", "", { type: "email", autocomplete: "email", placeholder: "name@example.com" }));
  const address = saved?.address;
  let country = address && countries.includes(address.country) ? address.country : (countries[0] ?? "");
  let region = address?.state ?? "";
  if (country) {
    const stateRow = () => {
      const choices = regionsOf(country);
      if (!choices.some(({ value }) => value === region)) region = "";
      const element = selectRow({
        id: `${id}-state`,
        label: "State",
        choices,
        chosen: region,
        onChange(value) {
          region = value;
          report();
        },
      });
      element.hidden = !choices.length;
      return element;
    };
    let state = stateRow();
    const code = row("code", "Postal code", address?.postal_code ?? "", { autocomplete: "shipping postal-code" });
    const adapt = () => {
      const next = stateRow();
      state.replaceWith(next);
      state = next;
      code.hidden = NO_POSTAL_CODE.has(country);
    };
    code.hidden = NO_POSTAL_CODE.has(country);
    rows.push(
      row("name", "Name", saved?.name ?? "", { autocomplete: "shipping name" }),
      row("line1", "Address", address?.line1 ?? "", { autocomplete: "shipping street-address" }),
      row("city", "City", address?.city ?? "", { autocomplete: "shipping address-level2" }),
      state,
      code,
      countryRow(
        `${id}-country`,
        countries,
        country,
        (value) => names.of(value) ?? value,
        (value) => {
          country = value;
          adapt();
          report();
        },
      ),
    );
  }
  const problem = make("p", { className: "group-note error", role: "alert" });
  const element = make("div", { className: "group" }, make("div", { className: "form-card" }, ...rows), problem);

  const text = (name: string) => inputs.get(name)?.value.trim() ?? "";
  const shown = () => [...inputs.values()].filter((input) => !input.closest<HTMLElement>(".form-row")?.hidden);
  const deliverTo = (): DeliverTo | null =>
    country
      ? {
          name: text("name"),
          address: {
            line1: text("line1"),
            city: text("city"),
            country,
            postal_code: NO_POSTAL_CODE.has(country) ? "" : text("code"),
            ...(region ? { state: region } : {}),
          },
        }
      : null;
  const needsRegion = () => regionsOf(country).length > 0 && !region;
  const isComplete = () => !needsRegion() && shown().every((input) => input.value.trim() && input.validity.valid);
  // The price of the delivery and the tax can depend on the address, so a full one is sent before paying
  const report = () => {
    const to = deliverTo();
    if (to && isComplete()) onChange(to);
  };
  element.addEventListener("change", report);

  return {
    element,
    report,
    // Marks what is missing and goes to the first one
    read(): Contact | null {
      const wrong = shown().filter((input) => !input.value.trim() || !input.validity.valid);
      for (const input of wrong) input.setAttribute("aria-invalid", "true");
      const [first] = wrong;
      if (!first && needsRegion()) {
        problem.textContent = "Choose a state";
        element.querySelector<HTMLElement>(`[aria-labelledby^="${id}-state"]`)?.focus();
        return null;
      }
      problem.textContent = !first ? "" : first.value.trim() ? "Check the email address" : "Fill in the marked rows";
      first?.focus();
      return first ? null : { email: hasEmail ? text("email") : null, deliverTo: deliverTo() };
    },
  };
}

function countryRow(id: string, countries: string[], chosen: string, nameOf: (code: string) => string, onChange: (code: string) => void) {
  if (countries.length === 1)
    return make("div", { className: "form-row" }, make("span", { className: "label" }, "Country"), make("span", {}, nameOf(chosen)));
  const choices = countries.map((code) => ({ value: code, label: nameOf(code), icon: code }));
  choices.sort((one, other) => one.label.localeCompare(other.label));
  return selectRow({ id, label: "Country", choices, chosen, onChange });
}
