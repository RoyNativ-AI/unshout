const english = {
  title: "How can I help?",
  placeholder: "Ask anything",
  chat: "Chat",
  message: "Message",
  question: "You said",
  answer: "The answer",
  send: "Send",
  stop: "Stop",
  reply: "Reply",
  noReply: "Do not reply to this",
  copy: "Copy",
  edit: "Edit",
  editing: "Editing your message",
  noEdit: "Stop editing",
  good: "Good answer",
  bad: "Bad answer",
  again: "Try again",
  toEnd: "Go to the end",
  add: "Add",
  addFiles: "Add files",
  camera: "Camera",
  photos: "Photos",
  files: "Files",
  remove: "Remove {name}",
  thinking: "Thinking",
  thought: "Thought for {time}",
  read: "Read {sources} in {time}",
  oneSource: "1 source",
  manySources: "{count} sources",
  sourceName: "Source {count}, {name}",
  oneSecond: "1 second",
  manySeconds: "{count} seconds",
  stopped: "You stopped the answer",
  noAnswer: "No answer came back",
  lost: "The connection was lost",
};
export type ChatWords = typeof english;

const hebrew: ChatWords = {
  title: "במה אפשר לעזור?",
  placeholder: "אפשר לשאול הכול",
  chat: "צ'אט",
  message: "הודעה",
  question: "השאלה",
  answer: "התשובה",
  send: "שליחה",
  stop: "עצירה",
  reply: "תגובה",
  noReply: "ביטול התגובה",
  copy: "העתקה",
  edit: "עריכה",
  editing: "עריכת ההודעה",
  noEdit: "ביטול העריכה",
  good: "תשובה טובה",
  bad: "תשובה לא טובה",
  again: "ניסיון נוסף",
  toEnd: "לסוף השיחה",
  add: "הוספה",
  addFiles: "הוספת קבצים",
  camera: "מצלמה",
  photos: "תמונות",
  files: "קבצים",
  remove: "הסרת {name}",
  thinking: "חשיבה",
  thought: "חשיבה של {time}",
  read: "קריאה של {sources} תוך {time}",
  oneSource: "מקור אחד",
  manySources: "{count} מקורות",
  sourceName: "מקור {count}, {name}",
  oneSecond: "שנייה אחת",
  manySeconds: "{count} שניות",
  stopped: "התשובה נעצרה",
  noAnswer: "לא הגיעה תשובה",
  lost: "החיבור נותק",
};

// The words of the page's language. A product can replace any of them.
export const words: ChatWords = { ...english };
let language: string | undefined;

export function setWords(root: Element, own: Partial<ChatWords> = {}) {
  language = root.closest("[lang]")?.getAttribute("lang") || undefined;
  Object.assign(words, language?.startsWith("he") ? hebrew : english, own);
}

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));
export const countSources = (count: number) => (count === 1 ? words.oneSource : fill(words.manySources, { count }));
export const countSeconds = (time: number) => {
  const count = Math.max(1, Math.round(time / 1000));
  return count === 1 ? words.oneSecond : fill(words.manySeconds, { count });
};

// The side that a text starts on, by its first letter
export const isRightToLeft = (text: string) => /^[^\p{L}]*[\p{Script=Hebrew}\p{Script=Arabic}]/u.test(text);

const format = (options: Intl.DateTimeFormatOptions) => (at: Date) => new Intl.DateTimeFormat(language, options).format(at);
export const formatTime = format({ hour: "numeric", minute: "2-digit" });
export const formatFull = format({ dateStyle: "full", timeStyle: "short" });
export function formatDay(at: Date) {
  const start = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const days = Math.round((start(at) - start(new Date())) / 86_400_000);
  if (days < -1) return format({ weekday: "long", day: "numeric", month: "long" })(at);
  const text = new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(days, "day");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
