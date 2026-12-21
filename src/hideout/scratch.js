/**
 * A new hideout: a type, and its essentials laid out around the map device.
 * see t87.
 *
 * Compass directions are the game's perspective, which the view starts in:
 * north is up the screen, +x +y in doodad units. see `VIEW_ROTATION` in
 * `viewport/stage.js`.
 *
 *              Wardrobe
 *         NPCs    |    utilities
 *        NPCs  map device  crafting
 *         NPCs    |    utilities
 *              Waypoint
 *
 * The NPCs share the west half of the circle, crafting and the utilities the
 * east half, crafting in the middle of it. Each half is dealt out evenly and
 * leaves north and south to the Wardrobe and the Waypoint, which stand further
 * out. Everything on the circle faces the map device.
 *
 * The map device stands where the outline has the most room. A type nobody has
 * traced gets a guess; the game moves an essential it finds out of bounds to a
 * default position. see specifications/game-facts, "Placement and geometry".
 */

import * as bounds from "./bounds.js";
import * as essentials from "./essentials.js";
import * as generator from "./generator.js";
import { HideoutDocument } from "./model.js";
import * as units from "./units.js";

export const RADIUS = 50;
export const OUTER_RADIUS = RADIUS + 20;

/** Inside the observed coordinate range, 116..867. */
export const GUESSED_CENTER = { x: 400, y: 400 };

const NORTH = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
const EAST = { x: Math.SQRT1_2, y: -Math.SQRT1_2 };

/**
 * The document of a new hideout of type `{ hash, name }`, written the way the
 * game writes an English export. `rings` is its outline, `bounds.ringsOf`, and
 * empty for a type nobody has traced.
 */
export function hideout({ hash, name }, rings) {
  const header = {
    version: 1,
    language: "English",
    hideout_name: name,
    hideout_hash: Number(hash),
  };
  return HideoutDocument.fromFields(header, layout(centerFor(rings)));
}

/** Where the map device stands. */
export function centerFor(rings) {
  if (rings.length === 0) return GUESSED_CENTER;
  return bounds.roomiestPoint(rings) ?? GUESSED_CENTER;
}

/** The essentials as `[name, fields]` pairs, laid out about `center`. */
export function layout(center) {
  const [mapDevice] = essentials.withRole(essentials.MAP_DEVICE);
  const [wardrobe] = essentials.withRole(essentials.WARDROBE);
  const [waypoint] = essentials.withRole(essentials.WAYPOINT);
  return [
    placed(mapDevice, center, 0),
    placedAt(wardrobe, center, 0, OUTER_RADIUS),
    ...dealt(eastHalf(), center, 0),
    placedAt(waypoint, center, 180, OUTER_RADIUS),
    ...dealt(essentials.withRole(essentials.NPC), center, 180),
  ];
}

/** Crafting in the middle, the utilities split either side of it. */
function eastHalf() {
  const utilities = essentials.withRole(essentials.UTILITY);
  const half = Math.ceil(utilities.length / 2);
  return [
    ...utilities.slice(0, half),
    ...essentials.withRole(essentials.CRAFTING),
    ...utilities.slice(half),
  ];
}

/**
 * Evenly over the half circle clockwise from `bearing`, half a share in from
 * either end.
 */
function dealt(list, center, bearing) {
  const share = 180 / list.length;
  return list.map((essential, index) =>
    placedAt(essential, center, bearing + (index + 0.5) * share, RADIUS),
  );
}

/** At a compass bearing, degrees clockwise from north, facing `center`. */
function placedAt(essential, center, bearing, radius) {
  const angle = bearing * (Math.PI / 180);
  const offset = {
    x: radius * (Math.cos(angle) * NORTH.x + Math.sin(angle) * EAST.x),
    y: radius * (Math.cos(angle) * NORTH.y + Math.sin(angle) * EAST.y),
  };
  const at = { x: center.x + offset.x, y: center.y + offset.y };
  return placed(essential, at, facingAgainst(offset));
}

/**
 * A doodad points against the direction its rotation is the angle of: the
 * gizmo is drawn turned by `GIZMO_ROTATION`, `viewport/doodads.js`.
 */
function facingAgainst(direction) {
  return units.fromDegrees(generator.angleOf(direction));
}

function placed(essential, at, r) {
  return [
    essential.name,
    {
      hash: essential.hash,
      x: Math.round(at.x) + 0,
      y: Math.round(at.y) + 0,
      r,
      fv: 0,
    },
  ];
}
