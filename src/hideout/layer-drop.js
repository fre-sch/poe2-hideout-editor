/**
 * Where a row dragged in the layer list would land.
 *
 * A place is `{ group, before }`: the group the row will be in, and the id of
 * the layer it will stand before, `null` being last. `mark` says which row
 * shows it and how, as `{ row, edge }` -- edge `"before"`, `"after"` or
 * `"into"`. `null` is a drop that changes nothing, which is not offered.
 *
 * `dragged` is `{ layer: id }` or `{ group: name }`. `over` is the row under the
 * pointer, one of these or `END`, and `fraction` how far down that row the
 * pointer is. see decisions/layer-groups.
 */

/** The space under the last row. */
export const END = "end";

/** The strip under the list that takes a layer out of its group. */
export const OUTSIDE = "outside";

/** How much of a group row's edge means beside the group and not into it. */
const GROUP_EDGE = 0.3;

export function placeFor(document_, dragged, over, fraction, collapsed = []) {
  if (dragged.layer === undefined) {
    return placeOfGroup(document_, dragged.group, over, fraction, collapsed);
  }
  return placeOfLayer(document_, dragged.layer, over, fraction, collapsed);
}

/** Out of the layer's group and right behind it, for the strip. see t78. */
export function placeOutside(document_, id) {
  const layer = document_.findLayer(id);
  if (!layer || groupOf(layer) === null) return null;

  const last = document_.groupOf(id).at(-1);
  return {
    group: null,
    before: following(document_, last),
    mark: marked(OUTSIDE),
  };
}

/** The name a row goes by in a mark. */
export function rowKey(row) {
  if (row === END || row === OUTSIDE) return row;
  return row.layer === undefined ? `group:${row.group}` : `layer:${row.layer}`;
}

// -- a layer ------------------------------------------------------------------

function placeOfLayer(document_, id, over, fraction, collapsed) {
  const layer = document_.findLayer(id);
  if (!layer) return null;

  const place = layerPlace(document_, layer, over, fraction, collapsed);
  if (place === null) return null;
  const stays = [layer.id, following(document_, layer)].includes(place.before);
  return stays && place.group === groupOf(layer) ? null : place;
}

function layerPlace(document_, layer, over, fraction, collapsed) {
  if (over === END) return { group: null, before: null, mark: marked(END) };
  if (over.group !== undefined) {
    return onGroupRow(document_, layer, over, fraction, collapsed);
  }

  const other = document_.findLayer(over.layer);
  if (!other || other === layer) return null;
  const edge = fraction < 0.5 ? "before" : "after";
  return {
    group: groupOf(other),
    before: edge === "before" ? other.id : following(document_, other),
    mark: marked(over, edge),
  };
}

/**
 * The row stands for the group, so most of it joins. Its top edge is the way in
 * front of the group, and its bottom edge the way behind one that is folded --
 * the layers of an open one are below it instead.
 */
function onGroupRow(document_, layer, over, fraction, collapsed) {
  const members = document_.layersInGroup(over.group);
  const behind = following(document_, members.at(-1));
  if (fraction < GROUP_EDGE) {
    return { group: null, before: members[0].id, mark: marked(over, "before") };
  }
  if (collapsed.includes(over.group) && fraction > 1 - GROUP_EDGE) {
    return { group: null, before: behind, mark: marked(over, "after") };
  }
  if (layer.group === over.group) return null;
  return { group: over.group, before: behind, mark: marked(over, "into") };
}

// -- a group ------------------------------------------------------------------

/**
 * Beside another entry of the list, whichever of its rows the pointer is on: a
 * group is not put into a group. The nearer end of the entry is meant.
 */
function placeOfGroup(document_, name, over, fraction, collapsed) {
  const own = document_.layersInGroup(name);
  if (own.length === 0) return null;

  const place = groupPlace(document_, over, fraction, collapsed);
  if (place === null) return null;
  const stays = [own[0].id, following(document_, own.at(-1))];
  if (stays.includes(place.before)) return null;
  return place;
}

function groupPlace(document_, over, fraction, collapsed) {
  if (over === END) return { group: null, before: null, mark: marked(END) };

  const entry = document_.layerOutline().find((other) => holds(other, over));
  if (!entry) return null;
  const rows = rowsOf(entry, collapsed);
  const index = rows.findIndex((row) => rowKey(row) === rowKey(over));
  if ((index + fraction) / rows.length < 0.5) {
    return {
      group: null,
      before: entry.layers[0].id,
      mark: marked(rows[0], "before"),
    };
  }
  return {
    group: null,
    before: following(document_, entry.layers.at(-1)),
    mark: marked(rows.at(-1), "after"),
  };
}

function holds(entry, row) {
  if (row.group !== undefined) return entry.group === row.group;
  return entry.layers.some((layer) => layer.id === row.layer);
}

function rowsOf(entry, collapsed) {
  const layers = entry.layers.map((layer) => ({ layer: layer.id }));
  if (entry.group === null) return layers;
  if (collapsed.includes(entry.group)) return [{ group: entry.group }];
  return [{ group: entry.group }, ...layers];
}

// -- both ---------------------------------------------------------------------

function marked(row, edge = "before") {
  return { row: rowKey(row), edge };
}

/** The id of the layer after this one, or `null` for the last. */
function following(document_, layer) {
  const index = document_.layers.indexOf(layer);
  return document_.layers[index + 1]?.id ?? null;
}

/** Absent on the layers of a file that had no groups. */
function groupOf(layer) {
  return layer.group ?? null;
}
