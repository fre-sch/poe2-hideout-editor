/**
 * The floor under a resize, and which selections get resize anchors.
 *
 * The gestures of `viewport/transform.js` are Konva `Transformer` events, which
 * need a canvas to exercise. The floor does not: it is the arithmetic that
 * decides how far an anchor may be dragged, and it is the one part where being
 * wrong loses a player's arrangement for good -- see t38. The
 * points are in the box's own space, where the box spans `0..width` across and
 * `0..height` down.
 *
 * Konva builds a transformer without a canvas too, so which anchors a
 * selection gets is asked of a real one. see t86.
 */

import { describe, expect, it } from "vitest";

import Konva from "konva";

import { Doodad } from "../src/hideout/model.js";
import * as doodads from "../src/viewport/doodads.js";
import { Transform, clamped } from "../src/viewport/transform.js";

const BOX = { width: 300, height: 100 };

const at = (anchor, x, y) => clamped(anchor, BOX, { x, y });

describe("clamped", () => {
  it("leaves an anchor alone well inside the box", () => {
    expect(at("top-left", 40, 30)).toEqual({ x: 40, y: 30 });
  });

  it("stops a side anchor short of the side it pulls against", () => {
    expect(at("middle-left", 290, 0).x).toBe(276);
    expect(at("middle-right", 5, 0).x).toBe(24);
    expect(at("top-center", 0, 95).y).toBe(76);
    expect(at("bottom-center", 0, 5).y).toBe(24);
  });

  it("stops a corner on both counts at once", () => {
    expect(at("bottom-right", 8, 9)).toEqual({ x: 24, y: 24 });
  });

  /**
   * The collapse this is all for: dragging an anchor out the far side of the
   * box. Konva reads that as a flip and rewrites which anchor it is holding,
   * so it has to be stopped before it happens rather than refused afterwards.
   */
  it("never lets an anchor cross the box", () => {
    expect(at("middle-left", 900, 0).x).toBe(276);
    expect(at("middle-right", -900, 0).x).toBe(24);
    expect(at("top-left", 400, 300)).toEqual({ x: 276, y: 76 });
  });

  it("moves the side it is not pulling on freely", () => {
    expect(at("middle-left", 100, 5000).y).toBe(5000);
    expect(at("top-center", -5000, 20).x).toBe(-5000);
  });

  it("grows a box outwards however small it is", () => {
    expect(at("middle-left", -500, 0).x).toBe(-500);
    expect(at("bottom-right", 900, 900)).toEqual({ x: 900, y: 900 });
  });

  /**
   * Zoomed far enough out, a whole hideout is a few pixels across. Holding the
   * floor there would force the box open to it, which moves doodads nobody
   * asked to move; the box may then be grown but not shrunk.
   */
  it("holds a box already under the floor where it is", () => {
    const tiny = { width: 10, height: 10 };

    expect(clamped("middle-left", tiny, { x: 4, y: 0 }).x).toBe(0);
    expect(clamped("middle-right", tiny, { x: 6, y: 0 }).x).toBe(10);
    expect(clamped("middle-right", tiny, { x: 80, y: 0 }).x).toBe(80);
  });
});

describe("Transform resize anchors", () => {
  // `Box.update` waits for a frame; a node test has none, and draws nothing.
  globalThis.requestAnimationFrame ??= () => 0;
  globalThis.cancelAnimationFrame ??= () => {};

  const doodad = () => new Konva.Rect({ width: 10, height: 10 });
  const selecting = (nodes, riders) => {
    const transform = new Transform(new Konva.Group());
    transform.setNodes(nodes, riders);
    return transform.konva.resizeEnabled();
  };

  it("are off for a single doodad", () => {
    expect(selecting([doodad()])).toBe(false);
  });

  it("are on for several doodads", () => {
    expect(selecting([doodad(), doodad()])).toBe(true);
  });

  it("are off while anything rides along", () => {
    expect(selecting([doodad(), doodad()], [doodad()])).toBe(false);
  });
});

/**
 * Every gesture on a selection has to come out the same whichever of its
 * doodads are mirrored. The gestures run through Konva's own fitting, which is
 * where a negative scale used to come back as another rotation. see t43.
 */
describe("Transform on mirrored doodads", () => {
  const MIRROR = 0x80;
  const PLACES = [
    { x: 100, y: 100, r: 0 },
    { x: 160, y: 120, r: 9000 },
    { x: 130, y: 190, r: 40000 },
    { x: 180, y: 210, r: 58301 },
  ];
  const SELECTIONS = {
    "all mirrored": [true, true, true, true],
    mixed: [true, false, false, true],
    "one mirrored": [false, false, true, false],
  };

  function select(places, mirrored, view) {
    const selected = places.map(
      (place, index) =>
        new Doodad("Chest", {
          hash: 1,
          ...place,
          fv: 2 | (mirrored[index] ? MIRROR : 0),
        }),
    );
    // The view is turned and zoomed, as the stage is.
    const group = new Konva.Group(view);
    const nodes = selected.map(doodads.create);
    group.add(...nodes);
    // Konva leaves nodes off a stage alone, and a stage needs a browser.
    const canvas = { batchDraw() {} };
    for (const node of nodes) node.getStage = () => canvas;
    const layer = new Konva.Group();
    layer.getLayer = () => canvas;
    const transform = new Transform(layer);
    transform.setNodes(nodes);
    return { selected, nodes, transform };
  }

  /** One gesture in `steps`, the box refitted from where it stands each time. */
  function gesture({ transform }, anchor, fit, steps = 5) {
    const box = transform.konva;
    box._movingAnchorName = anchor;
    transform.begin();
    for (let step = 0; step < steps; step++) {
      box.forceUpdate();
      const { x, y, width, height, rotation } = box._getNodeRect();
      box._fitNodesInto(fit({ x, y, width, height, rotation }), { step });
    }
    box._movingAnchorName = null;
    transform.commit();
  }

  const stretch = (across, down) => (box) => ({
    ...box,
    width: box.width * across,
    height: box.height * down,
  });
  const turn = (angle) => (box) => {
    const centre = {
      x:
        box.x +
        (box.width / 2) * Math.cos(box.rotation) -
        (box.height / 2) * Math.sin(box.rotation),
      y:
        box.y +
        (box.width / 2) * Math.sin(box.rotation) +
        (box.height / 2) * Math.cos(box.rotation),
    };
    const at = { x: box.x - centre.x, y: box.y - centre.y };
    return {
      ...box,
      x: centre.x + at.x * Math.cos(angle) - at.y * Math.sin(angle),
      y: centre.y + at.x * Math.sin(angle) + at.y * Math.cos(angle),
      rotation: box.rotation + angle,
    };
  };

  const GESTURES = {
    "stretching a corner": ["bottom-right", stretch(1.2, 1.1)],
    "stretching one side": ["middle-right", stretch(1.3, 1)],
    "squeezing from the top left": ["top-left", stretch(0.9, 0.85)],
    turning: ["rotater", turn(0.3)],
  };
  const VIEW = { rotation: 45, scaleX: 3, scaleY: 3 };

  function outcome(places, mirrored, [anchor, fit]) {
    const held = select(places, mirrored, VIEW);
    gesture(held, anchor, fit);
    return {
      places: held.selected.map(({ x, y, r }) => ({ x, y, r })),
      variations: held.selected.map(({ fv }) => fv),
      scales: held.nodes.map((node) => node.scale()),
    };
  }

  for (const [gestureName, how] of Object.entries(GESTURES)) {
    for (const [selectionName, mirrored] of Object.entries(SELECTIONS)) {
      it(`${gestureName}: ${selectionName} comes out as unmirrored`, () => {
        const plain = outcome(PLACES, [], how);
        const result = outcome(PLACES, mirrored, how);

        expect(plain.places).not.toEqual(PLACES);
        expect(result.places).toEqual(plain.places);
        expect(result.scales).toEqual(plain.scales);
        expect(result.variations).toEqual(
          mirrored.map((bit) => (bit ? 0x82 : 2)),
        );
      });
    }
  }

  it("stretching leaves every rotation alone", () => {
    const { places } = outcome(
      PLACES,
      SELECTIONS.mixed,
      GESTURES["stretching a corner"],
    );
    expect(places.map(({ r }) => r)).toEqual(PLACES.map(({ r }) => r));
  });

  it("turning a single doodad: mirrored comes out as unmirrored", () => {
    const one = PLACES.slice(1, 2);
    const plain = outcome(one, [false], GESTURES.turning);

    expect(outcome(one, [true], GESTURES.turning).places).toEqual(plain.places);
    expect(plain.places[0].r).not.toBe(one[0].r);
  });
});
