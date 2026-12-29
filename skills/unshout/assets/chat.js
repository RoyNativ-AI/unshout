"use strict";
(() => {
  // src/data/make.ts
  var SVG = "http://www.w3.org/2000/svg";
  function make(name, props = {}, ...children) {
    const element = document.createElement(name);
    for (const [key, value] of Object.entries(props)) {
      if (key in element && key !== "role") Object.assign(element, { [key]: value });
      else element.setAttribute(key, String(value));
    }
    element.append(...children);
    return element;
  }
  function draw(name, props = {}, ...children) {
    const element = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(props)) element.setAttribute(key, String(value));
    element.append(...children);
    return element;
  }

  // src/shared/dom.ts
  var closest = (event, selector) => event.target instanceof Element ? event.target.closest(selector) : null;
  var byKey = (event, actions) => actions[event.key];
  var indexOfFocused = (items) => items.findIndex((item) => item.matches(":focus"));

  // src/shared/haptic.ts
  var PATTERNS = {
    tick: [10],
    // a value moved one step: a switch, a tab under the finger, a stepper
    press: [18],
    // something was caught: a long press, a sheet that will close when it is let go
    success: [12, 70, 20],
    // paid, saved, sent
    error: [24, 60, 24, 60, 24]
    // declined, not saved
  };
  function haptic(kind) {
    const isOff = document.documentElement.dataset.haptics === "off";
    if (isOff || !matchMedia("(pointer: coarse)").matches || !navigator.userActivation?.hasBeenActive) return;
    navigator.vibrate?.(PATTERNS[kind]);
  }

  // src/shared/icons.ts
  var PATHS = {
    base: "M128,26C75.29,26,34,49.72,34,80v96c0,30.28,41.29,54,94,54s94-23.72,94-54V80C222,49.72,180.71,26,128,26Zm0,12c44.45,0,82,19.23,82,42s-37.55,42-82,42S46,102.77,46,80,83.55,38,128,38Zm82,138c0,22.77-37.55,42-82,42s-82-19.23-82-42V154.79C62,171.16,92.37,182,128,182s66-10.84,82-27.21Zm0-48c0,22.77-37.55,42-82,42s-82-19.23-82-42V106.79C62,123.16,92.37,134,128,134s66-10.84,82-27.21Z",
    table: "M224,50H32a6,6,0,0,0-6,6V192a14,14,0,0,0,14,14H216a14,14,0,0,0,14-14V56A6,6,0,0,0,224,50ZM38,110H82v36H38Zm56,0H218v36H94ZM218,62V98H38V62ZM38,192V158H82v36H40A2,2,0,0,1,38,192Zm178,2H94V158H218v34A2,2,0,0,1,216,194Z",
    view: "M245.48,125.57c-.34-.78-8.66-19.23-27.24-37.81C201,70.54,171.38,50,128,50S55,70.54,37.76,87.76c-18.58,18.58-26.9,37-27.24,37.81a6,6,0,0,0,0,4.88c.34.77,8.66,19.22,27.24,37.8C55,185.47,84.62,206,128,206s73-20.53,90.24-37.75c18.58-18.58,26.9-37,27.24-37.8A6,6,0,0,0,245.48,125.57ZM128,194c-31.38,0-58.78-11.42-81.45-33.93A134.77,134.77,0,0,1,22.69,128,134.56,134.56,0,0,1,46.55,95.94C69.22,73.42,96.62,62,128,62s58.78,11.42,81.45,33.94A134.56,134.56,0,0,1,233.31,128C226.94,140.21,195,194,128,194Zm0-112a46,46,0,1,0,46,46A46.06,46.06,0,0,0,128,82Zm0,80a34,34,0,1,1,34-34A34,34,0,0,1,128,162Z",
    card: "M224,50H32A14,14,0,0,0,18,64V192a14,14,0,0,0,14,14H224a14,14,0,0,0,14-14V64A14,14,0,0,0,224,50ZM32,62H224a2,2,0,0,1,2,2V90H30V64A2,2,0,0,1,32,62ZM224,194H32a2,2,0,0,1-2-2V102H226v90A2,2,0,0,1,224,194Zm-18-26a6,6,0,0,1-6,6H168a6,6,0,0,1,0-12h32A6,6,0,0,1,206,168Zm-64,0a6,6,0,0,1-6,6H120a6,6,0,0,1,0-12h16A6,6,0,0,1,142,168Z",
    bill: "M182,104a6,6,0,0,1-6,6H80a6,6,0,0,1,0-12h96A6,6,0,0,1,182,104Zm-6,26H80a6,6,0,0,0,0,12h96a6,6,0,0,0,0-12Zm54-74V208a6,6,0,0,1-2.85,5.1,5.93,5.93,0,0,1-3.15.9,6,6,0,0,1-2.68-.63L192,198.71l-29.32,14.66a6,6,0,0,1-5.36,0L128,198.71,98.68,213.37a6,6,0,0,1-5.36,0L64,198.71,34.68,213.37A6,6,0,0,1,26,208V56A14,14,0,0,1,40,42H216A14,14,0,0,1,230,56Zm-12,0a2,2,0,0,0-2-2H40a2,2,0,0,0-2,2V198.29l23.32-11.66a6,6,0,0,1,5.36,0L96,201.29l29.32-14.66a6,6,0,0,1,5.36,0L160,201.29l29.32-14.66a6,6,0,0,1,5.36,0L218,198.29Z",
    plan: "M237.28,97.87A14.18,14.18,0,0,0,224.76,88l-60.25-4.87-23.22-56.2a14.37,14.37,0,0,0-26.58,0L91.49,83.11,31.24,88a14.18,14.18,0,0,0-12.52,9.89A14.43,14.43,0,0,0,23,113.32L69,152.93l-14,59.25a14.4,14.4,0,0,0,5.59,15,14.1,14.1,0,0,0,15.91.6L128,196.12l51.58,31.71a14.1,14.1,0,0,0,15.91-.6,14.4,14.4,0,0,0,5.59-15l-14-59.25L233,113.32A14.43,14.43,0,0,0,237.28,97.87Zm-12.14,6.37-48.69,42a6,6,0,0,0-1.92,5.92l14.88,62.79a2.35,2.35,0,0,1-.95,2.57,2.24,2.24,0,0,1-2.6.1L131.14,184a6,6,0,0,0-6.28,0L70.14,217.61a2.24,2.24,0,0,1-2.6-.1,2.35,2.35,0,0,1-1-2.57l14.88-62.79a6,6,0,0,0-1.92-5.92l-48.69-42a2.37,2.37,0,0,1-.73-2.65,2.28,2.28,0,0,1,2.07-1.65l63.92-5.16a6,6,0,0,0,5.06-3.69l24.63-59.6a2.35,2.35,0,0,1,4.38,0l24.63,59.6a6,6,0,0,0,5.06,3.69l63.92,5.16a2.28,2.28,0,0,1,2.07,1.65A2.37,2.37,0,0,1,225.14,104.24Z",
    plus: "M222,128a6,6,0,0,1-6,6H134v82a6,6,0,0,1-12,0V134H40a6,6,0,0,1,0-12h82V40a6,6,0,0,1,12,0v82h82A6,6,0,0,1,222,128Z",
    minus: "M222,128a6,6,0,0,1-6,6H40a6,6,0,0,1,0-12H216A6,6,0,0,1,222,128Z",
    search: "M228.24,219.76l-51.38-51.38a86.15,86.15,0,1,0-8.48,8.48l51.38,51.38a6,6,0,0,0,8.48-8.48ZM38,112a74,74,0,1,1,74,74A74.09,74.09,0,0,1,38,112Z",
    check: "M228.24,76.24l-128,128a6,6,0,0,1-8.48,0l-56-56a6,6,0,0,1,8.48-8.48L96,191.51,219.76,67.76a6,6,0,0,1,8.48,8.48Z",
    next: "M180.24,132.24l-80,80a6,6,0,0,1-8.48-8.48L167.51,128,91.76,52.24a6,6,0,0,1,8.48-8.48l80,80A6,6,0,0,1,180.24,132.24Z",
    back: "M164.24,203.76a6,6,0,1,1-8.48,8.48l-80-80a6,6,0,0,1,0-8.48l80-80a6,6,0,0,1,8.48,8.48L88.49,128Z",
    down: "M212.24,100.24l-80,80a6,6,0,0,1-8.48,0l-80-80a6,6,0,0,1,8.48-8.48L128,167.51l75.76-75.75a6,6,0,0,1,8.48,8.48Z",
    close: "M204.24,195.76a6,6,0,1,1-8.48,8.48L128,136.49,60.24,204.24a6,6,0,0,1-8.48-8.48L119.51,128,51.76,60.24a6,6,0,0,1,8.48-8.48L128,119.51l67.76-67.75a6,6,0,0,1,8.48,8.48L136.49,128Z",
    bag: "M234.47,70.73A14.09,14.09,0,0,0,223.92,66H174V64a46,46,0,0,0-92,0v2H32.08a14,14,0,0,0-14,15.64l14.25,120a14.06,14.06,0,0,0,14,12.36H209.67a14.06,14.06,0,0,0,14-12.36l14.25-120A14,14,0,0,0,234.47,70.73ZM94,64a34,34,0,0,1,68,0v2H94ZM211.73,200.23a2,2,0,0,1-2.06,1.77H46.33a2,2,0,0,1-2.06-1.77L30,80.23a1.92,1.92,0,0,1,.49-1.53,2.07,2.07,0,0,1,1.58-.7H223.92a2.07,2.07,0,0,1,1.58.7,1.92,1.92,0,0,1,.49,1.53Z",
    trash: "M216,50H174V40a22,22,0,0,0-22-22H104A22,22,0,0,0,82,40V50H40a6,6,0,0,0,0,12H50V208a14,14,0,0,0,14,14H192a14,14,0,0,0,14-14V62h10a6,6,0,0,0,0-12ZM94,40a10,10,0,0,1,10-10h48a10,10,0,0,1,10,10V50H94ZM194,208a2,2,0,0,1-2,2H64a2,2,0,0,1-2-2V62H194ZM110,104v64a6,6,0,0,1-12,0V104a6,6,0,0,1,12,0Zm48,0v64a6,6,0,0,1-12,0V104a6,6,0,0,1,12,0Z"
  };
  var drawIcon = (path, size = 24) => draw(
    "svg",
    { width: size, height: size, viewBox: "0 0 256 256", fill: "currentColor", "aria-hidden": "true" },
    draw("path", { d: path })
  );
  var icon = (name, size = 24) => drawIcon(PATHS[name], size);

  // src/starter/place.ts
  var PHONE = matchMedia("(max-width: 767px)");
  var GAP = 8;

  // src/starter/add-menu.ts
  var HAS_MOUSE = matchMedia("(hover: hover)");
  var IS_NARROW = matchMedia("(max-width: 767px)");
  var MEDIA = /^(image|video)\/|^\.(jpe?g|png|webp|gif|heic|avif|mp4|mov)$/i;
  function setUpAddMenu(root, input, add) {
    const trigger = root.querySelector("[data-add]");
    const menu = root.querySelector(".add-menu");
    if (!trigger || !menu) return;
    const kinds = input.accept.split(",").map((kind) => kind.trim()).filter(Boolean);
    const media = kinds.length ? kinds.filter((kind) => MEDIA.test(kind)) : ["image/*", "video/*"];
    const others = kinds.filter((kind) => !MEDIA.test(kind));
    const accepts = {
      camera: media.includes("image/*") ? "image/*" : media.join(),
      photos: media.join(),
      files: others.join() || input.accept
    };
    const items = [...menu.querySelectorAll("[role^='menuitem']")];
    const extra = items.filter((item) => !item.dataset.source);
    for (const item of items) item.hidden = !extra.includes(item) && item.dataset.source !== "files" && !media.length;
    const picker = document.createElement("input");
    picker.type = "file";
    picker.hidden = true;
    picker.addEventListener("change", () => {
      add([...picker.files ?? []]);
      picker.value = "";
    });
    root.append(picker);
    trigger.popoverTargetElement = menu;
    trigger.setAttribute("aria-haspopup", "menu");
    menu.addEventListener("beforetoggle", (event) => {
      if (event.newState !== "open") return;
      const hasExtra = IS_NARROW.matches && extra.length > 0;
      if (!hasExtra && (HAS_MOUSE.matches || !media.length)) {
        event.preventDefault();
        input.click();
        return;
      }
      const box = trigger.getBoundingClientRect();
      const isBelow = box.top < innerHeight / 2;
      const isAtEnd = box.left + box.width / 2 > innerWidth / 2;
      menu.style.inset = `${isBelow ? `${box.bottom + GAP}px` : "auto"} ${isAtEnd ? `${document.documentElement.clientWidth - box.right}px` : "auto"} ${isBelow ? "auto" : `${innerHeight - box.top + GAP}px`} ${isAtEnd ? "auto" : `${box.left}px`}`;
      menu.style.transformOrigin = `${isAtEnd ? "calc(100% - 22px)" : "22px"} ${isBelow ? "-22px" : "calc(100% + 22px)"}`;
    });
    menu.addEventListener("click", (event) => {
      const source = closest(event, "[data-source]")?.dataset.source;
      if (!source) return;
      menu.hidePopover();
      picker.accept = accepts[source];
      picker.multiple = input.multiple && source !== "camera";
      picker.toggleAttribute("capture", source === "camera");
      picker.click();
    });
    menu.addEventListener("keydown", (event) => {
      const shown = items.filter((item) => !item.hidden);
      const now = indexOfFocused(shown);
      const target = byKey(event, { ArrowDown: now + 1, ArrowUp: now < 0 ? shown.length - 1 : now - 1, Home: 0, End: shown.length - 1 });
      if (target === void 0) return;
      event.preventDefault();
      shown[(target + shown.length) % shown.length].focus();
    });
    menu.addEventListener(
      "toggle",
      (event) => event.newState === "open" && items.find((item) => !item.hidden)?.focus({ focusVisible: trigger.matches(":focus-visible") })
    );
  }

  // src/chat/icons.ts
  var PATHS2 = {
    reply: "M230,200a6,6,0,0,1-12,0,90.1,90.1,0,0,0-90-90H46.49l37.75,37.76a6,6,0,1,1-8.48,8.48l-48-48a6,6,0,0,1,0-8.48l48-48a6,6,0,0,1,8.48,8.48L46.49,98H128A102.12,102.12,0,0,1,230,200Z",
    copy: "M216,34H88a6,6,0,0,0-6,6V82H40a6,6,0,0,0-6,6V216a6,6,0,0,0,6,6H168a6,6,0,0,0,6-6V174h42a6,6,0,0,0,6-6V40A6,6,0,0,0,216,34ZM162,210H46V94H162Zm48-48H174V88a6,6,0,0,0-6-6H94V46H210Z",
    good: "M232.49,81.44A22,22,0,0,0,216,74H158V56a38,38,0,0,0-38-38,6,6,0,0,0-5.37,3.32L76.29,98H32a14,14,0,0,0-14,14v88a14,14,0,0,0,14,14H204a22,22,0,0,0,21.83-19.27l12-96A22,22,0,0,0,232.49,81.44ZM30,200V112a2,2,0,0,1,2-2H74v92H32A2,2,0,0,1,30,200ZM225.92,97.24l-12,96A10,10,0,0,1,204,202H86V105.42l37.58-75.17A26,26,0,0,1,146,56V80a6,6,0,0,0,6,6h64a10,10,0,0,1,9.92,11.24Z",
    bad: "M237.83,157.27l-12-96A22,22,0,0,0,204,42H32A14,14,0,0,0,18,56v88a14,14,0,0,0,14,14H76.29l38.34,76.68A6,6,0,0,0,120,238a38,38,0,0,0,38-38V182h58a22,22,0,0,0,21.83-24.73ZM74,146H32a2,2,0,0,1-2-2V56a2,2,0,0,1,2-2H74Zm149.5,20.62A9.89,9.89,0,0,1,216,170H152a6,6,0,0,0-6,6v24a26,26,0,0,1-22.42,25.75L86,150.58V54H204a10,10,0,0,1,9.92,8.76l12,96A9.89,9.89,0,0,1,223.5,166.62Z",
    again: "M238,56v48a6,6,0,0,1-6,6H184a6,6,0,0,1,0-12h32.55l-30.38-27.8c-.06-.06-.12-.13-.19-.19a82,82,0,1,0-1.7,117.65,6,6,0,0,1,8.24,8.73A93.46,93.46,0,0,1,128,222h-1.28A94,94,0,1,1,194.37,61.4L226,90.35V56a6,6,0,1,1,12,0Z",
    edit: "M225.9,74.78,181.21,30.09a14,14,0,0,0-19.8,0L38.1,153.41a13.94,13.94,0,0,0-4.1,9.9V208a14,14,0,0,0,14,14H92.69a13.94,13.94,0,0,0,9.9-4.1L225.9,94.58a14,14,0,0,0,0-19.8ZM94.1,209.41a2,2,0,0,1-1.41.59H48a2,2,0,0,1-2-2V163.31a2,2,0,0,1,.59-1.41L136,72.48,183.51,120ZM217.41,86.1,192,111.51,144.49,64,169.9,38.58a2,2,0,0,1,2.83,0l44.68,44.69a2,2,0,0,1,0,2.83Z",
    send: "M204.24,116.24a6,6,0,0,1-8.48,0L134,54.49V216a6,6,0,0,1-12,0V54.49L60.24,116.24a6,6,0,0,1-8.48-8.48l72-72a6,6,0,0,1,8.48,0l72,72A6,6,0,0,1,204.24,116.24Z",
    latest: "M204.24,148.24l-72,72a6,6,0,0,1-8.48,0l-72-72a6,6,0,0,1,8.48-8.48L122,201.51V40a6,6,0,0,1,12,0V201.51l61.76-61.75a6,6,0,0,1,8.48,8.48Z",
    search: "M128,26A102,102,0,1,0,230,128,102.12,102.12,0,0,0,128,26Zm81.57,64H169.19a132.58,132.58,0,0,0-25.73-50.67A90.29,90.29,0,0,1,209.57,90ZM218,128a89.7,89.7,0,0,1-3.83,26H171.81a155.43,155.43,0,0,0,0-52h42.36A89.7,89.7,0,0,1,218,128Zm-90,87.83a110,110,0,0,1-15.19-19.45A124.24,124.24,0,0,1,99.35,166h57.3a124.24,124.24,0,0,1-13.46,30.38A110,110,0,0,1,128,215.83ZM96.45,154a139.18,139.18,0,0,1,0-52h63.1a139.18,139.18,0,0,1,0,52ZM38,128a89.7,89.7,0,0,1,3.83-26H84.19a155.43,155.43,0,0,0,0,52H41.83A89.7,89.7,0,0,1,38,128Zm90-87.83a110,110,0,0,1,15.19,19.45A124.24,124.24,0,0,1,156.65,90H99.35a124.24,124.24,0,0,1,13.46-30.38A110,110,0,0,1,128,40.17Zm-15.46-.84A132.58,132.58,0,0,0,86.81,90H46.43A90.29,90.29,0,0,1,112.54,39.33ZM46.43,166H86.81a132.58,132.58,0,0,0,25.73,50.67A90.29,90.29,0,0,1,46.43,166Zm97,50.67A132.58,132.58,0,0,0,169.19,166h40.38A90.29,90.29,0,0,1,143.46,216.67Z",
    think: "M174,232a6,6,0,0,1-6,6H88a6,6,0,0,1,0-12h80A6,6,0,0,1,174,232Zm40-128a85.56,85.56,0,0,1-32.88,67.64A18.23,18.23,0,0,0,174,186v6a14,14,0,0,1-14,14H96a14,14,0,0,1-14-14v-6a18,18,0,0,0-7-14.23h0a85.59,85.59,0,0,1-33-67.24C41.74,57.91,79.39,19.12,125.93,18A86,86,0,0,1,214,104Zm-12,0a74,74,0,0,0-75.79-74C86.17,31,53.78,64.34,54,104.42a73.67,73.67,0,0,0,28.4,57.87A29.92,29.92,0,0,1,94,186v6a2,2,0,0,0,2,2h64a2,2,0,0,0,2-2v-6a30.18,30.18,0,0,1,11.7-23.78A73.59,73.59,0,0,0,202,104Zm-20.08-9A55.58,55.58,0,0,0,137,50.08a6,6,0,1,0-2,11.84C152.38,64.84,167.13,79.6,170.08,97a6,6,0,0,0,5.91,5,6.87,6.87,0,0,0,1-.08A6,6,0,0,0,181.92,95Z",
    read: "M212.24,83.76l-56-56A6,6,0,0,0,152,26H56A14,14,0,0,0,42,40V216a14,14,0,0,0,14,14H200a14,14,0,0,0,14-14V88A6,6,0,0,0,212.24,83.76ZM158,46.48,193.52,82H158ZM200,218H56a2,2,0,0,1-2-2V40a2,2,0,0,1,2-2h90V88a6,6,0,0,0,6,6h50V216A2,2,0,0,1,200,218Zm-34-82a6,6,0,0,1-6,6H96a6,6,0,0,1,0-12h64A6,6,0,0,1,166,136Zm0,32a6,6,0,0,1-6,6H96a6,6,0,0,1,0-12h64A6,6,0,0,1,166,168Z",
    tool: "M224.91,69.75a6,6,0,0,0-9.63-2.16l-41.07,37.9L154.7,101.3l-4.19-19.51,37.9-41.07a6,6,0,0,0-2.16-9.63,70,70,0,0,0-89.77,94.39l-61.39,53c-.11.09-.21.19-.32.3A30,30,0,0,0,77.2,221.23c.11-.11.21-.21.3-.32l53-61.39a70,70,0,0,0,94.39-89.77ZM160,154a58,58,0,0,1-28-7.22,6,6,0,0,0-7.45,1.33L68.57,212.88a18,18,0,0,1-25.45-25.45l64.76-55.94A6,6,0,0,0,109.2,124a58,58,0,0,1,64-84.53L139.58,75.93a6,6,0,0,0-1.45,5.33l5.65,26.35a6,6,0,0,0,4.61,4.61l26.35,5.65a6,6,0,0,0,5.33-1.45L216.49,82.8A58.06,58.06,0,0,1,160,154Z",
    file: "M208.25,123.76a6,6,0,0,1,0,8.49l-82.06,82a54,54,0,0,1-76.36-76.39L149.1,37.14a38,38,0,1,1,53.77,53.72L103.59,191.54a22,22,0,1,1-31.15-31.09l83.28-84.67a6,6,0,0,1,8.56,8.42L81,168.91a10,10,0,1,0,14.11,14.18L194.35,82.4a26,26,0,1,0-36.74-36.8L58.33,146.28a42,42,0,1,0,59.37,59.44l82.06-82A6,6,0,0,1,208.25,123.76Z",
    camera: "M208,58H179.21L165,36.67A6,6,0,0,0,160,34H96a6,6,0,0,0-5,2.67L76.78,58H48A22,22,0,0,0,26,80V192a22,22,0,0,0,22,22H208a22,22,0,0,0,22-22V80A22,22,0,0,0,208,58Zm10,134a10,10,0,0,1-10,10H48a10,10,0,0,1-10-10V80A10,10,0,0,1,48,70H80a6,6,0,0,0,5-2.67L99.21,46h57.57L171,67.33A6,6,0,0,0,176,70h32a10,10,0,0,1,10,10ZM128,90a42,42,0,1,0,42,42A42,42,0,0,0,128,90Zm0,72a30,30,0,1,1,30-30A30,30,0,0,1,128,162Z",
    photos: "M216,42H40A14,14,0,0,0,26,56V200a14,14,0,0,0,14,14H216a14,14,0,0,0,14-14V56A14,14,0,0,0,216,42ZM40,54H216a2,2,0,0,1,2,2V163.57L188.53,134.1a14,14,0,0,0-19.8,0l-21.42,21.42L101.9,110.1a14,14,0,0,0-19.8,0L38,154.2V56A2,2,0,0,1,40,54ZM38,200V171.17l52.58-52.58a2,2,0,0,1,2.84,0L176.83,202H40A2,2,0,0,1,38,200Zm178,2H193.8l-38-38,21.41-21.42a2,2,0,0,1,2.83,0l38,38V200A2,2,0,0,1,216,202ZM146,100a10,10,0,1,1,10,10A10,10,0,0,1,146,100Z"
  };
  var chatIcon = (name, size = 20) => drawIcon(PATHS2[name], size);

  // src/chat/file-chip.ts
  function fileChip(file, ...after) {
    if (!/^image\/(png|jpeg|gif|webp|avif)$/.test(file.type))
      return make("span", { className: "chat-file" }, chatIcon("file", 18), make("span", {}, file.name), ...after);
    const picture = make("img", { alt: file.name, src: URL.createObjectURL(file) });
    picture.addEventListener("load", () => URL.revokeObjectURL(picture.src), { once: true });
    return make("span", { className: "chat-picture" }, picture, ...after);
  }

  // src/chat/words.ts
  var english = {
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
    lost: "The connection was lost"
  };
  var hebrew = {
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
    lost: "החיבור נותק"
  };
  var words = { ...english };
  var language;
  function setWords(root, own = {}) {
    language = root.closest("[lang]")?.getAttribute("lang") || void 0;
    Object.assign(words, language?.startsWith("he") ? hebrew : english, own);
  }
  var fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
  var countSources = (count) => count === 1 ? words.oneSource : fill(words.manySources, { count });
  var countSeconds = (time) => {
    const count = Math.max(1, Math.round(time / 1e3));
    return count === 1 ? words.oneSecond : fill(words.manySeconds, { count });
  };
  var isRightToLeft = (text) => /^[^\p{L}]*[\p{Script=Hebrew}\p{Script=Arabic}]/u.test(text);
  var format = (options) => (at) => new Intl.DateTimeFormat(language, options).format(at);
  var formatTime = format({ hour: "numeric", minute: "2-digit" });
  var formatFull = format({ dateStyle: "full", timeStyle: "short" });
  function formatDay(at) {
    const start = (day) => new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
    const days = Math.round((start(at) - start(/* @__PURE__ */ new Date())) / 864e5);
    if (days < -1) return format({ weekday: "long", day: "numeric", month: "long" })(at);
    const text = new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(days, "day");
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  // src/chat/composer.ts
  var TOUCH = matchMedia("(pointer: coarse)");
  function createComposer({ placeholder = words.placeholder, modes = [], accept }, { onSend, onStop }) {
    const text = make("textarea", {
      rows: 1,
      placeholder,
      dir: "auto",
      "aria-label": placeholder,
      enterkeyhint: TOUCH.matches ? "enter" : "send"
    });
    const about = make("div", { className: "chat-about", hidden: true });
    const fileList = make("div", { className: "chat-files", hidden: true });
    const press = make("button", { className: "icon-button button-main chat-send", type: "submit" });
    const row = make("div", { className: "chat-buttons" });
    const element = make("form", { className: "chat-box glass" }, about, fileList, text, row);
    let isBusy = false;
    let now = null;
    let files = [];
    const update = () => {
      text.dir = !text.value && isRightToLeft(placeholder) ? "rtl" : "auto";
      const isEmpty = !text.value.trim() && !files.length;
      press.disabled = !isBusy && isEmpty;
      const name = isBusy ? words.stop : words.send;
      if (press.getAttribute("aria-label") === name) return;
      press.setAttribute("aria-label", name);
      press.replaceChildren(isBusy ? make("span", { className: "chat-stop" }) : chatIcon("send", 22));
    };
    const setAbout = (next) => {
      now = next;
      about.hidden = !next;
      if (!next) return about.replaceChildren();
      const close = make(
        "button",
        { className: "chat-small", type: "button", "aria-label": next.kind === "edit" ? words.noEdit : words.noReply },
        icon("close", 16)
      );
      close.addEventListener("click", () => {
        next.onClose?.();
        setAbout(null);
        text.focus();
      });
      about.replaceChildren(chatIcon(next.kind, 18), make("span", { dir: "auto" }, next.kind === "edit" ? words.editing : next.text), close);
    };
    const drawFiles = () => {
      fileList.hidden = !files.length;
      fileList.replaceChildren(
        ...files.map((file) => {
          const remove = make(
            "button",
            { className: "chat-small", type: "button", "aria-label": fill(words.remove, { name: file.name }) },
            icon("close", 16)
          );
          remove.addEventListener("click", () => {
            files = files.filter((other) => other !== file);
            drawFiles();
            text.focus();
          });
          return fileChip(file, remove);
        })
      );
      update();
    };
    const toggles = modes.map(({ name, label, icon: kind }) => {
      const toggle = make(
        "button",
        { className: "chat-mode", type: "button", "aria-pressed": "false", value: name },
        chatIcon(kind, 18),
        make("span", {}, label),
        icon("close", 14)
      );
      toggle.addEventListener("click", () => {
        setMode(toggle, toggle.getAttribute("aria-pressed") !== "true");
        haptic("tick");
      });
      return toggle;
    });
    const choices = modes.map(({ label, icon: kind }, index) => {
      const choice = make(
        "button",
        { type: "button", role: "menuitemcheckbox", "aria-checked": "false" },
        make("span", { className: "add-icon" }, chatIcon(kind, 24)),
        make("span", {}, label),
        icon("check", 18)
      );
      choice.addEventListener("click", () => {
        toggles[index].click();
        choice.closest("[popover]")?.hidePopover();
      });
      return choice;
    });
    function setMode(toggle, isOn) {
      toggle.setAttribute("aria-pressed", String(isOn));
      choices[toggles.indexOf(toggle)].setAttribute("aria-checked", String(isOn));
    }
    if (accept !== void 0 || modes.length)
      row.append(
        ...plusButton(element, accept, choices, (added) => {
          files = [...files, ...added];
          drawFiles();
        })
      );
    row.append(make("div", { className: "chat-modes" }, ...toggles), press);
    text.addEventListener("input", update);
    text.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && now) {
        event.preventDefault();
        event.stopPropagation();
        now.onClose?.();
        setAbout(null);
      }
      if (event.key !== "Enter" || event.shiftKey || event.isComposing || TOUCH.matches) return;
      event.preventDefault();
      if (!isBusy) element.requestSubmit();
    });
    element.addEventListener("submit", (event) => {
      event.preventDefault();
      if (isBusy) return onStop();
      const words2 = text.value.trim();
      if (!words2 && !files.length) return;
      const draft = {
        text: words2,
        about: now?.kind === "reply" ? now.text : null,
        modes: toggles.filter((toggle) => toggle.getAttribute("aria-pressed") === "true").map(({ value }) => value),
        files
      };
      text.value = "";
      files = [];
      drawFiles();
      for (const toggle of toggles) setMode(toggle, false);
      onSend(draft);
      setAbout(null);
      if (TOUCH.matches) text.blur();
    });
    element.addEventListener("click", ({ target }) => (target === element || target === row) && text.focus());
    update();
    return {
      element,
      setAbout,
      setBusy(next) {
        isBusy = next;
        update();
      },
      write(words2) {
        text.value = words2;
        update();
        text.focus();
      },
      read: () => text.value,
      focus: () => text.focus()
    };
  }
  function plusButton(root, accept, choices, add) {
    const hasFiles = accept !== void 0;
    const name = choices.length ? words.add : words.addFiles;
    const input = make("input", { type: "file", accept: accept ?? "", multiple: true, hidden: true });
    input.addEventListener("change", () => {
      add([...input.files ?? []]);
      input.value = "";
    });
    const row = (source, kind, label) => make(
      "button",
      { type: "button", role: "menuitem", "data-source": source },
      make("span", { className: "add-icon" }, chatIcon(kind, 24)),
      make("span", {}, label)
    );
    const button = make("button", { className: "icon-button", type: "button", "data-add": "", "aria-label": name }, icon("plus"));
    const menu = make(
      "div",
      { className: "add-menu glass", popover: "auto", role: "menu", "aria-label": name },
      ...hasFiles ? [row("camera", "camera", words.camera), row("photos", "photos", words.photos), row("files", "file", words.files)] : [],
      make("div", { className: "chat-extra", role: "none" }, ...choices)
    );
    const holder = make("span", { className: "chat-plus" }, button, menu, input);
    holder.toggleAttribute("data-modes-only", !hasFiles);
    root.append(holder);
    setUpAddMenu(holder, input, add);
    return [holder];
  }

  // src/chat/markdown.ts
  var INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\[(\d{1,2})\]/g;
  function inline(text, sources) {
    const nodes = [];
    let last = 0;
    for (const match of text.matchAll(INLINE)) {
      const [whole, bold, code, label, address, number] = match;
      const before = text.slice(last, match.index);
      const word = number ? before.match(/\S+\s*$/)?.[0] ?? "" : "";
      nodes.push(before.slice(0, before.length - word.length));
      last = match.index + whole.length;
      if (bold) nodes.push(make("strong", {}, bold));
      else if (code) nodes.push(make("code", {}, code));
      else if (address) nodes.push(link(address, label));
      else {
        const source = sources[Number(number) - 1];
        if (!source) {
          nodes.push(word);
          continue;
        }
        const cite = link(source.url, number);
        cite.className = "chat-cite";
        cite.dataset.tip = source.title;
        cite.setAttribute("aria-label", fill(words.sourceName, { count: number, name: source.title }));
        nodes.push(make("span", { className: "chat-keep" }, word, cite));
      }
    }
    nodes.push(text.slice(last));
    return nodes;
  }
  var link = (address, text) => make("a", { href: address, target: "_blank", rel: "noopener noreferrer" }, text);
  var hideHalf = (text) => {
    const line = text.slice(text.lastIndexOf("\n") + 1);
    const isOpen = (line.match(/\*\*/g)?.length ?? 0) % 2 === 1;
    const trimmed = text.replace(/\[[^\]]*$|\[[^\]]*\]\([^)]*$|(?<!\*)\*$/, "");
    return isOpen ? trimmed.replace(/\*\*(?=[^*]*$)/, "") : trimmed;
  };
  function toBlocks(text) {
    const blocks = [];
    const add = (kind, lines2, draw2) => blocks.push({ key: `${kind}
${lines2.join("\n")}`, draw: draw2 });
    const lines = text.split("\n");
    for (let at = 0; at < lines.length; ) {
      const take = (is) => {
        const start = at;
        while (at < lines.length && is(lines[at])) at++;
        return lines.slice(start, at);
      };
      const line = lines[at];
      if (!line.trim()) at++;
      else if (line.startsWith("```")) {
        at++;
        const code = take((next) => !next.startsWith("```"));
        at++;
        add("code", code, () => make("pre", { dir: "ltr", tabIndex: 0 }, make("code", {}, code.join("\n"))));
      } else if (/^#{1,4} /.test(line)) {
        at++;
        add("title", [line], (sources) => make("h3", { dir: "auto" }, ...inline(line.replace(/^#+ /, ""), sources)));
      } else if (/^\s*(-|\*|\d+\.) /.test(line)) {
        const isNumbered = /^\s*\d/.test(line);
        const items = take((next) => /^\s*(-|\*|\d+\.) /.test(next));
        add(
          "list",
          items,
          (sources) => make(
            isNumbered ? "ol" : "ul",
            { dir: "auto", ...isNumbered && { start: Number.parseInt(line, 10) } },
            ...items.map((item) => make("li", {}, ...inline(item.replace(/^\s*(-|\*|\d+\.) /, ""), sources)))
          )
        );
      } else if (line.startsWith("|")) {
        const rows = take((next) => next.startsWith("|")).filter((row) => !/^\|[\s:|-]+\|?$/.test(row));
        const cells = (row) => row.replace(/^\||\|$/g, "").split("|");
        add(
          "table",
          rows,
          (sources) => make(
            "div",
            { className: "chat-table", tabIndex: 0 },
            make(
              "table",
              { dir: "auto" },
              ...rows.map(
                (row, index) => make("tr", {}, ...cells(row).map((cell) => make(index ? "td" : "th", {}, ...inline(cell.trim(), sources))))
              )
            )
          )
        );
      } else {
        const words2 = take((next) => Boolean(next.trim()) && !/^(```|#{1,4} |\s*(-|\*|\d+\.) |\|)/.test(next));
        if (!words2.length) words2.push(lines[at++]);
        add("text", words2, (sources) => make("p", { dir: "auto" }, ...inline(words2.join(" "), sources)));
      }
    }
    return blocks;
  }
  var plainText = (host) => [...host.querySelectorAll("h3, p, li, tr, pre")].map((part) => {
    const words2 = part.cloneNode(true);
    for (const cite of words2.querySelectorAll(".chat-cite")) cite.remove();
    return [...part.matches("tr") ? words2.children : [words2]].map((word) => word.textContent?.trim()).join(" ");
  }).join(" ");
  function endOfReady(text) {
    let end = 0;
    let isCode = false;
    for (let at = 0; at < text.length; ) {
      const next = text.indexOf("\n", at);
      if (next < 0) break;
      const line = text.slice(at, next);
      if (line.startsWith("```")) isCode = !isCode;
      if (!line && !isCode) end = next + 1;
      at = next + 1;
    }
    return end;
  }
  function createText(host) {
    let ready = 0;
    let kept = 0;
    let sourceCount = 0;
    let shown = [];
    return (text, sources, isWriting) => {
      if (sources.length !== sourceCount) {
        sourceCount = sources.length;
        ready = kept = 0;
        shown = [];
      }
      const draw2 = (part) => {
        const blocks = toBlocks(part);
        for (const [index, block] of blocks.entries()) {
          if (shown[kept + index] === block.key) continue;
          shown[kept + index] = block.key;
          const element = block.draw(sources);
          const old = host.children[kept + index];
          if (old) old.replaceWith(element);
          else host.append(element);
        }
        return blocks.length;
      };
      const end = ready + endOfReady(text.slice(ready));
      kept += draw2(text.slice(ready, end));
      ready = end;
      const rest = text.slice(ready);
      const count = kept + draw2(isWriting ? hideHalf(rest) : rest);
      shown.length = count;
      while (host.children.length > count) host.lastElementChild?.remove();
    };
  }

  // src/chat/press-menu.ts
  var HOLD = 420;
  var EDGE = 12;
  function setUpPressMenu(root) {
    const menu = make("div", { className: "add-menu glass", popover: "auto", role: "menu", "aria-label": words.message });
    document.body.append(menu);
    let timer;
    let from = { x: 0, y: 0 };
    let isHeld = false;
    const open = (message) => {
      const rows = [...message.querySelectorAll(".chat-actions button")].map((action) => {
        const picture = action.querySelector("svg")?.cloneNode(true);
        const row = make(
          "button",
          { type: "button", role: "menuitem" },
          make("span", { className: "add-icon" }, ...picture ? [picture] : []),
          make("span", {}, action.getAttribute("aria-label") ?? "")
        );
        row.addEventListener("click", () => {
          menu.hidePopover();
          action.click();
        });
        return row;
      });
      menu.replaceChildren(...rows);
      menu.showPopover();
      const box = message.getBoundingClientRect();
      const height = menu.offsetHeight;
      const hasRoom = box.bottom + EDGE + height < innerHeight - EDGE;
      const top = hasRoom ? box.bottom + EDGE : Math.max(EDGE, box.top - EDGE - height);
      const isLeft = message.matches("[dir='rtl'] *");
      menu.style.inset = isLeft ? `${top}px auto auto ${EDGE}px` : `${top}px ${EDGE}px auto auto`;
      menu.style.transformOrigin = `${isLeft ? "32px" : "calc(100% - 32px)"} ${hasRoom ? "0" : "100%"}`;
    };
    root.addEventListener("pointerdown", (event) => {
      clearTimeout(timer);
      isHeld = false;
      const message = closest(event, ".chat-mine");
      if (event.pointerType !== "touch" || !message) return;
      from = { x: event.clientX, y: event.clientY };
      timer = setTimeout(() => {
        isHeld = true;
        haptic("press");
      }, HOLD);
    });
    root.addEventListener("pointermove", (event) => {
      if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > 8) clearTimeout(timer);
    });
    root.addEventListener("pointercancel", () => clearTimeout(timer));
    root.addEventListener("touchend", (event) => {
      clearTimeout(timer);
      const message = closest(event, ".chat-mine");
      if (isHeld && message) {
        event.preventDefault();
        open(message);
      }
      isHeld = false;
    });
    root.addEventListener("contextmenu", (event) => {
      if (closest(event, ".chat-mine") && matchMedia("(hover: none)").matches) event.preventDefault();
    });
  }

  // src/chat/swipe.ts
  var CATCH = 56;
  var MOST = 76;
  function setUpSwipe(root, onReply) {
    let message = null;
    let from = { x: 0, y: 0 };
    let moved = 0;
    const mark = make("span", { className: "chat-pull", "aria-hidden": "true" }, chatIcon("reply", 18));
    const end = (isReply) => {
      if (!message) return;
      message.style.removeProperty("--pull");
      message.removeAttribute("data-pulled");
      mark.remove();
      if (isReply && moved >= CATCH) onReply(message);
      message = null;
      moved = 0;
    };
    root.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "touch" || closest(event, "pre, .chat-table, button, a")) return;
      message = closest(event, ".chat-mine, .chat-theirs");
      from = { x: event.clientX, y: event.clientY };
    });
    root.addEventListener("pointermove", (event) => {
      if (!message) return;
      const x = event.clientX - from.x;
      if (!moved && (x < 10 || Math.abs(event.clientY - from.y) > x)) return;
      if (!moved) message.append(mark);
      const before = moved;
      moved = Math.max(1, Math.min(MOST, x));
      message.dataset.pulled = String(moved >= CATCH);
      message.style.setProperty("--pull", `${moved}px`);
      if (before < CATCH && moved >= CATCH) haptic("press");
    });
    root.addEventListener("pointerup", () => end(true));
    root.addEventListener("pointercancel", () => end(false));
  }

  // src/chat/steps.ts
  var READABLE = 500;
  function createSteps(say) {
    const now = make("span", { dir: "auto" }, words.thinking);
    const spinner = make("span", { className: "spinner", "aria-hidden": "true" });
    const id = `steps-${crypto.randomUUID()}`;
    const line = make(
      "button",
      { className: "chat-now", type: "button", "aria-expanded": "false", "aria-controls": id, disabled: true },
      spinner,
      now,
      icon("down", 16)
    );
    const list = make("ol", { id, className: "chat-steps", hidden: true });
    const element = make("div", { className: "chat-work" }, line, list);
    const steps = /* @__PURE__ */ new Map();
    const began = performance.now();
    let changed = 0;
    let timer;
    let isDone = false;
    line.addEventListener("click", () => {
      list.hidden = !list.hidden;
      line.setAttribute("aria-expanded", String(!list.hidden));
    });
    return {
      element,
      add(step) {
        if (isDone) return;
        steps.set(step.id, step);
        list.replaceChildren(
          ...[...steps.values()].map(
            ({ kind, text, detail }) => make(
              "li",
              {},
              chatIcon(kind, 18),
              make("span", {}, text),
              ...detail ? [make("span", { className: "quiet", dir: "auto" }, detail)] : []
            )
          )
        );
        line.disabled = false;
        clearTimeout(timer);
        timer = setTimeout(
          () => {
            if (now.textContent === step.text) return;
            now.textContent = step.text;
            changed = performance.now();
            say(step.text);
          },
          Math.max(0, changed + READABLE - performance.now())
        );
      },
      finish(sources) {
        if (isDone) return;
        isDone = true;
        clearTimeout(timer);
        spinner.remove();
        if (!steps.size) return element.remove();
        const time = countSeconds(performance.now() - began);
        now.textContent = fill(sources ? words.read : words.thought, { time, sources: countSources(sources) });
      }
    };
  }

  // src/chat/turn.ts
  var small = (kind, name, onPress) => {
    const button = make("button", { className: "chat-small", type: "button", "aria-label": name, "data-tip": name }, chatIcon(kind, 18));
    button.addEventListener("click", () => onPress(button));
    return button;
  };
  var copy = (read) => small("copy", words.copy, async (button) => {
    await navigator.clipboard.writeText(read());
    haptic("tick");
    button.replaceChildren(icon("check", 18));
    setTimeout(() => button.replaceChildren(chatIcon("copy", 18)), 1500);
  });
  var timeOf = (at) => make("time", { className: "chat-time", dateTime: at.toISOString(), "data-tip": formatFull(at) }, formatTime(at));
  function createTurn(draft, actions, askedAt = /* @__PURE__ */ new Date()) {
    const bubble = make("div", { className: "chat-bubble", dir: "auto" }, draft.text);
    const mine = make("article", { className: "chat-mine" }, make("h2", { className: "chat-who" }, words.question));
    if (draft.about) {
      const about = make(
        "button",
        { className: "chat-quote", type: "button" },
        chatIcon("reply", 16),
        make("span", { dir: "auto" }, draft.about)
      );
      about.addEventListener("click", actions.onFind);
      mine.append(about);
    }
    if (draft.files.length) mine.append(...draft.files.map((file) => fileChip(file)));
    const mineActions = make(
      "div",
      { className: "chat-actions" },
      small("reply", words.reply, () => actions.onReply(mine, draft.text)),
      copy(() => draft.text),
      small("edit", words.edit, actions.onEdit)
    );
    if (draft.text) mine.append(make("div", { className: "chat-line" }, mineActions, bubble));
    mine.append(timeOf(askedAt));
    const theirs = make("article", { className: "chat-theirs" });
    const element = make("section", { className: "chat-turn" }, mine, theirs);
    if (isRightToLeft(draft.text)) element.dir = "rtl";
    let text = "";
    let sources = [];
    let questions = [];
    let steps = createSteps(actions.say);
    let drawText = createText(make("div"));
    let frame = 0;
    let body = make("div");
    const start = () => {
      cancelAnimationFrame(frame);
      text = "";
      sources = [];
      questions = [];
      steps = createSteps(actions.say);
      body = make("div", { className: "chat-text" });
      drawText = createText(body);
      theirs.replaceChildren(make("h2", { className: "chat-who" }, words.answer), steps.element, body);
    };
    const draw2 = (isWriting) => {
      frame = 0;
      drawText(text, sources, isWriting);
    };
    return {
      element,
      mine,
      theirs,
      draft,
      askedAt,
      start,
      read: () => text,
      add(event) {
        if (event.type === "step") steps.add(event.step);
        else if (event.type === "questions") questions = event.questions.slice(0, 3);
        else {
          if (event.type === "sources") sources = event.sources.filter(({ url }) => /^https?:\/\//.test(url) && URL.canParse(url));
          else {
            if (!text && event.text.trim()) steps.finish(sources.length);
            text += event.text;
          }
          frame ||= requestAnimationFrame(() => draw2(true));
        }
      },
      finish(ending, answeredAt = /* @__PURE__ */ new Date()) {
        cancelAnimationFrame(frame);
        draw2(false);
        steps.finish(sources.length);
        if (ending.kind !== "done") {
          const reason = ending.kind === "failed" ? ending.reason : words.stopped;
          const again = make("button", { className: "button button-small", type: "button" }, make("span", {}, words.again));
          again.addEventListener("click", actions.onRetry);
          theirs.append(make("div", { className: "chat-end" }, make("span", { className: "quiet" }, reason), again));
          actions.say(reason);
        } else actions.say(plainText(body));
        if (ending.kind === "failed") return;
        if (sources.length) theirs.append(sourceList(sources));
        if (text) theirs.append(answerActions(ending.kind === "done", answeredAt));
        if (questions.length && ending.kind === "done") theirs.append(nextQuestions());
      }
    };
    function answerActions(isDone, at) {
      const rates = actions.onRate ? ["good", "bad"].map(
        (rate) => small(rate, rate === "good" ? words.good : words.bad, (button) => {
          const isOn = button.getAttribute("aria-pressed") !== "true";
          for (const other of rates) other.setAttribute("aria-pressed", "false");
          button.setAttribute("aria-pressed", String(isOn));
          actions.onRate?.(isOn ? rate : null, text);
        })
      ) : [];
      for (const rate of rates) rate.setAttribute("aria-pressed", "false");
      return make(
        "div",
        { className: "chat-actions" },
        copy(() => text),
        small("reply", words.reply, () => actions.onReply(theirs, plainText(body))),
        ...rates,
        ...isDone ? [small("again", words.again, actions.onRetry)] : [],
        timeOf(at)
      );
    }
    function nextQuestions() {
      const rows = questions.map((question) => {
        const row = make("button", { className: "chat-next", type: "button", dir: "auto" }, question);
        row.addEventListener("click", () => actions.onAsk(question));
        return row;
      });
      return make("div", { className: "chat-questions" }, ...rows);
    }
  }
  function sourceList(sources) {
    const rows = sources.map(({ title, url }) => {
      const name = new URL(url).hostname.replace(/^www\./, "");
      return make(
        "li",
        {},
        make(
          "a",
          { href: url, target: "_blank", rel: "noopener noreferrer" },
          make("span", { dir: "auto" }, title),
          make("span", { className: "quiet" }, name)
        )
      );
    });
    return make(
      "details",
      { className: "chat-sources" },
      make("summary", {}, chatIcon("search", 18), make("span", {}, countSources(sources.length)), icon("down", 16)),
      make("ol", {}, ...rows)
    );
  }

  // src/chat/chat.ts
  var CALM = matchMedia("(prefers-reduced-motion: reduce)");
  var SILENCE = 9e4;
  var TOP = 76;
  function createChat(root, options) {
    setWords(root, options.words);
    const { send, title = words.title, suggestions = [], history = [], onRate } = options;
    const turns = [];
    let running = null;
    let silence;
    let repliedTo = null;
    const found = /* @__PURE__ */ new WeakMap();
    let editing = null;
    const status = make("p", { className: "chat-who", role: "status" });
    const say = (text) => {
      status.textContent = text;
    };
    const composer = createComposer(options, { onSend, onStop: () => finish({ kind: "stopped" }) });
    const latest = make(
      "button",
      { className: "icon-button glass chat-latest", type: "button", "aria-label": words.toEnd, hidden: true },
      chatIcon("latest", 22)
    );
    const quote = make(
      "button",
      { className: "button button-small glass chat-pick", type: "button", hidden: true },
      chatIcon("reply", 18),
      make("span", {}, words.reply)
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
        })
      )
    );
    const list = make("div", { className: "chat-list", role: "log", "aria-live": "off", "aria-label": words.chat }, empty);
    const page = make("div", { className: "chat-page", tabIndex: -1 }, list);
    const foot = make("div", { className: "chat-foot" }, latest, composer.element);
    root.classList.add("chat");
    root.append(page, foot, quote, status);
    const ask = (text) => onSend({ text, about: null, modes: [], files: [] });
    function onSend(draft) {
      if (running) finish({ kind: "stopped" });
      if (editing) {
        for (const old of turns.splice(turns.indexOf(editing))) old.element.remove();
        editing = null;
      }
      const turn = addTurn(draft, /* @__PURE__ */ new Date());
      found.set(turn, repliedTo);
      repliedTo = null;
      haptic("tick");
      void run(turn);
    }
    function addTurn(draft, at) {
      empty.remove();
      const turn = createTurn(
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
          onFind: () => find(found.get(turn) ?? null)
        },
        at
      );
      const day = formatDay(at);
      const before = turns.at(-1)?.askedAt;
      if (before ? formatDay(before) !== day : day !== formatDay(/* @__PURE__ */ new Date()))
        turn.element.prepend(make("p", { className: "chat-day", dir: "auto" }, day));
      turns.push(turn);
      list.append(turn.element);
      return turn;
    }
    async function run(turn) {
      const stop = new AbortController();
      const mine = { turn, stop };
      running = mine;
      turn.start();
      composer.setBusy(true);
      say(words.thinking);
      goTo(turn);
      const messages = [];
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
          if (running !== mine) return;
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
    function finish(ending) {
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
    function goTo(turn) {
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
      { passive: true }
    );
    function reply(message, text) {
      repliedTo = message;
      editing = null;
      composer.setAbout({
        kind: "reply",
        text: text.trim().replace(/\s+/g, " ").slice(0, 600),
        onClose: () => {
          repliedTo = null;
        }
      });
      composer.focus();
    }
    function edit(turn) {
      const draft = composer.read();
      editing = turn;
      composer.setAbout({
        kind: "edit",
        text: "",
        onClose: () => {
          editing = null;
          composer.write(draft);
        }
      });
      composer.write(turn.draft.text);
    }
    function find(message) {
      if (!message?.isConnected) return;
      message.scrollIntoView({ block: "center", behavior: CALM.matches ? "instant" : "smooth" });
      message.dataset.found = "";
      setTimeout(() => message.removeAttribute("data-found"), 1600);
    }
    setUpSwipe(list, (message) => {
      const answer = message.querySelector(".chat-text");
      reply(message, answer ? plainText(answer) : message.querySelector(".chat-bubble")?.textContent ?? "");
    });
    setUpPressMenu(list);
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
          const message = host.closest(".chat-theirs");
          if (message) reply(message, selection.toString());
          selection.removeAllRanges();
          quote.hidden = true;
        };
      });
    });
    quote.addEventListener("pointerdown", (event) => event.preventDefault());
    const measure = () => {
      const view = window.visualViewport;
      const keyboard = view && view.scale === 1 ? Math.max(0, innerHeight - view.height - view.offsetTop) : 0;
      root.parentElement?.style.setProperty("--bar", `${page.offsetWidth - page.clientWidth}px`);
      root.style.setProperty("--keyboard", `${keyboard}px`);
      root.style.setProperty("--foot", `${foot.offsetHeight}px`);
      root.style.setProperty("--room", `${page.clientHeight - foot.offsetHeight - keyboard}px`);
      showLatest();
    };
    new ResizeObserver(measure).observe(foot);
    new ResizeObserver(measure).observe(page);
    window.visualViewport?.addEventListener("resize", measure);
    measure();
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
      }
    };
  }

  // src/chat/read-events.ts
  async function* readChatEvents(response) {
    if (response.status === 429) throw new Error("Too many questions, wait a minute");
    if (!response.ok || !response.body) throw new Error("The answer could not start");
    let rest = "";
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    while (true) {
      const { value, done } = await reader.read();
      const lines = (rest + (value ?? "")).split("\n");
      rest = done ? "" : lines.pop() ?? "";
      for (const line of lines) if (line.trim()) yield JSON.parse(line);
      if (done) return;
    }
  }

  // src/chat/index.ts
  /*! A chat with an AI. It needs starter.js and starter.css. See references/chat.md.
  createChat(element, options)   the whole chat: questions, thinking steps, answers, sources, replies and the message box
  readChatEvents(response)       turns the answer of your server into events for the chat */
  Object.assign(window, { createChat, readChatEvents });
})();
