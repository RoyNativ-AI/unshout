// Invented answers for the examples. A product sends the question to its own server, see references/chat.md.
const LISBON = `Three days are enough if you stay in one area each day.

### Day by day

1. **Alfama** in the morning, before the groups arrive. Walk up slowly and take the tram down. [1]
2. **Belém** by the river. The monastery is closed on Mondays. [2]
3. **Sintra** by train, about 40 minutes from Rossio. Book the palace for a fixed hour. [3]

### What it costs

| What | Price |
|---|---|
| Day ticket for trams and metro | 7 euros |
| Train to Sintra, both ways | 5 euros |
| Palace | 20 euros |

Leave the last evening empty. It is the best way to see the city.`;
const SHORT = "Yes. Take the one that leaves before nine, since the later ones are full in summer. Sit on the left side for the view of the sea.";
const SOURCES = [
  { title: "Walking in Alfama", url: "https://example.com/alfama" },
  { title: "Opening hours of the monastery", url: "https://example.org/belem" },
  { title: "Trains from Rossio to Sintra", url: "https://example.net/sintra" },
];

const pause = (time, signal) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, time);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new Error("Stopped"));
    });
  });
const step = (id, kind, text, detail) => ({ type: "step", step: { id, kind, text, detail } });

let failures = new URLSearchParams(location.search).has("fail") ? 1 : 0;
async function* sampleAnswer({ messages, modes }, signal) {
  const question = messages.at(-1).text;
  const isLong = modes.includes("search") || /lisbon/i.test(question);
  await pause(500, signal);
  if (modes.includes("think") || isLong) {
    yield step("a", "think", "Planning the answer", "One area for each day");
    await pause(1100, signal);
  }
  if (isLong) {
    yield step("b", "search", "Searching the web");
    await pause(1200, signal);
    yield step("b", "search", "Searching the web", "12 results");
    yield step("c", "read", "Reading 3 pages", "example.com, example.org, example.net");
    await pause(1200, signal);
    yield { type: "sources", sources: SOURCES };
  }
  for (const [index, word] of (isLong ? LISBON : SHORT).split(/(?<= )/).entries()) {
    if (index === 12 && failures-- > 0) throw new Error("The connection was lost");
    yield { type: "text", text: word };
    await pause(28, signal);
  }
  yield { type: "questions", questions: isLong ? ["Where should I stay?", "Is it good with small children?"] : ["How long does it take?"] };
}
