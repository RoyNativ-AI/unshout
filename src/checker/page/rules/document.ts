import type { Page } from "../../types.ts";
import { toRgba } from "../color.ts";
import { isLanding, isVisible } from "../dom.ts";

// A public site that exists in Hebrew alone. A product in several languages keeps its places (A10).
function isHebrewSite() {
  if (!isLanding() || document.querySelector("link[hreflang], a[hreflang], [data-language], select[name*='lang' i]")) return false;
  const letters = document.body.innerText.match(/\p{L}/gu) ?? [];
  return letters.filter((letter) => /\p{Script=Hebrew}/u.test(letter)).length > letters.length * 0.7;
}

// On a computer the main action of a landing page is always in reach, at the end of its header
export function checkHeaderAction({ isPhone, add }: Page) {
  if (isPhone || innerWidth < 1200 || !isLanding()) return;
  const header = document.querySelector("header");
  if (!header || !isVisible(header)) return;
  const isFilled = (element: Element) => isVisible(element) && toRgba(getComputedStyle(element).backgroundColor)[3] > 0.5;
  if (![...header.querySelectorAll("a, button")].some(isFilled))
    add("warning", "A76", header, "The header has no main button, so its end is empty and the action is far away");
}

export function checkLogo({ visible, add }: Page) {
  const isRight = (element: Element) => element.getBoundingClientRect().left > innerWidth / 2;
  const isHebrew = isHebrewSite();
  if (!isHebrew && (document.documentElement.dir === "rtl" || document.body.dir === "rtl")) {
    add("error", "A10", document.body, "The whole page is set to right-to-left. Set the direction on text blocks only");
  }
  const logo = visible.find((element) =>
    element.matches("header [class*='logo' i], header img[alt*='logo' i], nav [class*='logo' i], [data-logo], header a[href='/']"),
  );
  if (!logo) return;
  if (isHebrew && !isRight(logo)) add("warning", "A10", logo, "This site is only in Hebrew, so its logo and menu start on the right");
  if (!isHebrew && isRight(logo)) add("error", "A10", logo, "The logo sits on the right side of the header");
}

export function checkLinkPreview({ add }: Page) {
  const root = document.documentElement;
  const content = (name: string) =>
    document.querySelector<HTMLMetaElement>(`meta[property="${name}"], meta[name="${name}"]`)?.content.trim();
  if (/noindex/i.test(content("robots") ?? "")) return;
  const missing = ["description", "og:title", "og:description", "og:url", "og:image"].filter((name) => !content(name));
  // The address and the cover are known only when the site has an address
  const isDraft = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
  const isOnlyAddress = missing.every((name) => name === "og:url" || name === "og:image");
  if (missing.length)
    add(isDraft && isOnlyAddress ? "warning" : "error", "A26", root, `A shared link has no full preview, missing: ${missing.join(", ")}`);
  const image = content("og:image");
  if (image && !/^https?:\/\//i.test(image)) add("error", "A26", root, "og:image must be a full address starting with https://");
}

export function checkMotion({ visible, add }: Page) {
  let isUnknown = false;
  const readRules = (sheet: CSSStyleSheet) => {
    try {
      return [...sheet.cssRules];
    } catch {
      // Sheets from other origins cannot be read, so nothing is claimed about them. Font services hold no animations.
      if (!/fonts\.|typekit/.test(sheet.href ?? "")) isUnknown = true;
      return [];
    }
  };
  const respectsSetting = [...document.styleSheets].flatMap(readRules).some((rule) => rule.cssText.includes("prefers-reduced-motion"));
  const moving = visible.filter((element) => getComputedStyle(element).animationName !== "none");
  if (moving.length && !respectsSetting && !isUnknown) add("warning", "A25", moving[0], "Animations ignore the reduced motion setting");
}

export function checkAccess({ visible, add }: Page) {
  const zoom = document.querySelector<HTMLMetaElement>("meta[name='viewport']")?.content ?? "";
  const limit = Number(/maximum-scale\s*=\s*([\d.]+)/i.exec(zoom)?.[1] ?? Infinity);
  if (limit < 2 || /user-scalable\s*=\s*(no|0)/i.test(zoom)) add("error", "D22", document.documentElement, "Zooming is blocked");
  for (const image of visible.filter((element) => element.matches("img:not([alt])"))) add("error", "D19", image, "Image without alt text");
  type Control = HTMLElement & Partial<Pick<HTMLInputElement, "type" | "value" | "labels">>;
  for (const control of visible.filter((element): element is Control =>
    element.matches("button, a[href], input:not([type='hidden']), select, textarea"),
  )) {
    const label = [
      control.getAttribute("aria-label"),
      control.getAttribute("aria-labelledby"),
      control.title,
      control.matches("button, a") ? control.textContent : control.type === "submit" || control.type === "button" ? control.value : "",
      ...[...(control.labels ?? [])].map((element) => element.textContent),
      ...[...control.querySelectorAll<HTMLImageElement>("img[alt], svg title, [aria-label]")].map(
        (element) => element.alt || element.textContent || element.ariaLabel,
      ),
    ];
    if (!label.some((text) => text?.trim())) add("error", "D19", control, "Control without a name for screen readers");
  }
}
