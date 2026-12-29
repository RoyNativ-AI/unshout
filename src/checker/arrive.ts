import type { Page, Request } from "playwright-core";
import { settle } from "./settle.ts";
import type { Finding } from "./types.ts";

const LIMIT = 10_000;
const STUCK = 1_000; // a request that is open this long is not a short poll
const REPEATED = 3; // the same address again and again is a poll, and the page does not wait for it

export type Requests = { open: Map<Request, number>; last: number };

export const STILL_LOADING: Finding = {
  level: "error",
  rule: "LOAD",
  where: "html",
  message: "The page was still loading, so this result is not complete",
};

// Starts before the page does. Event streams and web sockets never end, so they are not counted.
export function watchRequests(page: Page): Requests {
  const requests: Requests = { open: new Map(), last: Date.now() };
  const times = new Map<string, number>();
  const end = (request: Request) => {
    if (requests.open.delete(request)) requests.last = Date.now();
  };
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
      requests.open.clear();
      times.clear();
    }
    if (!["fetch", "xhr"].includes(request.resourceType())) return;
    const address = `${request.method()} ${request.url().split("?")[0]} ${request.postData() ?? ""}`;
    const count = (times.get(address) ?? 0) + 1;
    times.set(address, count);
    if (count > REPEATED) return;
    requests.open.set(request, Date.now());
    requests.last = Date.now();
  });
  page.on("response", (response) => {
    if (response.headers()["content-type"]?.startsWith("text/event-stream")) end(response.request());
  });
  page.on("requestfinished", end);
  page.on("requestfailed", end);
  return requests;
}

// Runs in the page. True when a sign of loading is all there is to see beside the menu.
function isOnlyLoading() {
  const isSeen = (element: Element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const SIGN =
    "[aria-busy='true'], [role='progressbar']:not([aria-valuenow]), [class*='skeleton' i], [class*='spinner' i], [class*='shimmer' i]";
  const root = document.querySelector("main") ?? document.body;
  const words: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const parent = walker.currentNode.parentElement;
    if (parent && isSeen(parent) && !parent.closest("nav, header, footer, h1, script, style"))
      words.push(walker.currentNode.textContent?.trim() ?? "");
  }
  const text = words.join(" ").trim();
  if (/^(loading|please wait|טוען|טעינה)[\s\S]{0,30}$/i.test(text)) return true;
  return text.length < 20 && [...root.querySelectorAll(SIGN)].some(isSeen);
}

// Waits until the page rests and its data is here. Returns false when it never got there.
export async function arrive(page: Page, requests: Requests, quiet = 500) {
  const end = Date.now() + LIMIT;
  await settle(page);
  while (Date.now() < end) {
    if (!requests.open.size && Date.now() - requests.last >= quiet && !(await page.evaluate(isOnlyLoading))) {
      const { last } = requests;
      await settle(page); // what came last is drawn now
      if (requests.last === last) return true;
      continue;
    }
    await page.waitForTimeout(50);
  }
  const isStuck = [...requests.open.values()].some((start) => Date.now() - start > STUCK);
  return !isStuck && !(await page.evaluate(isOnlyLoading));
}
