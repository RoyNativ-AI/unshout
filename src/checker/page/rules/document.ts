import type { Page } from "../../types.ts";

export function checkLogo({ visible, add }: Page) {
  if (document.documentElement.dir === "rtl" || document.body.dir === "rtl") {
    add("error", "A10", document.body, "The whole page is set to right-to-left. Set the direction on text blocks only");
  }
  const logo = visible.find((element) =>
    element.matches("header [class*='logo' i], header img[alt*='logo' i], nav [class*='logo' i], [data-logo], header a[href='/']"),
  );
  if (!logo) return;
  const box = logo.getBoundingClientRect();
  if (box.left > innerWidth / 2) add("error", "A10", logo, "The logo sits on the right side of the header");
}

export function checkLinkPreview({ add }: Page) {
  const root = document.documentElement;
  const content = (name: string) =>
    document.querySelector<HTMLMetaElement>(`meta[property="${name}"], meta[name="${name}"]`)?.content.trim();
  if (/noindex/i.test(content("robots") ?? "")) return;
  const missing = ["description", "og:title", "og:description", "og:url", "og:image"].filter((name) => !content(name));
  if (missing.length) add("error", "A26", root, `A shared link has no full preview, missing: ${missing.join(", ")}`);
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
