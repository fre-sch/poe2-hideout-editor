/**
 * The small shapes more than one sidebar section draws.
 *
 * Here rather than in the section that draws most of them, because the layer
 * actions bar is filled from two files -- `layers.jsx` and `arrays.jsx` -- and
 * one importing the other for a button shape would make a cycle out of a
 * borrowed detail. The same two files name doodads, and a mark on a name has to
 * read the same in both.
 */

import * as variation from "../hideout/variation.js";
import { unknownHash } from "../table.js";

/** An icon button: one slot of a bar of actions. */
export function ActionButton({ icon, extra = "", title, disabled, onClick }) {
  return (
    <button
      type="button"
      class={`btn btn-sm btn-link ${extra}`}
      title={title}
      disabled={disabled}
      onClick={onClick}
    >
      <i class={`bi ${icon}`}></i>
    </button>
  );
}

/**
 * Mirrored or not, and a click to change it.
 *
 * Offered whatever the table knows, being a bit rather than an index into
 * anything. The button reads as pressed when it is on, so the state is the
 * button's own look and not a second thing to read.
 */
export function MirrorButton({ fv, onClick }) {
  const mirrored = variation.mirrored(fv);
  return (
    <button
      type="button"
      class={`btn btn-sm ${mirrored ? "btn-primary" : "btn-outline-secondary"}`}
      aria-pressed={mirrored}
      title={mirrored ? "Mirrored. Click to unmirror." : "Click to mirror."}
      onClick={onClick}
    >
      <i class="bi bi-symmetry-vertical"></i>
    </button>
  );
}

/**
 * How many doodads a button is about to take with it. A count and not the
 * sentence: the sentence is in the button's `title`, and a label that grows by a
 * clause rewraps its row and moves every section below it -- which is the
 * sidebar shifting under the hand that made the selection.
 */
export function SelectionBadge({ count }) {
  if (count === 0) return null;
  return <span class="badge text-bg-light ms-1">{count}</span>;
}

export const UNKNOWN_HASH_TITLE =
  "No doodad table names this hash, so the name is the one the file was " +
  "written with -- in whatever language and whatever patch that was.";

/**
 * What a name that came from the file rather than from the table is marked
 * with, wherever the sidebar names a doodad. see t60.
 *
 * The hash, being the only other identity the doodad has and the one thing a
 * player can look it up by; the wording is the hideout type selector's. Muted
 * and never a warning -- nothing is wrong with the doodad.
 *
 * It does not shrink, the name beside it does: a mark cut off by an ellipsis is
 * read as part of the name.
 */
export function UnknownHashMark({ doodad }) {
  if (!unknownHash(doodad)) return null;
  return (
    <span class="unknown-hash" title={UNKNOWN_HASH_TITLE}>
      unknown hash {doodad.hash}
    </span>
  );
}
