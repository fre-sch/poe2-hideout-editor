import { describe, expect, it } from "vitest";

import * as layerDrop from "../src/hideout/layer-drop.js";
import { HideoutDocument, Layer } from "../src/hideout/model.js";

/** a, then the groups G (b, c) and H (d, e), then f. */
function example() {
  const document_ = new HideoutDocument(
    {},
    [],
    [new Layer({ id: "default", name: "a" })],
  );
  for (const name of ["b", "c", "d", "e", "f"]) document_.addLayer(name);
  const named = Object.fromEntries(
    document_.layers.map((layer) => [layer.name, layer]),
  );
  named.b.group = named.c.group = "G";
  named.d.group = named.e.group = "H";
  return { document_, named };
}

/** The list as text, before and after a drop. */
function drawn(document_) {
  return document_
    .layerOutline()
    .map(({ group, layers }) => {
      const names = layers.map((layer) => layer.name).join("");
      return group === null ? names : `${group}(${names})`;
    })
    .join(" ");
}

/** Drops one row on another, both by name, and draws the list, or `null`. */
function dropped(dragged, over, fraction, collapsed = []) {
  const { document_, named } = example();
  const row = (name) => {
    if (name === layerDrop.END) return name;
    return named[name] ? { layer: named[name].id } : { group: name };
  };
  const place = layerDrop.placeFor(
    document_,
    row(dragged),
    row(over),
    fraction,
    collapsed,
  );
  if (place === null) return null;

  if (named[dragged]) document_.placeLayer(named[dragged].id, place);
  else document_.placeGroup(dragged, place.before);
  return drawn(document_);
}

const TOP = 0.1;
const MIDDLE = 0.5;
const BOTTOM = 0.9;

describe("dragging a layer", () => {
  it("draws the example as the tests read it", () => {
    expect(drawn(example().document_)).toBe("a G(bc) H(de) f");
  });

  it.each([
    ["a", "f", TOP, "G(bc) H(de) a f"],
    ["a", "f", BOTTOM, "G(bc) H(de) f a"],
    ["f", "a", TOP, "f a G(bc) H(de)"],
    ["a", layerDrop.END, 0, "G(bc) H(de) f a"],
  ])("%s on %s at %f reorders ungrouped layers", (...drop) => {
    expect(dropped(...drop.slice(0, 3))).toBe(drop[3]);
  });

  it.each([
    ["c", "b", TOP, "a G(cb) H(de) f"],
    ["b", "c", BOTTOM, "a G(cb) H(de) f"],
  ])("%s on %s at %f reorders inside a group", (...drop) => {
    expect(dropped(...drop.slice(0, 3))).toBe(drop[3]);
  });

  it.each([
    ["a", "c", TOP, "G(bac) H(de) f"],
    ["f", "c", BOTTOM, "a G(bcf) H(de)"],
    ["e", "b", TOP, "a G(ebc) H(d) f"],
  ])("%s on %s at %f joins the group there", (...drop) => {
    expect(dropped(...drop.slice(0, 3))).toBe(drop[3]);
  });

  it.each([
    ["b", "a", BOTTOM, "a b G(c) H(de) f"],
    ["c", "f", TOP, "a G(b) H(de) c f"],
    ["b", "G", TOP, "a b G(c) H(de) f"],
    ["d", layerDrop.END, 0, "a G(bc) H(e) f d"],
  ])("%s on %s at %f leaves the group", (...drop) => {
    expect(dropped(...drop.slice(0, 3))).toBe(drop[3]);
  });

  it("joins at the end on a group's row, and stands before it on the edge", () => {
    expect(dropped("f", "G", MIDDLE)).toBe("a G(bcf) H(de)");
    expect(dropped("f", "G", BOTTOM)).toBe("a G(bcf) H(de)");
    expect(dropped("f", "H", TOP)).toBe("a G(bc) f H(de)");
  });

  it("stands behind a folded group on the bottom edge", () => {
    expect(dropped("a", "G", BOTTOM, ["G"])).toBe("G(bc) a H(de) f");
    expect(dropped("a", "G", MIDDLE, ["G"])).toBe("G(bca) H(de) f");
  });

  it("offers no drop that changes nothing", () => {
    expect(dropped("b", "b", MIDDLE)).toBe(null);
    expect(dropped("b", "c", TOP)).toBe(null);
    expect(dropped("c", "b", BOTTOM)).toBe(null);
    expect(dropped("b", "G", MIDDLE)).toBe(null);
    expect(dropped("a", "G", TOP)).toBe(null);
    expect(dropped("f", layerDrop.END, 0)).toBe(null);
  });

  it("leaves the group behind it on the strip", () => {
    const { document_, named } = example();
    const place = layerDrop.placeOutside(document_, named.b.id);
    document_.placeLayer(named.b.id, place);

    expect(drawn(document_)).toBe("a G(c) b H(de) f");
    expect(layerDrop.placeOutside(document_, named.a.id)).toBe(null);
  });
});

describe("dragging a group", () => {
  it.each([
    ["G", "a", TOP, "G(bc) a H(de) f"],
    ["G", "f", BOTTOM, "a H(de) f G(bc)"],
    ["G", layerDrop.END, 0, "a H(de) f G(bc)"],
    ["G", "e", BOTTOM, "a H(de) G(bc) f"],
    ["H", "G", MIDDLE, "a H(de) G(bc) f"],
    ["H", "b", TOP, "a H(de) G(bc) f"],
  ])("%s on %s at %f lands beside, never inside", (...drop) => {
    expect(dropped(...drop.slice(0, 3))).toBe(drop[3]);
  });

  it("offers no drop that changes nothing", () => {
    expect(dropped("G", "G", MIDDLE)).toBe(null);
    expect(dropped("G", "c", BOTTOM)).toBe(null);
    expect(dropped("G", "a", BOTTOM)).toBe(null);
    expect(dropped("G", "d", TOP)).toBe(null);
  });
});

it("marks the row the place is shown on", () => {
  const { document_, named } = example();
  const mark = (over, fraction) =>
    layerDrop.placeFor(document_, { layer: named.f.id }, over, fraction).mark;

  expect(mark({ layer: named.b.id }, TOP)).toEqual({
    row: layerDrop.rowKey({ layer: named.b.id }),
    edge: "before",
  });
  expect(mark({ group: "G" }, MIDDLE)).toEqual({
    row: layerDrop.rowKey({ group: "G" }),
    edge: "into",
  });
});
