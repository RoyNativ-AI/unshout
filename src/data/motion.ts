export const STILL = matchMedia("(prefers-reduced-motion: reduce)");

// Calls step(0 to 1) until the move is over. A new move on the same thing replaces the old one.
export function mover(length: number) {
  let frame = 0;
  return (step: (part: number) => void) => {
    cancelAnimationFrame(frame);
    if (STILL.matches) return step(1);
    const start = performance.now();
    const next = () => {
      const time = Math.min(1, (performance.now() - start) / length);
      step(time === 1 ? 1 : 1 - Math.exp(-6 * time) * (1 + 6 * time)); // a spring with no bounce
      if (time < 1) frame = requestAnimationFrame(next);
    };
    next();
  };
}
