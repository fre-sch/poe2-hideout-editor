/**
 * The placeable-area outline, drawn under a hideout.
 *
 * The outlines are SVG in doodad coordinates, which is what `units.toStage`
 * does, so the path data goes onto the stage unscaled and untranslated. A
 * hideout landing on its own outline is the proof the mapping is right.
 *
 * The ones in `public/bounds/` were traced by hand in game.
 * `poe2-hideout-editor-tools/probe_grid.py` derives them instead and writes the same convention;
 * it agrees to within a few units and has not replaced them. see
 * discussions/bounds-by-probe-grid.
 */

import Konva from "konva";

import * as bounds from "../hideout/bounds.js";
import * as outlines from "../outlines.js";

const COLOR = "#FF8888";

/**
 * The outline for a `hideout_hash` as a `Konva.Group`, or `null` for a hideout
 * type nobody has traced. see t21.
 *
 * Asynchronous because the outlines are static assets rather than source.
 */
export async function load(hash) {
  if (!bounds.outlineFor(hash)) return null;

  const group = new Konva.Group({ listening: false });
  for (const data of await outlines.pathData(hash)) {
    group.add(
      new Konva.Path({
        data,
        stroke: COLOR,
        strokeWidth: 1,
        strokeScaleEnabled: false,
        listening: false,
      }),
    );
  }
  return group;
}
