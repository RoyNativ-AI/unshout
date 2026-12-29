import { make } from "../data/make.ts";
import { closest } from "../shared/dom.ts";
import { haptic } from "../shared/haptic.ts";
import { createComposer, type Draft } from "./composer.ts";
import { chatIcon } from "./icons.ts";
import { plainText } from "./markdown.ts";
import { setUpPressMenu } from "./press-menu.ts";
import { setUpSwipe } from "./swipe.ts";
import { createTurn, type Ending } from "./turn.ts";
import type { ChatMessage, ChatOptions } from "./types.ts";
import { formatDay, setWords, words } from "./words.ts";

type Turn = ReturnType<typeof createTurn>;

const CALM = matchMedia("(prefers-reduced-motion: reduce)");
const SILENCE = 90_000; // milliseconds with no sign from the server, and then it is a failure and not a wait
const TOP = 76; // the question stops under the round buttons at the top

export function createChat(root: HTMLElement, options: ChatOptions) {
  setWords(root, options.words);
  const { send, title = words.title, suggestions = [], history = [], onRate } = options;
  const turns: Turn[] = [];
  let running: { turn: Turn; stop: AbortController } | null = null;
  let silence: ReturnType<typeof setTimeout> | undefined;
  let repliedTo: HTMLElement | null = null;
  const found = new WeakMap<Turn, HTMLElement | null>();
  let editing: Turn | null = null;

  const status = make("p", { className: "chat-who", role: "status" });
  const say = (text: string) => {
    status.textContent = text;
  };
  const composer = createComposer(options, { onSend, onStop: () => finish({ kind: "stopped" }) });
  const latest = make(
    "button",
    { className: "icon-button glass chat-latest", type: "button", "aria-label": words.toEnd, hidden: true },
    chatIcon("latest", 22),
  );
  const quote = make(
    "button",
    { className: "button button-small glass chat-pick", type: "button", hidden: true },
    chatIcon("reply", 18),
    make("span", {}, words.reply),
  );
  const empty = make(
    "div",
    { className: "chat-empty" },
    make("h1", { dir: "auto" }, title),
    make(
      "div",
      { className: "chat-questions" },
      ...suggestions.slice(0, 4).map((text) => {
        const row = make("button", { className: "chat-next", type: "button", dir: "auto" }, text);
        row.addEventListener("click", () => ask(text));
        return row;
      }),
    ),
  );
  const list = make("div", { className: "chat-list", role: "log", "aria-live": "off", "aria-label": words.chat }, empty);
  const page = make("div", { className: "chat-page", tabIndex: -1 }, list);
  const foot = make("div", { className: "chat-foot" }, latest, composer.element);
  root.classList.add("chat");
  root.append(page, foot, quote, status);

  const ask = (text: string) => onSend({ text, about: null, modes: [], files: [] });

  function onSend(draft: Draft) {
    if (running) finish({ kind: "stopped" });
    if (editing) {
      for (const old of turns.splice(turns.indexOf(editing))) old.element.remove(); // what came after belongs to the old words
      editing = null;
    }
    const turn = addTurn(draft, new Date());
    found.set(turn, repliedTo);
    repliedTo = null;
    haptic("tick");
    void run(turn);
  }

  function addTurn(draft: Draft, at: Date) {
    empty.remove();
    const turn: Turn = createTurn(
      draft,
      {
        say,
        onRate,
        onAsk: ask,
        onReply: reply,
        onRetry: () => {
          for (const old of turns.splice(turns.indexOf(turn) + 1)) old.element.remove();
          void run(turn);
        },
        onEdit: () => edit(turn),
        onFind: () => find(found.get(turn) ?? null),
      },
      at,
    );
    const day = formatDay(at);
    const before = turns.at(-1)?.askedAt;
    if (before ? formatDay(before) !== day : day !== formatDay(new Date()))
      turn.element.prepend(make("p", { className: "chat-day", dir: "auto" }, day));
    turns.push(turn);
    list.append(turn.element);
    return turn;
  }

  async function run(turn: Turn) {
    const stop = new AbortController();
    const mine = { turn, stop };
    running = mine;
    turn.start();
    composer.setBusy(true);
    say(words.thinking);
    goTo(turn);
    const messages: ChatMessage[] = [];
    for (const other of turns) {
      messages.push({ role: "user", text: other.draft.text });
      if (other === turn) break;
      if (other.read()) messages.push({ role: "assistant", text: other.read() });
    }
    const { about, modes, files } = turn.draft;
    const expectSign = () => {
      clearTimeout(silence);
      silence = setTimeout(() => running === mine && finish({ kind: "failed", reason: words.noAnswer }), SILENCE);
    };
    expectSign();
    try {
      for await (const event of send({ messages, about, modes, files }, stop.signal)) {
        if (running !== mine) return; // stopped, so what still arrives is thrown away
        expectSign();
        turn.add(event);
        showLatest();
      }
      if (running !== mine) return;
      finish(turn.read() ? { kind: "done" } : { kind: "failed", reason: words.noAnswer });
    } catch (error) {
      if (running !== mine) return;
      finish({ kind: "failed", reason: error instanceof Error ? error.message : words.lost });
    }
  }

  function finish(ending: Ending) {
    if (!running) return;
    clearTimeout(silence);
    const { turn, stop } = running;
    running = null;
    if (ending.kind !== "done") stop.abort();
    if (ending.kind === "failed") haptic("error");
    composer.setBusy(false);
    turn.finish(ending);
    showLatest();
  }

  // The question goes to the top and the answer grows under it. The page never moves by itself after that.
  function goTo(turn: Turn) {
    const before = turn.element.offsetTop;
    for (const other of turns) other.element.style.minHeight = other === turn ? `calc(var(--room) - ${TOP}px)` : "";
    page.scrollTop += turn.element.offsetTop - before;
    page.scrollTo({ top: turn.element.offsetTop - TOP, behavior: CALM.matches ? "instant" : "smooth" });
  }

  const lastPart = () => turns.at(-1)?.theirs.getBoundingClientRect().bottom ?? 0;
  function showLatest() {
    latest.hidden = !turns.length || lastPart() <= foot.getBoundingClientRect().top + 24;
  }
  latest.addEventListener("click", () => {
    const top = page.scrollTop + lastPart() - foot.getBoundingClientRect().top + 24;
    page.scrollTo({ top, behavior: CALM.matches ? "instant" : "smooth" });
  });
  page.addEventListener(
    "scroll",
    () => {
      showLatest();
      quote.hidden = true;
    },
    { passive: true },
  );

  function reply(message: HTMLElement, text: string) {
    repliedTo = message;
    editing = null;
    composer.setAbout({
      kind: "reply",
      text: text.trim().replace(/\s+/g, " ").slice(0, 600),
      onClose: () => {
        repliedTo = null;
      },
    });
    composer.focus();
  }

  function edit(turn: Turn) {
    const draft = composer.read(); // comes back when the edit is given up
    editing = turn;
    composer.setAbout({
      kind: "edit",
      text: "",
      onClose: () => {
        editing = null;
        composer.write(draft);
      },
    });
    composer.write(turn.draft.text);
  }

  function find(message: HTMLElement | null) {
    if (!message?.isConnected) return;
    message.scrollIntoView({ block: "center", behavior: CALM.matches ? "instant" : "smooth" });
    message.dataset.found = "";
    setTimeout(() => message.removeAttribute("data-found"), 1600);
  }

  setUpSwipe(list, (message) => {
    const answer = message.querySelector(".chat-text");
    reply(message, answer ? plainText(answer) : (message.querySelector(".chat-bubble")?.textContent ?? ""));
  });
  setUpPressMenu(list);

  // A few words that were marked in an answer can be replied to on their own
  document.addEventListener("selectionchange", () => {
    const selection = getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) quote.hidden = true;
  });
  page.addEventListener("pointerup", (event) => {
    const host = closest(event, ".chat-text");
    setTimeout(() => {
      const selection = getSelection();
      if (!host || !selection || selection.isCollapsed || !selection.toString().trim()) return;
      const box = selection.getRangeAt(0).getBoundingClientRect();
      quote.hidden = false;
      const width = quote.offsetWidth;
      quote.style.left = `${Math.min(Math.max(12, box.left + box.width / 2 - width / 2), innerWidth - width - 12)}px`;
      quote.style.top = `${box.bottom + 8}px`;
      quote.onclick = () => {
        const message = host.closest<HTMLElement>(".chat-theirs");
        if (message) reply(message, selection.toString());
        selection.removeAllRanges();
        quote.hidden = true;
      };
    });
  });
  quote.addEventListener("pointerdown", (event) => event.preventDefault()); // keeps the marked words marked

  // The room above the message box, also when the box grows or the keyboard of a phone opens
  const measure = () => {
    const view = window.visualViewport;
    const keyboard = view && view.scale === 1 ? Math.max(0, innerHeight - view.height - view.offsetTop) : 0;
    root.parentElement?.style.setProperty("--bar", `${page.offsetWidth - page.clientWidth}px`); // a scroll bar that takes room
    root.style.setProperty("--keyboard", `${keyboard}px`);
    root.style.setProperty("--foot", `${foot.offsetHeight}px`);
    root.style.setProperty("--room", `${page.clientHeight - foot.offsetHeight - keyboard}px`);
    showLatest();
  };
  new ResizeObserver(measure).observe(foot);
  new ResizeObserver(measure).observe(page);
  window.visualViewport?.addEventListener("resize", measure);
  measure();

  // A talk from before opens at its end
  for (const { role, text, at, sources } of history) {
    if (role === "user") {
      addTurn({ text, about: null, modes: [], files: [] }, new Date(at)).start();
      continue;
    }
    const turn = turns.at(-1);
    if (sources) turn?.add({ type: "sources", sources });
    turn?.add({ type: "text", text });
    turn?.finish({ kind: "done" }, new Date(at));
  }
  if (history.length) page.scrollTop = page.scrollHeight;
  say("");

  return {
    ask,
    // A new chat. The old one is kept by the product, not here.
    clear() {
      if (running) finish({ kind: "stopped" });
      for (const { element } of turns.splice(0)) element.remove();
      composer.setAbout(null);
      editing = null;
      list.append(empty);
      composer.focus();
      showLatest();
    },
  };
}
