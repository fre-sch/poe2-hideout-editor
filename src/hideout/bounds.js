/**
 * The outline file for a hideout type, keyed by `hideout_hash`.
 *
 * An outline is the placeable area, measured in game and written as an SVG in
 * doodad coordinates. see `units.toStage`, `src/viewport/bounds.js`.
 *
 * Which hideouts exist and what they are called is game data, and is
 * `hideouts.js`. This table is only which of them somebody has measured, and
 * only that belongs in source. see t21.
 *
 * A hideout type without an outline is the ordinary case: it loads, edits and
 * saves, and draws nothing underneath.
 *
 * Also the geometry of an outline, as far as a new hideout needs it: where the
 * placeable area is, and where in it the most room is. see t87.
 */

const OUTLINES = {
  6697: "HideoutColossalTitan_6697.svg",
  12394: "limestone_12394.svg",
  13526: "felled_13526.svg",
  26805: "shrine_26805.svg",
  30315: "HideoutDreadnought_30315.svg",
  60415: "HideoutCanal_60415.svg",
  60854: "HideoutBlankMountain_60854.svg",
  4638: "HideoutShoreline_4638.svg",
  31541: "HideoutVerdant_31541.svg",
  23536: "HideoutArcaneIsle_23536.svg",
};

/**
 * The outline file for a `hideout_hash`, or `undefined`.
 *
 * Keyed as a string: a hash arrives as a number from a parsed file and as a
 * string from a `<select>`.
 */
export function outlineFor(hash) {
  return OUTLINES[`${hash}`];
}

/** Every hash there is an outline for. */
export function hashes() {
  return Object.keys(OUTLINES);
}

/**
 * The closed rings of an outline's path data, as points in doodad units.
 *
 * Every outline is `M`, `L`s and `Z` over absolute `x,y` pairs, svg `x` being
 * doodad `y` -- the convention of `units.toStage`. A file may hold several
 * rings: islands, or holes. see t87.
 */
export function ringsOf(pathData) {
  return pathData.map((data) =>
    [...data.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((match) => ({
      x: Number(match[2]),
      y: Number(match[1]),
    })),
  );
}

/** Whether a point is in the placeable area: inside an odd number of rings. */
export function encloses(rings, point) {
  return enclosedBy(edgesOf(rings), point);
}

/**
 * Pole of inaccessibility, on the integer grid: the point inside the outline
 * farthest from its edge, which is where the most room is. `null` for an
 * outline enclosing no grid point.
 *
 * A coarse sweep, then every point around its best.
 */
export function roomiestPoint(rings) {
  const edges = edgesOf(rings);
  const coarse = roomiestOf(edges, latticeOver(extentOf(rings), COARSE_STEP));
  if (!coarse) return null;

  const around = {
    low: { x: coarse.x - COARSE_STEP, y: coarse.y - COARSE_STEP },
    high: { x: coarse.x + COARSE_STEP, y: coarse.y + COARSE_STEP },
  };
  return roomiestOf(edges, latticeOver(around, 1));
}

const COARSE_STEP = 8;

function roomiestOf(edges, points) {
  let best = null;
  let room = -Infinity;
  for (const point of points) {
    if (!enclosedBy(edges, point)) continue;

    const distance = distanceToEdge(edges, point);
    if (distance > room) {
      best = point;
      room = distance;
    }
  }
  return best;
}

/** Even-odd ray casting along +x. */
function enclosedBy(edges, point) {
  let inside = false;
  for (const [from, to] of edges) {
    if (from.y > point.y === to.y > point.y) continue;

    const crossing =
      from.x + ((point.y - from.y) * (to.x - from.x)) / (to.y - from.y);
    if (point.x < crossing) inside = !inside;
  }
  return inside;
}

function distanceToEdge(edges, point) {
  let nearest = Infinity;
  for (const [from, to] of edges) {
    nearest = Math.min(nearest, distanceToSegment(point, from, to));
  }
  return nearest;
}

function distanceToSegment(point, from, to) {
  const span = { x: to.x - from.x, y: to.y - from.y };
  const length = span.x * span.x + span.y * span.y;
  const along =
    length === 0
      ? 0
      : ((point.x - from.x) * span.x + (point.y - from.y) * span.y) / length;
  const fraction = Math.min(1, Math.max(0, along));
  return Math.hypot(
    point.x - (from.x + fraction * span.x),
    point.y - (from.y + fraction * span.y),
  );
}

/** Every edge of every ring, each ring closed back onto its first point. */
function edgesOf(rings) {
  return rings.flatMap((ring) =>
    ring.map((point, index) => [point, ring[(index + 1) % ring.length]]),
  );
}

function extentOf(rings) {
  const points = rings.flat();
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return {
    low: { x: Math.min(...xs), y: Math.min(...ys) },
    high: { x: Math.max(...xs), y: Math.max(...ys) },
  };
}

function* latticeOver({ low, high }, step) {
  for (let x = Math.ceil(low.x); x <= high.x; x += step) {
    for (let y = Math.ceil(low.y); y <= high.y; y += step) {
      yield { x, y };
    }
  }
}
