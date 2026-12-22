/**
 * Scrolls a list while something dragged is held near its top or bottom edge.
 * Browsers do not reliably do that inside a box of its own. see t78.
 */

/** How close to an edge scrolls, and the most it scrolls per frame, in px. */
const EDGE = 28;
const FASTEST = 9;

let list = null;
let speed = 0;
let frame = null;

/** The pointer is over the list at this height, which a held drag repeats. */
export function follow(element, y) {
  const { top, bottom } = element.getBoundingClientRect();
  list = element;
  speed = speedAt(y - top, bottom - y);
  if (speed === 0) {
    stop();
    return;
  }
  frame ??= requestAnimationFrame(step);
}

export function stop() {
  cancelAnimationFrame(frame);
  frame = null;
}

function step() {
  list.scrollTop += speed;
  frame = requestAnimationFrame(step);
}

/** Faster the closer to the edge. */
export function speedAt(fromTop, fromBottom) {
  if (fromTop < EDGE) return -FASTEST * closeness(fromTop);
  if (fromBottom < EDGE) return FASTEST * closeness(fromBottom);
  return 0;
}

function closeness(distance) {
  return Math.min(1, 1 - distance / EDGE);
}
