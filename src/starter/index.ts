/*! Behavior for starter.css: dropdowns, sheets and menus. No dependencies.
<button data-open="id">   opens the <dialog id="id">
<dialog class="panel">    a panel at the side for the details of a row. The row that opened it stays marked, see examples/tickets.html
<button data-close>       closes the dialog it is in
<button data-go="name">   shows <section data-screen="name"> in the same sheet
<button data-tip="words">  a hint on hover and keyboard focus. With class="term" it also opens by pressing, for phones
haptic("success")          a vibration at the moment something happened: tick, press, success or error. <html data-haptics="off"> stops it
<div data-select>         a dropdown, see the markup in example.html. With more than 8 options it gets a search field
createLiveFields(host, { fields, saved, onChange })   dropdowns that fill themselves from a connected service, see starter.d.ts
<div data-range>          a time range, see the markup in example.html. It sends "rangechange" with { period, from, to }
<div data-upload>         files by pressing or dropping, see the markup in example.html
  <button data-add> inside it opens a small menu with Camera, Photos and Files. On a computer it opens the file picker.
  The files stay in the input, so a normal form sends them. To upload right away, listen on the element:
  upload.addEventListener("filesadded", ({ detail }) => detail.forEach(({ file, progress, done, fail }) => ...)) */

import { closest } from "../shared/dom.ts";
import { haptic } from "../shared/haptic.ts";
import { setUpDialog } from "./dialog.ts";
import { createLiveFields } from "./live-fields.ts";
import { setUpRange } from "./range.ts";
import { setUpSelect } from "./select.ts";
import { setUpTabs } from "./tabs.ts";
import { setUpTips } from "./tip.ts";
import { setUpUpload } from "./upload.ts";

document.querySelectorAll<HTMLElement>("[data-select]").forEach(setUpSelect);
document.querySelectorAll<HTMLElement>("[data-range]").forEach(setUpRange);
document.querySelectorAll<HTMLElement>("[data-upload]").forEach(setUpUpload);
document.querySelectorAll<HTMLElement>(".tabs").forEach(setUpTabs);
document.querySelectorAll("dialog").forEach(setUpDialog);
if (document.querySelector("[data-tip]")) setUpTips();
for (const input of document.querySelectorAll("input[role='switch']")) input.setAttribute("switch", ""); // felt on iPhone
document.addEventListener("change", ({ target }) => {
  if (target instanceof HTMLInputElement && target.matches("[role='switch']")) haptic("tick");
});
Object.assign(window, { haptic, createLiveFields });
document.addEventListener("click", (event) => {
  const opener = closest(event, "[data-open]");
  const id = opener?.dataset.open;
  const next = id ? document.getElementById(id) : null;
  if (!(next instanceof HTMLDialogElement) || next.open) return;
  for (const dialog of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) dialog.close(); // one popup at a time
  if (next.matches(".panel")) {
    // The row stays marked after closing too, so people are back in the same place
    for (const other of document.querySelectorAll(`[data-open="${id}"][aria-current]`)) other.removeAttribute("aria-current");
    opener?.setAttribute("aria-current", "true");
  }
  next.showModal();
});
