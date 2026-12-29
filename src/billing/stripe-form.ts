import type { Appearance, Stripe, StripeConstructor } from "@stripe/stripe-js";

const SCRIPT = "https://js.stripe.com/endive/stripe.js"; // Stripe asks to load it from its own address, never to copy it

const loaded = new Map<string, Promise<Stripe>>();

export function loadStripe(publishableKey: string): Promise<Stripe> {
  const known = loaded.get(publishableKey);
  if (known) return known;
  const loading = new Promise<Stripe>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => {
      const { Stripe } = window as typeof window & { Stripe?: StripeConstructor };
      if (Stripe) resolve(Stripe(publishableKey));
      else reject(new Error("The card form did not load. Try again."));
    };
    script.onerror = () => {
      script.remove();
      loaded.delete(publishableKey);
      reject(new Error("The card form did not load. Try again."));
    };
    document.head.append(script);
  });
  loaded.set(publishableKey, loading);
  return loading;
}

// The fields live in frames of Stripe, so card numbers never touch the site. This gives them the look of the page.
export function readAppearance(root: HTMLElement): Appearance {
  const canvas = document.createElement("canvas").getContext("2d");
  const color = (name: string) => {
    if (!canvas) return "";
    canvas.fillStyle = getComputedStyle(root).getPropertyValue(name).trim();
    return String(canvas.fillStyle); // Stripe takes hex, and not every way CSS can write a color
  };
  const ring = `0 0 0 2px ${color("--text")}`;
  return {
    theme: "flat",
    labels: "floating",
    inputs: "condensed", // connected rows in one card, like the forms of the product
    variables: {
      colorPrimary: color("--accent"),
      colorBackground: color("--surface"),
      colorText: color("--text"),
      colorTextSecondary: color("--quiet"),
      colorTextPlaceholder: color("--quiet"),
      colorDanger: color("--danger"),
      fontFamily: getComputedStyle(root).fontFamily,
      fontSizeBase: "16px",
      borderRadius: "20px",
      gridRowSpacing: "16px",
      gridColumnSpacing: "12px",
    },
    rules: {
      ".Input": { border: "none", borderTop: `1px solid ${color("--line")}`, boxShadow: "none", padding: "10px 20px" },
      ".Input:focus": { border: `1px solid ${color("--text")}`, boxShadow: ring },
      ".Input--invalid": { border: `1px solid ${color("--danger")}`, boxShadow: "none" },
      ".Label": { color: color("--quiet") },
      ".Label--resting": { fontSize: "16px" },
      ".Label--floating": { fontSize: "13px" },
      ".Error": { fontSize: "14px" },
      ".Tab": { border: `1px solid ${color("--line")}`, boxShadow: "none" },
      ".TabIcon--selected": { fill: color("--text") },
      ".TabLabel--selected": { color: color("--text") },
      ".Tab--selected": {
        border: `1px solid ${color("--text")}`,
        boxShadow: "none",
        backgroundColor: color("--selected"),
        color: color("--text"),
      },
    },
  };
}

// Web fonts of the page, so the fields use the same one
export const readFonts = () =>
  [...document.querySelectorAll<HTMLLinkElement>("link[rel='stylesheet'][href^='https://fonts.googleapis.com']")].map(({ href }) => ({
    cssSrc: href,
  }));

export function onThemeChange(root: HTMLElement, change: (appearance: Appearance) => void) {
  const query = matchMedia("(prefers-color-scheme: dark)");
  const listener = () => change(readAppearance(root));
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
