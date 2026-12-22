/** The palette's previews: which outline, and the square it is fitted to. */

import { describe, expect, it } from "vitest";

import { Footprints } from "../src/hideout/footprints.js";

const FOOTPRINTS = new Footprints({
  doodads: {
    1: [{ outline: "M0 0L10 0L10 4L0 4Z" }, { outline: "M0 0L1 0L1 1Z" }],
    2: [{ outline: "M-1 -1L1 -1L1 1L-1 1Z", roofFade: "M-5 -5L5 -5L5 5Z" }],
    3: [null, { outline: "M0 0L1 0L1 1Z" }],
    4: [{ hull: ["circle 0 0 1"] }],
  },
});

/** The viewBox as the middle of the square and its size. */
function square({ viewBox }) {
  const [x, y, width, height] = viewBox.split(" ").map(Number);
  expect(width).toBe(height);
  return { x: x + width / 2, y: y + height / 2, size: width };
}

describe("preview", () => {
  it("fits the first variation in the middle of a square", () => {
    const preview = FOOTPRINTS.preview("1", 0);
    expect(preview.paths).toEqual(["M0 0L10 0L10 4L0 4Z"]);

    const { x, y, size } = square(preview);
    expect(x).toBeCloseTo(5, 1);
    expect(y).toBeCloseTo(2, 1);
    expect(size).toBeCloseTo(11.2, 1);
  });

  it("fits the outline as it is turned", () => {
    const { x, y } = square(FOOTPRINTS.preview("1", 90));
    expect(x).toBeCloseTo(-2, 1);
    expect(y).toBeCloseTo(5, 1);
  });

  it("holds the roof fade part too", () => {
    const preview = FOOTPRINTS.preview("2", 0);
    expect(preview.paths).toHaveLength(2);
    expect(square(preview).size).toBeCloseTo(11.2, 1);
  });

  it("is none without an outline of the first variation", () => {
    expect(FOOTPRINTS.preview("3", 0)).toBeNull();
    expect(FOOTPRINTS.preview("4", 0)).toBeNull();
    expect(FOOTPRINTS.preview("9", 0)).toBeNull();
  });
});
