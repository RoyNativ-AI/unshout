import type { ChatEvent } from "./types.ts";

// The server writes one JSON event on each line
export async function* readChatEvents(response: Response): AsyncGenerator<ChatEvent> {
  if (response.status === 429) throw new Error("Too many questions, wait a minute");
  if (!response.ok || !response.body) throw new Error("The answer could not start");
  let rest = "";
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  while (true) {
    const { value, done } = await reader.read();
    const lines = (rest + (value ?? "")).split("\n");
    rest = done ? "" : (lines.pop() ?? "");
    for (const line of lines) if (line.trim()) yield JSON.parse(line);
    if (done) return;
  }
}
