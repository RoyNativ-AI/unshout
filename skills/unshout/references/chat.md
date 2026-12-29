# A chat with an AI

The rules are A17 and A58 to A62 in [core.md](core.md).

## The ready part

Copy [chat.css](../assets/chat.css) and [chat.js](../assets/chat.js) beside the starter files. In a TypeScript project copy [chat.d.ts](../assets/chat.d.ts) too.

```html
<button class="icon-button glass chat-top" type="button" aria-label="Menu">...</button>
<button class="icon-button glass chat-top chat-top-end" type="button" aria-label="New chat">...</button>
<main id="chat" aria-label="Chat"></main>
```
```js
const chat = createChat(document.querySelector("#chat"), {
  title: "Good evening, Dana",
  suggestions: ["Plan my week", "Explain this contract"],
  modes: [
    { name: "think", label: "Think", icon: "think" },
    { name: "search", label: "Search", icon: "search" },
  ],
  accept: "image/*,application/pdf",
  async *send({ messages, about, modes, files }, signal) {
    const response = await fetch("/v1/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, about, modes }),
      signal,
    });
    yield* readChatEvents(response);
  },
  onRate: (rate, answer) => saveRate(rate, answer),
});
newChatButton.addEventListener("click", () => chat.clear());
```

- `history: [{ role, text, at, sources }]` shows a talk from before, with the time of each message and a line where the day changes. It opens at its end.
- The words of the buttons are ready in English and Hebrew, by the `lang` of the page. For another language, or to change one, pass `words: { reply: "..." }`.
- A question in Hebrew or Arabic stands on the left by itself.

- On a phone the modes are inside the menu of the plus, and on a computer they stand beside it.

Leave out what the product does not support: `modes`, `accept` or `onRate`. Its button is then not shown (A63). `files` holds the added files, so upload them before asking.

It brings the message box, modes, files, steps, an answer in Markdown, sources, stop, try again, reply, edit, the long press menu and the questions to ask next. `chat-top` puts the round buttons on the edge of the message box. Move the edge for all of them with `--side`, the text inside it with `--inset`, and the widest line with `--wide`, on the parent of the chat.

## What the server sends

One JSON event on each line, as soon as it happens:

| Event | When |
|---|---|
| `{"type":"step","step":{"id":"1","kind":"search","text":"Searching the web"}}` | A step begins. The same `id` again changes it, such as to add `"detail":"12 results"` |
| `{"type":"text","text":"Three days"}` | The next part of the answer. `[1]` in it is the first source |
| `{"type":"sources","sources":[{"title":"...","url":"https://..."}]}` | The pages that were really read |
| `{"type":"questions","questions":["Where should I stay?"]}` | At the end, three at most |

- `kind` is `think`, `search`, `read` or `tool`. The words are written for people: `Reading your file`, not `file_parser`.
- **Send a step only when it really happens.** Tie it to the start and the end of each tool call.
- When the model stops because it reached its length, ask it to continue on the server and keep sending text (A60).
- When `about` is set, tell the model which words the question is about.
- When the connection closes, stop the model too. People who press stop do not want to pay for the rest.
- Send at least one event every minute while a long tool works. After 90 seconds of silence the chat shows a failure.
- The key of the model stays on the server.

Text of the model is never put into the page as HTML, and links open only with `http` or `https`.

## In an Apple app

Use the system's parts (A8): `ScrollView` with `scrollPosition` for the talk, `contextMenu` for a long press, `Menu` for the plus, and `glassEffect` for the message box. No glass on the messages themselves. Only the last message changes while the answer is written.
