/*! Behavior for starter.css: dropdowns, sheets and menus. No dependencies.
<button data-open="id">   opens the <dialog id="id">
<button data-close>       closes the dialog it is in
<button data-go="name">   shows <section data-screen="name"> in the same sheet
<div data-select>         a dropdown, see the markup in example.html
<div data-range>          a time range, see the markup in example.html. It sends "rangechange" with { period, from, to }
<div data-upload>         files by pressing or dropping, see the markup in example.html
  <button data-add> inside it opens a small menu with Camera, Photos and Files. On a computer it opens the file picker.
  The files stay in the input, so a normal form sends them. To upload right away, listen on the element:
  upload.addEventListener("filesadded", ({ detail }) => detail.forEach(({ file, progress, done, fail }) => ...)) */

import { closest } from "../shared/dom.ts";
import { setUpDialog } from "./dialog.ts";
import { setUpRange } from "./range.ts";
import { setUpSelect } from "./select.ts";
import { setUpTabs } from "./tabs.ts";
import { setUpUpload } from "./upload.ts";

document.querySelectorAll<HTMLElement>("[data-select]").forEach(setUpSelect);
document.querySelectorAll<HTMLElement>("[data-range]").forEach(setUpRange);
document.querySelectorAll<HTMLElement>("[data-upload]").forEach(setUpUpload);
document.querySelectorAll<HTMLElement>(".tabs").forEach(setUpTabs);
document.querySelectorAll("dialog").forEach(setUpDialog);
document.addEventListener("click", (event) => {
  const id = closest(event, "[data-open]")?.dataset.open;
  const next = id ? document.getElementById(id) : null;
  if (!(next instanceof HTMLDialogElement) || next.open) return;
  for (const dialog of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) dialog.close(); // one popup at a time
  next.showModal();
});
