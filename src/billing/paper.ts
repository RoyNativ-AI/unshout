import { make } from "../data/make.ts";
import { formatDay, formatMoney } from "./money.ts";
import type { BillDetails, Party } from "./types.ts";

const party = (title: string, { name, lines }: Party) =>
  make("div", {}, make("h2", {}, title), make("p", {}, name), ...lines.map((line) => make("p", {}, line)));

// One page in the look of the product. The browser saves it as a PDF, so no document with another design is sent.
export function savePaper(kind: "Invoice" | "Receipt", bill: BillDetails, nameOf: (brand: string) => string) {
  const money = (amount: number) => formatMoney(amount, bill.currency);
  const row = (name: string, value: string) => make("div", {}, make("dt", {}, name), make("dd", {}, value));
  const isReceipt = kind === "Receipt";
  const paid = bill.status === "paid" ? bill.amount : 0;
  const paper = make(
    "article",
    { className: "paper" },
    make("header", {}, make("strong", {}, bill.from.name), make("h1", {}, kind)),
    make(
      "dl",
      {},
      row("Number", bill.number),
      row("Date", formatDay(bill.date)),
      ...(isReceipt && bill.paidOn ? [row("Paid on", formatDay(bill.paidOn))] : []),
      ...(!isReceipt && bill.dueOn ? [row("Due", formatDay(bill.dueOn))] : []),
      ...(isReceipt && bill.paidWith ? [row("Paid with", `${nameOf(bill.paidWith.brand)} ${bill.paidWith.last4}`)] : []),
    ),
    make("div", { className: "paper-parties" }, party("From", bill.from), party("To", bill.to)),
    make(
      "table",
      {},
      make("thead", {}, make("tr", {}, make("th", {}, "Item"), make("th", {}, "Quantity"), make("th", {}, "Amount"))),
      make(
        "tbody",
        {},
        ...bill.lines.map(({ name, quantity, amount }) =>
          make("tr", {}, make("td", {}, name), make("td", {}, String(quantity)), make("td", {}, money(amount))),
        ),
      ),
    ),
    make(
      "dl",
      { className: "paper-total" },
      row("Subtotal", money(bill.subtotal)),
      ...(bill.discount ? [row("Discount", `-${money(bill.discount)}`)] : []),
      ...(bill.tax ? [row("Tax", money(bill.tax))] : []),
      row("Total", money(bill.amount)),
      row(isReceipt ? "Paid" : "Left to pay", money(isReceipt ? paid : bill.amount - paid)),
    ),
  );
  const title = document.title;
  document.title = `${kind} ${bill.number}`; // the name of the saved file
  document.body.append(paper);
  addEventListener(
    "afterprint",
    () => {
      paper.remove();
      document.title = title;
    },
    { once: true },
  );
  print();
}
