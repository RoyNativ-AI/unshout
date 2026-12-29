/*! A chat with an AI. It needs starter.js and starter.css. See references/chat.md.
createChat(element, options)   the whole chat: questions, thinking steps, answers, sources, replies and the message box
readChatEvents(response)       turns the answer of your server into events for the chat */
import { createChat } from "./chat.ts";
import { readChatEvents } from "./read-events.ts";

Object.assign(window, { createChat, readChatEvents });
