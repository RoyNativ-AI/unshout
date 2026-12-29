const TWO_DIGITS = new Set(["ISK", "UGX"]); // Stripe counts these in hundredths, although they have no smaller coin

export function formatMoney(amount: number, currency: string, language = document.documentElement.lang || "en") {
  const code = currency.toUpperCase();
  const format = new Intl.NumberFormat(language, { style: "currency", currency: code, trailingZeroDisplay: "stripIfInteger" });
  const digits = TWO_DIGITS.has(code) ? 2 : (format.resolvedOptions().maximumFractionDigits ?? 2);
  return format.format(amount / 10 ** digits);
}

export const formatDay = (iso: string, language = document.documentElement.lang || "en") =>
  new Date(iso).toLocaleDateString(language, { day: "numeric", month: "short", year: "numeric" });
