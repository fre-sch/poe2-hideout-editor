/**
 * What a first visitor is greeted with, once. How anything works is the
 * manual's to say, and this does not grow with the features. see
 * decisions/help-dialog.
 *
 * A native `<dialog>`, which brings its own focus and Escape.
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
    <dialog
      class="modal-box welcome"
      ref={dialog}
      onClose={state.dismissWelcome}
    >
      <h2>Welcome to the PoE2 Hideout Editor</h2>
      {/* Also what search engines are given, in index.html. */}
      <p class="welcome-lead">
        A free Path of Exile 2 hideout editor, that requires no login, does not
        spy on you, shows you no ads, keeps all your data your own.
      </p>
      <p>
        Load a .hideout file exported from the game, or start a new one. Export
        it when you are done, and import it in the game.
      </p>
      <ul class="welcome-points">
        <li>Select, move and rotate many doodads at once.</li>
        <li>Place doodads along lines, curves, ellipses and grids.</li>
        <li>Organise a hideout in layers and groups.</li>
        <li>What you work on is kept in this browser.</li>
      </ul>
      <form method="dialog" class="dialog-actions">
        <button
          type="submit"
          class="button button-primary"
          onClick={() => (state.showManual.value = true)}
        >
          <i class="bi bi-book"></i> Open the manual
        </button>
        <button type="submit" class="button button-secondary">
          Close
        </button>
      </form>
    </dialog>
  );
}
