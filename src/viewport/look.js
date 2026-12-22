/**
 * What the canvas looks like, for whoever draws like it without Konva.
 * The background is `--canvas-background` in `index.css`.
 */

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
