import * as fs from "node:fs";
import * as path from "node:path";
import * as url from "node:url";
import { describe, expect, it } from "vitest";

import * as gameExport from "./game-export.js";
import * as bounds from "../src/hideout/bounds.js";
import { HideoutDocument } from "../src/hideout/model.js";

const OUTLINES = path.resolve(
  path.dirname(url.fileURLToPath(import.meta.url)),
  "../public/bounds",
);

describe("bounds", () => {
  it("finds an outline by hash, as a number or as a string", () => {
    expect(bounds.outlineFor(13526)).toBe("HideoutFelled_13526.svg");
    expect(bounds.outlineFor("13526")).toBe("HideoutFelled_13526.svg");
  });

  it("has no outline for a hash the table does not have", () => {
    expect(bounds.outlineFor(1)).toBeUndefined();
  });

  it("names an outline file that exists and holds path data", () => {
    for (const hash of bounds.hashes()) {
      const file = path.join(OUTLINES, bounds.outlineFor(hash));
      expect(fs.readFileSync(file, "utf8")).toMatch(/\bd="[^"]+"/);
    }
  });

  /**
   * The other direction: an SVG nothing points at is drawn under no hideout.
   */
  it("points at every outline file there is", () => {
    const named = bounds.hashes().map((hash) => bounds.outlineFor(hash));
    const files = fs
      .readdirSync(OUTLINES)
      .filter((name) => name.endsWith(".svg"));

    expect(named.sort()).toEqual(files.sort());
  });
});

function readRings(hash) {
  const text = fs.readFileSync(
    path.join(OUTLINES, bounds.outlineFor(hash)),
    "utf8",
  );
  return bounds.ringsOf(
    [...text.matchAll(/\bd="([^"]+)"/g)].map((match) => match[1]),
  );
}

const SQUARE = "M0,0 L100,0 L100,100 L0,100 Z";
const HOLE = "M40,40 L60,40 L60,60 L40,60 Z";

describe("outline geometry", () => {
  it("reads svg x as doodad y", () => {
    expect(bounds.ringsOf(["M10,20 L30,40.5 Z"])).toEqual([
      [
        { x: 20, y: 10 },
        { x: 40.5, y: 30 },
      ],
    ]);
  });

  it("encloses what is inside a ring and not what is in a hole in it", () => {
    const rings = bounds.ringsOf([SQUARE, HOLE]);

    expect(bounds.encloses(rings, { x: 20, y: 20 })).toBe(true);
    expect(bounds.encloses(rings, { x: 50, y: 50 })).toBe(false);
    expect(bounds.encloses(rings, { x: 150, y: 50 })).toBe(false);
  });

  it("finds the most room in the middle of a square", () => {
    expect(bounds.roomiestPoint(bounds.ringsOf([SQUARE]))).toEqual({
      x: 50,
      y: 50,
    });
  });

  it("finds no room in an outline enclosing no grid point", () => {
    const sliver = "M0.2,0.2 L0.8,0.2 L0.8,0.8 Z";
    expect(bounds.roomiestPoint(bounds.ringsOf([sliver]))).toBeNull();
  });

  for (const hash of bounds.hashes()) {
    it(`finds a point inside ${bounds.outlineFor(hash)}`, () => {
      const rings = readRings(hash);
      expect(bounds.encloses(rings, bounds.roomiestPoint(rings))).toBe(true);
    });
  }

  /**
   * The game puts its own map device near there too: 222,249 in
   * `1.0-essentials.hideout`, 391,390 in `Shrine.2026-08-07.hideout`.
   */
  it("agrees with where the game puts the map device", () => {
    const near = (point, expected) =>
      Math.hypot(point.x - expected.x, point.y - expected.y);

    expect(
      near(bounds.roomiestPoint(readRings(13526)), { x: 222, y: 249 }),
    ).toBeLessThan(10);
    expect(
      near(bounds.roomiestPoint(readRings(26805)), { x: 391, y: 390 }),
    ).toBeLessThan(10);
  });
});

/**
 * What the game wrote is what the game accepted, so it lies inside. One doodad
 * of the thousands does not: the terrain is not the only thing the game asks.
 */
describe.skipIf(gameExport.listFiles().length === 0)(
  "the outlines against the game's own exports",
  () => {
    for (const file of gameExport.listFiles()) {
      it.skipIf(gameExport.HAND_EDITED.has(file.name))(
        `encloses the doodads of ${file.name}`,
        () => {
          const document = HideoutDocument.fromText(gameExport.readText(file));
          const rings = readRings(document.header.hideout_hash);
          const outside = document.doodads.filter(
            (doodad) => !bounds.encloses(rings, doodad),
          );

          expect(outside.length).toBeLessThanOrEqual(1);
        },
      );
    }
  },
);
