/**
 * The placeable-area outline, drawn under a hideout.
 *
 * The outlines are SVG in doodad coordinates, which is what `units.toStage`
 * does, so the path data goes onto the stage unscaled and untranslated. A
 * hideout landing on its own outline is the proof the mapping is right.
 */

import Konva from "konva";

import * as bounds from "../hideout/bounds.js";
import * as outlines from "../outlines.js";

/**
 * The outline for a `hideout_hash` as a `Konva.Group`, or `null` for a hideout
 * type without one. see t21.
 *
 * Asynchronous because the outlines are static assets rather than source.
 */
export async function load(hash, color) {
  if (!bounds.outlineFor(hash)) return null;

  const group = new Konva.Group({ listening: false });
  for (const data of await outlines.pathData(hash)) {
    group.add(
      new Konva.Path({
        data,
        stroke: color,
        strokeWidth: 1,
        strokeScaleEnabled: false,
        listening: false,
      }),
    );
  }
  return group;
}
