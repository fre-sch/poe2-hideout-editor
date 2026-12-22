/**
 * The doodad outlines, `public/footprints.json`, fetched once when first wanted.
 *
 * Beside `table.js` for the same reasons, and as optional: a doodad whose
 * outline has not arrived is its gizmo alone. Written by
 * `poe2-hideout-editor-tools/doodad_footprints.py`. see
 * discussions/doodad-footprints-from-game-files.
 */

import { signal } from "@preact/signals";

import { Footprints } from "./hideout/footprints.js";

/** The `Footprints`, or `null` until they arrive, and what went wrong. */
export const footprints = signal(null);
export const footprintsError = signal(null);

let request = null;

export function loadFootprints() {
  request ??= fetchFootprints();
  return request;
}

async function fetchFootprints() {
  try {
    const url = `${import.meta.env.BASE_URL}footprints.json`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`${url}: ${response.status} ${response.statusText}`);
    }
    footprints.value = new Footprints(await response.json());
  } catch (error) {
    footprintsError.value = error;
  }
}
