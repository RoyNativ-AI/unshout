// A short vibration for the few moments a hand should feel (A53). Android browsers play it. Safari on iPhone has no such
// function, there only a real <input type="checkbox" switch> is felt, and the system plays it by itself.
const PATTERNS = {
  tick: [10], // a value moved one step: a switch, a tab under the finger, a stepper
  press: [18], // something was caught: a long press, a sheet that will close when it is let go
  success: [12, 70, 20], // paid, saved, sent
  error: [24, 60, 24, 60, 24], // declined, not saved
};

export function haptic(kind: keyof typeof PATTERNS) {
  const isOff = document.documentElement.dataset.haptics === "off"; // the product's own setting
  if (isOff || !matchMedia("(pointer: coarse)").matches || !navigator.userActivation?.hasBeenActive) return;
  navigator.vibrate?.(PATTERNS[kind]);
}
