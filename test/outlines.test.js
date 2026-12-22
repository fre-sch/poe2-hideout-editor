/**
 * The doodads' outlines: which are drawn, in which order, and where they land.
 *
 * The landing is checked against the game: a hideout of L-shaped doodads,
 * turned and mirrored, photographed from above. see wiki
 * samples/mirrored-corners-top-down.
 */

import { describe, expect, it } from "vitest";

import Konva from "konva";

import { Footprints } from "../src/hideout/footprints.js";
import { Doodad } from "../src/hideout/model.js";
import * as doodads from "../src/viewport/doodads.js";
import { Outlines, drawingOrder, pieces } from "../src/viewport/outlines.js";

const MIRROR = 0x80;
const TREE = 1;
const CHAIR = 2;
const NPC = 3;

const FOOTPRINTS = new Footprints({
  doodads: {
    [TREE]: [{ outline: "trunk", roofFade: "crown" }],
    [CHAIR]: [{ outline: "chair" }, null, { hull: ["circle 0 0 1"] }],
  },
});

const node = (hash, fv = 0, fields = {}) =>
  doodads.create(new Doodad("Any", { hash, x: 0, y: 0, r: 0, fv, ...fields }));

const drawn = (nodes, roofFades = true) =>
  [...pieces(nodes, FOOTPRINTS, roofFades)].map(({ data }) => data);

describe("pieces", () => {
  it("draws a crown over what stays under it", () => {
    expect(drawn([node(TREE)])).toEqual(["trunk", "crown"]);
  });

  it("leaves only the crowns out without roof fades", () => {
    expect(drawn([node(TREE), node(CHAIR)], false)).toEqual(["trunk", "chair"]);
  });

  it("takes the variation without its mirror bit", () => {
    expect(drawn([node(CHAIR, MIRROR)])).toEqual(["chair"]);
  });

  it("draws nothing where there is no outline", () => {
    expect(
      drawn([node(NPC), node(CHAIR, 1), node(CHAIR, 2), node(CHAIR, 9)]),
    ).toEqual([]);
  });

  it("follows a doodad edited in place", () => {
    const edited = node(CHAIR);
    edited.doodad.fv = 1;
    expect(drawn([edited])).toEqual([]);
  });
});

describe("drawingOrder", () => {
  it("puts the highlighted last, after the selected", () => {
    const [plain, selected, highlighted] = [1, 2, 3].map(() => node(CHAIR));
    doodads.setSelected(selected, true);
    doodads.setHighlighted(highlighted, true);

    expect(drawingOrder([highlighted, selected, plain])).toEqual([
      plain,
      selected,
      highlighted,
    ]);
  });
});

describe("Outlines", () => {
  /** Where a canvas would put a point of the path, from the doodad. */
  function landing(point, { degrees, fv }) {
    const at = new Konva.Transform();
    const canvas = {
      save() {},
      restore() {},
      fill() {},
      stroke() {},
      translate: (x, y) => at.translate(x, y),
      rotate: (angle) => at.rotate(angle),
      scale: (x, y) => at.scale(x, y),
    };
    const outlines = new Outlines(new Konva.Group());
    outlines.pathOf = () => null;
    const r = Math.round((degrees * 65536) / 360);
    outlines.drawPiece(canvas, { node: node(CHAIR, fv, { r }) }, 1);
    return at.point(point);
  }

  /** The way it points in the top-down view, degrees anticlockwise from right. */
  function heading(point, how) {
    const { x, y } = landing(point, how);
    // The view has hideout +x up and -y right, both against the stage.
    return Math.round((Math.atan2(y, -x) * 180) / Math.PI);
  }

  // The two arms of Garden Colonnade Corner in its path.
  const RIGHT = { x: -25, y: 0 };
  const UP = { x: 0, y: 25 };

  // Read off the screenshot.
  it.each([
    [0, 0, 0, 90],
    [30, 0, 30, 120],
    [135, 0, 135, -135],
    [0, MIRROR, 0, -90],
    [30, MIRROR, 30, -60],
    [135, MIRROR, 135, 45],
  ])("lands as in the game, turned %i with fv %i", (degrees, fv, right, up) => {
    expect(heading(RIGHT, { degrees, fv })).toBe(right);
    expect(heading(UP, { degrees, fv })).toBe(up);
  });
});
