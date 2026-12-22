/**
 * A new hideout's layout. see t87.
 *
 * Compass directions in doodad units, the game's perspective: north +x +y,
 * east +x -y.
 */

import { describe, expect, it } from "vitest";

import * as essentials from "../src/hideout/essentials.js";
import * as project from "../src/hideout/project.js";
import * as scratch from "../src/hideout/scratch.js";
import { HideoutDocument } from "../src/hideout/model.js";

const CENTER = { x: 400, y: 400 };
const FELLED = { hash: "13526", name: "Felled Hideout" };

const laidOut = scratch.layout(CENTER);

function fieldsOf(name) {
  return laidOut.find(([named]) => named === name)[1];
}

function offsetOf(fields) {
  return { x: fields.x - CENTER.x, y: fields.y - CENTER.y };
}

/** How far a position rounded onto the integer grid is off the circle. */
function offRadius({ x, y }) {
  return Math.abs(Math.hypot(x, y) - scratch.RADIUS);
}

const northward = ({ x, y }) => (x + y) * Math.SQRT1_2;
const eastward = ({ x, y }) => (x - y) * Math.SQRT1_2;

function namesWith(role) {
  return essentials.withRole(role).map((essential) => essential.name);
}

describe("layout", () => {
  it("places every essential once", () => {
    const hashes = laidOut.map(([, fields]) => fields.hash);
    expect(hashes.sort()).toEqual(
      essentials.ESSENTIALS.map((essential) => essential.hash).sort(),
    );
  });

  it("puts the map device in the middle, unturned", () => {
    expect(fieldsOf("Ziggurat Map Device")).toMatchObject({
      x: 400,
      y: 400,
      r: 0,
      fv: 0,
    });
  });

  it("puts the Wardrobe north and the Waypoint south, 70 out", () => {
    expect(fieldsOf("Wardrobe Decoration")).toMatchObject({ x: 449, y: 449 });
    expect(fieldsOf("Waypoint")).toMatchObject({ x: 351, y: 351 });
  });

  /** Golden values: a turn of 45 and of -135 stage degrees. */
  it("turns the Wardrobe and the Waypoint to face the map device", () => {
    expect(fieldsOf("Wardrobe Decoration").r).toBe(57344);
    expect(fieldsOf("Waypoint").r).toBe(24576);
  });

  it("puts the NPCs on the west half of the circle", () => {
    for (const name of namesWith(essentials.NPC)) {
      const offset = offsetOf(fieldsOf(name));
      expect(eastward(offset)).toBeLessThan(0);
      expect(offRadius(offset)).toBeLessThan(1);
    }
  });

  it("puts crafting and the utilities on the east half", () => {
    const east = [
      ...namesWith(essentials.CRAFTING),
      ...namesWith(essentials.UTILITY),
    ];
    for (const name of east) {
      const offset = offsetOf(fieldsOf(name));
      expect(eastward(offset)).toBeGreaterThan(0);
      expect(offRadius(offset)).toBeLessThan(1);
    }
  });

  it("puts crafting nearer due east than any utility", () => {
    const offNorthSouth = (name) =>
      Math.abs(northward(offsetOf(fieldsOf(name))));
    const crafting = namesWith(essentials.CRAFTING).map(offNorthSouth);
    const utilities = namesWith(essentials.UTILITY).map(offNorthSouth);

    expect(Math.max(...crafting)).toBeLessThan(Math.min(...utilities));
  });

  it("leaves north and south of the circle to the Wardrobe and the Waypoint", () => {
    const onCircle = [
      ...namesWith(essentials.NPC),
      ...namesWith(essentials.CRAFTING),
      ...namesWith(essentials.UTILITY),
    ];
    for (const name of onCircle) {
      expect(Math.abs(eastward(offsetOf(fieldsOf(name))))).toBeGreaterThan(4);
    }
  });
});

describe("centerFor", () => {
  it("guesses for a type nobody has traced", () => {
    expect(scratch.centerFor([])).toEqual(scratch.GUESSED_CENTER);
  });
});

describe("hideout", () => {
  const document_ = scratch.hideout(FELLED, []);

  it("writes the header of an English export of the type", () => {
    expect(document_.header).toEqual({
      version: 1,
      language: "English",
      hideout_name: "Felled Hideout",
      hideout_hash: 13526,
    });
  });

  it("holds the essentials in one layer", () => {
    expect(document_.layers).toHaveLength(1);
    expect(document_.doodads).toHaveLength(essentials.ESSENTIALS.length);
  });

  it("bakes into a file that loads back as itself", () => {
    const text = project.bake(document_);
    expect(project.bake(HideoutDocument.fromText(text))).toBe(text);
  });
});
