declare namespace Chat {
type ChatWords = Record<"title" | "placeholder" | "chat" | "message" | "question" | "answer" | "send" | "stop" | "reply" | "noReply" | "copy" | "edit" | "editing" | "noEdit" | "good" | "bad" | "again" | "toEnd" | "add" | "addFiles" | "camera" | "photos" | "files" | "remove" | "thinking" | "thought" | "read" | "oneSource" | "manySources" | "sourceName" | "oneSecond" | "manySeconds" | "stopped" | "noAnswer" | "lost", string>;
type ChatStep = {
  id: string; // the same ID again changes the step
  kind: "think" | "search" | "read" | "tool";
  text: string; // what happens now, such as "Searching the web"
  detail?: string; // what came out of it, such as "12 results"
};
type ChatSource = { title: string; url: string };
type ChatEvent =
  | { type: "step"; step: ChatStep }
  | { type: "text"; text: string } // the next part of the answer, in Markdown. [1] is the first source
  | { type: "sources"; sources: ChatSource[] }
  | { type: "questions"; questions: string[] }; // what people may ask next, three at most
type ChatMessage = { role: "user" | "assistant"; text: string };
type ChatRequest = {
  messages: ChatMessage[]; // the whole talk, and the new question last
  about: string | null; // the words this question replies to
  modes: string[]; // the names of the modes that are on
  files: File[];
};
type ChatMode = { name: string; label: string; icon: "think" | "search" | "tool" };
type ChatHistory = ChatMessage & { at: string | number; sources?: ChatSource[] }; // when it was sent
type ChatOptions = {
  // Gives events while the answer is made. An error with a clear message shows as it is, with a button to try again.
  send(request: ChatRequest, signal: AbortSignal): AsyncIterable<ChatEvent>;
  title?: string;
  placeholder?: string;
  suggestions?: string[];
  history?: ChatHistory[]; // a talk from before, oldest first
  words?: Partial<ChatWords>; // English and Hebrew are ready, by the lang of the page
  modes?: ChatMode[];
  accept?: string; // the kinds of files people may add. Leave out for no plus button
  onRate?(rate: "good" | "bad" | null, answer: string): void;
};
}
declare function createChat(root: HTMLElement, options: Chat.ChatOptions): { ask(text: string): void; clear(): void };
declare function readChatEvents(response: Response): AsyncGenerator<Chat.ChatEvent>;
