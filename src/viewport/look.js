/**
 * What the canvas looks like, for whoever draws like it without Konva.
 * The background is `--canvas-background` in `index.css`.
 */

import gizmoSource from "../gizmos/doodad.svg?raw";

/**
 * The view is turned to read the way the game's camera shows a hideout: the
 * game looks along a diagonal of the floor grid.
 *
 * On the stage, which is the one place it means nothing -- the doodads, the
 * outline and the grid turn together, so `units.toStage` stays what it says it
 * is. Nothing below knows the view is turned: the band and the labels work in
 * screen coordinates, and the zoom and fit go through the stage's transform.
 *
 * Where the view starts and what `alignToGame` returns it to, not a constant:
 * the right button turns it freely, which is how a player lines an upright band
 * up with a diagonal row of doodads.
 */
export const VIEW_ROTATION = 225;

export const GRID_MINOR_COLOR = "#103060";

/**
 * How far the drawing is turned to face the way the game faces a doodad at
 * `r = 0`. Measured against the game, the only place the answer exists.
 *
 * A fact about the drawing, so it lives here and not in `units.js`. `doodads.apply`
 * takes it back off, so a rotation the player never touched is saved as it was
 * read. Redrawing the art pointing another way changes this number alone.
 */
export const GIZMO_ROTATION = -90;

/** The gizmo's path data and its page, `{ data, left, top, width, height }`. */
export const GIZMO_ART = readGizmo(gizmoSource);

/**
 * Several paths are joined into one rather than becoming several nodes: path
 * data concatenates, and one node per doodad is one node to colour, hit test
 * and hand the transformer.
 *
 * Only path data and the page are read, so a `transform` is refused rather than
 * quietly dropped -- a drawing program writes one whenever the art is moved.
 * Flatten it into the path.
 */
function readGizmo(source) {
  const viewBox = source.match(/\bviewBox="([^"]+)"/);
  if (!viewBox) throw new Error("gizmo has no viewBox");
  if (/\btransform="/.test(source)) {
    throw new Error(
      "gizmo has a transform, which is not applied; flatten it into the path",
    );
  }

  const paths = [...source.matchAll(/\bd="([^"]+)"/g)].map((match) => match[1]);
  if (paths.length === 0) throw new Error("gizmo has no path");

  const [left, top, width, height] = viewBox[1].trim().split(/\s+/).map(Number);
  return { data: paths.join(" "), left, top, width, height };
}
