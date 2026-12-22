/**
 * What `footprints.json` says of a doodad: its *Footprint* as svg path data, in
 * stage axes around the doodad's position, at `r = 0` and not mirrored.
 */

import * as variation from "./variation.js";

export class Footprints {
  constructor(data) {
    this.doodads = data.doodads;
    this.previews = new Map();
  }

  /**
   * `{ outline, roofFade }` of the variation a doodad is, either missing where
   * there is none, or `undefined` for a doodad without any, such as an NPC.
   */
  of(doodad) {
    return this.doodads[doodad.hash]?.[variation.of(doodad.fv)] ?? undefined;
  }

  /**
   * The first variation of a doodad, fitted to a square and turned:
   * `{ paths, viewBox }`, or `null` without an outline. Kept, the palette asking
   * for the same ones on every search.
   */
  preview(hash, degrees) {
    const key = `${hash} ${degrees}`;
    if (!this.previews.has(key)) {
      const { outline, roofFade } = this.of({ hash, fv: 0 }) ?? {};
      const paths = [outline, roofFade].filter(Boolean);
      this.previews.set(
        key,
        paths.length > 0
          ? { paths, viewBox: squareAround(paths, degrees) }
          : null,
      );
    }
    return this.previews.get(key);
  }
}

/** Room around a preview's outline, as a share of its size. */
const PREVIEW_MARGIN = 0.06;

/** The `viewBox` of the square around paths turned about their origin. */
function squareAround(paths, degrees) {
  const cos = Math.cos((degrees * Math.PI) / 180);
  const sin = Math.sin((degrees * Math.PI) / 180);
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of paths.flatMap(cornersOf)) {
    const across = x * cos - y * sin;
    const down = x * sin + y * cos;
    left = Math.min(left, across);
    right = Math.max(right, across);
    top = Math.min(top, down);
    bottom = Math.max(bottom, down);
  }

  const size = Math.max(right - left, bottom - top) * (1 + 2 * PREVIEW_MARGIN);
  const corner = [(left + right - size) / 2, (top + bottom - size) / 2];
  return [...corner, size, size].map((value) => value.toFixed(2)).join(" ");
}

/** The points of path data made of `M`, `L` and `Z` alone, as the table's is. */
function cornersOf(path) {
  return [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((match) => [
    Number(match[1]),
    Number(match[2]),
  ]);
}
