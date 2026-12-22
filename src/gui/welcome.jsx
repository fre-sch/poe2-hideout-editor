/**
 * What a first visitor is greeted with, once. How anything works is the
 * manual's to say, and this does not grow with the features. see
 * decisions/help-dialog.
 *
 * A native `<dialog>`: Bootstrap's modal needs Bootstrap's JavaScript, which
 * index.html does not load.
 */

import { useEffect, useRef } from "preact/hooks";

import * as state from "../state.js";

export function WelcomeDialog() {
  const dialog = useRef(null);
  const shown = state.showWelcome.value;

  // `showModal` is what makes it modal; the `open` attribute alone does not.
  useEffect(() => {
    if (shown) dialog.current.showModal();
  }, [shown]);

  if (!shown) return null;
  return (
    // `onClose` because Escape closes the element without asking.
    <dialog class="modal-box" ref={dialog} onClose={state.dismissWelcome}>
      <h2>Welcome to the PoE2 Hideout Editor</h2>
      <p>
        Load a .hideout file exported from the game, or start a new one. Export
        it when you are done, and import it in the game.
      </p>
      <ul class="ps-3 mb-3">
        <li>Select, move and rotate many doodads at once.</li>
        <li>Place doodads along lines, curves, ellipses and grids.</li>
        <li>Organise a hideout in layers and groups.</li>
        <li>What you work on is kept in this browser.</li>
      </ul>
      <form method="dialog" class="d-flex justify-content-end gap-2">
        <button
          type="submit"
          class="btn btn-primary btn-sm"
          onClick={() => (state.showManual.value = true)}
        >
          <i class="bi bi-book"></i> Open the manual
        </button>
        <button type="submit" class="btn btn-secondary btn-sm">
          Close
        </button>
      </form>
    </dialog>
  );
}
