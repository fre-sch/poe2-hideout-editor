/**
 * The layer panel: organise a layout into parts, and say which part is being
 * worked on.
 *
 * Picking a row is the whole of that saying -- it marks where new doodads land,
 * selects the layer's doodads, and on an array raises the box and its handles.
 * It answers every click, not only the ones that move the mark, so the way back
 * to a selection just dismissed is the row it is already on.
 *
 * The row itself is the control, with no radio button in it: the mark on the
 * row's background says which row is up. see t68, t69. The
 * controls the row carries keep their own clicks, see `pickRow`.
 *
 * The list is a tree and a pick runs over both kinds of row: pick a layer and
 * that layer is worked on, pick the group and every member comes up under one
 * box. see decisions/layer-groups, t65, t66.
 *
 * The tree is `HideoutDocument.layerOutline`. A group's rows are adjacent
 * because the document tidies its layers, so the list still reads top to bottom
 * as export order.
 *
 * Order and membership are written where they are read: a row is dragged to its
 * place, and a layer's place says its group. see `hideout/layer-drop.js`, t70,
 * t111.
 *
 * A row carries what a layer is and how it stands -- name, colour, tally, two
 * flags. Copying, deleting and filling it are the bar's, drawn once and acting
 * on the layer the pick names. see `LayerActions`, t45.
 *
 * The layers are the document's and this is the only place they are edited: it
 * mutates them and then calls `state.layersChanged`, which the viewport and
 * this panel both listen to. see `state.js`.
 *
 * A layer's doodad count is read from the document, the count signal being the
 * proxy for it -- deleting doodads publishes it.
 *
 * The panel shows before a file is loaded, holding an empty list. It takes the
 * sidebar's leftover height, and carries no prose above the list: what the list
 * means is in the help modal. see t79.
 *
 * A tab rather than a section of its own, sharing the place with the selection.
 * see `tabs.jsx`, t48.
 */

import * as layerDrop from "../hideout/layer-drop.js";
import * as state from "../state.js";
import {
  AddArrayButton,
  ArrayButtons,
  ArraySettingsToggle,
} from "./arrays.jsx";
import { ActionButton, SelectionBadge } from "./buttons.jsx";
import * as dragScroll from "./drag-scroll.js";
import { Name } from "./name.jsx";
import { AddDoodadButton } from "./palette.jsx";

export default function Layers() {
  const loaded = state.hideoutDocument.value !== null;
  const selected = state.selection.value.length;
  return (
    <>
      <ul
        class={rowClass(
          "list-unstyled mb-2 layer-list",
          state.dropEdge(layerDrop.END) && "layer-drop-end",
        )}
        onDragOver={dragOverList}
        onDragLeave={leaveList}
        onDrop={dropRow}
      >
        {outline().map((entry) =>
          entry.group === null ? (
            <LayerRows layers={entry.layers} />
          ) : (
            <GroupRows entry={entry} />
          ),
        )}
      </ul>
      <LayerActions />
      <div class="d-flex gap-1 flex-nowrap">
        <button
          type="button"
          class="btn btn-secondary btn-sm text-nowrap"
          disabled={!loaded}
          title={addLayerTitle(selected)}
          onClick={addLayer}
        >
          <i class="bi bi-layers"></i> Add layer
          <SelectionBadge count={selected} />
        </button>
        <AddArrayButton />
        <AddGroupButton />
      </div>
    </>
  );
}

function addLayerTitle(selected) {
  if (selected === 0) return "A new empty layer.";
  return `A new layer holding the ${selected} selected doodads.`;
}

/** The list as it is drawn, and a subscription to it changing. */
function outline() {
  state.layers.value;
  return document_()?.layerOutline() ?? [];
}

/**
 * The rows of some layers, each drawn from its values -- see `LayerRow` for why
 * every one of them is a prop.
 *
 * `indented` marks a member of a group, which is what the indent says: these
 * rows belong to the row above them.
 */
function LayerRows({ layers, indented = false }) {
  return layers.map((layer) => (
    <LayerRow
      layer={layer}
      name={layer.name}
      color={layer.color}
      group={layer.group}
      visible={layer.visible}
      locked={layer.locked}
      array={isArray(layer)}
      indented={indented}
      mark={layerMark(layer)}
      editing={state.editingName("layer", layer.id)}
    />
  ));
}

/**
 * What is being worked on is a set of rows, not one row: a pick names a layer
 * or a group and the other kind comes with it. Both are drawn, at two strengths
 * of one colour, the brighter being the row that was picked. see t68.
 *
 * `null` for a row that is neither, which draws no mark.
 */
function layerMark(layer) {
  if (state.activeLayer.value === layer.id) return "active";
  if (inGroup(layer) && state.activeGroup.value === layer.group) {
    return "related";
  }
  return null;
}

/** A group row is marked by its own pick, or by one of its layers'. */
function groupMark(group, layers) {
  if (state.activeGroup.value === group) return "active";
  if (layers.some((layer) => layer.id === state.activeLayer.value)) {
    return "related";
  }
  return null;
}

/**
 * A click anywhere on the row works on it -- unless it landed on a control the
 * row carries, which means what it means.
 *
 * The swatch, the array settings, the two flag toggles, the fold caret and the
 * name editor are all such controls, and one test finds them: they are the form elements in a row
 * that is otherwise text. The name while it is being read is not among them. It
 * is part of the row and picks it, and the double click that opens the editor
 * costs only the selection the pick asked for.
 *
 * Every click and not only the ones that move the mark: clicking the row already
 * being worked on is how a selection just dismissed is asked for again.
 */
function pickRow(event, pick) {
  if (event.target.closest("button, input")) return;
  pick();
}

/**
 * A row picked up. The name goes along as text because Firefox refuses to start
 * a drag with no data on it; the list itself acts on `state.draggedRow`.
 */
function startDrag(event, row, name) {
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", name);
  state.startRowDrag(row);
}

function endDrag() {
  dragScroll.stop();
  state.endRowDrag();
}

/** Answered by the list and not by its rows, there being gaps between them. */
function dragOverList(event) {
  const dragged = state.draggedRow.value;
  if (dragged === null) return;

  const list = event.currentTarget;
  dragScroll.follow(list, event.clientY);
  const { row, fraction } = rowAt(list, event.clientY);
  offer(
    event,
    layerDrop.placeFor(
      document_(),
      dragged,
      row,
      fraction,
      state.collapsedGroups.value,
    ),
  );
}

/** The row at a height, and how far down it that is. */
function rowAt(list, y) {
  for (const element of list.children) {
    const { top, bottom, height } = element.getBoundingClientRect();
    if (y >= bottom) continue;

    const { layer, group } = element.dataset;
    return {
      row: layer === undefined ? { group } : { layer },
      fraction: Math.max(0, (y - top) / height),
    };
  }
  return { row: layerDrop.END, fraction: 0 };
}

/** The browser refuses a drop, cursor and all, unless `preventDefault` is called. */
function offer(event, place) {
  state.offerPlace(place);
  if (place === null) return;

  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
}

/** Moving onto something inside the target is a `dragleave` too. */
function leaveList(event) {
  if (event.currentTarget.contains(event.relatedTarget)) return;
  dragScroll.stop();
  state.offerPlace(null);
}

/**
 * What is being worked on is taken up again when a layer changed its group:
 * what moves together has changed, and the box on the canvas shows the set as it
 * was. A drop does not pick the row, picking is the click's.
 */
function dropRow(event) {
  const dragged = state.draggedRow.value;
  const place = state.rowPlace.value;
  endDrag();
  if (dragged === null || place === null) return;

  event.preventDefault();
  if (dragged.layer === undefined) {
    document_().placeGroup(dragged.group, place.before);
    state.layersChanged();
    return;
  }

  const layer = document_().findLayer(dragged.layer);
  const regrouped = (layer.group ?? null) !== place.group;
  document_().placeLayer(layer.id, place);
  state.layersChanged();
  if (regrouped) reactivate(layer);
}

/**
 * The way out of a group: a strip in the actions bar, there only while a layer
 * that is in one is being dragged.
 *
 * Under the list rather than in it: the bar does not scroll, so the target is
 * in the same place for every drag. see t78.
 *
 * The strip's height comes off the list, so nothing under it moves as it comes
 * and goes. There only for the drag it answers -- a layer in no group has no
 * group to leave.
 */
function LeaveGroup() {
  const dragged = state.draggedRow.value;
  if (dragged === null || dragged.layer === undefined) return null;
  const place = layerDrop.placeOutside(document_(), dragged.layer);
  if (place === null) return null;

  return (
    <div
      class={rowClass(
        "layer-drop-out",
        state.dropEdge(layerDrop.OUTSIDE) && "layer-drop-into",
      )}
      onDragOver={(event) => offer(event, place)}
      onDragLeave={leaveList}
      onDrop={dropRow}
    >
      <i class="bi bi-box-arrow-left"></i> Drop here to leave the group
    </div>
  );
}

/**
 * A new group holding the layer being worked on, which is the only layer the
 * button can mean: a group is a name its layers carry, so there is no empty
 * group to make and nothing to make it out of but a layer.
 *
 * The name is the next free `Group N`, the way a new layer is the next
 * `Layer N`, and is renamed by double-clicking the group row. see t67.
 */
function AddGroupButton() {
  const layer = activeLayer();
  return (
    <button
      type="button"
      class="btn btn-secondary btn-sm text-nowrap"
      disabled={layer === null}
      title={
        layer === null
          ? "Pick a layer to put in a new group"
          : `A new group holding the layer '${layer.name}'`
      }
      onClick={() => addGroup(layer)}
    >
      <i class="bi bi-collection"></i> Add group
    </button>
  );
}

/** A row's classes: what it is, and how it stands to what is worked on. */
function rowClass(...names) {
  return names.filter(Boolean).join(" ");
}

/** A layer's `group` is absent on the layers of a file that had no groups. */
function inGroup(layer) {
  return layer.group !== null && layer.group !== undefined;
}

/**
 * A group: its own row, and its layers under it unless it is folded shut.
 *
 * The members are drawn even while the group is the active one. A group is not
 * a thing apart from its layers, and a list that hid them while they were being
 * moved would be hiding what is moving.
 */
function GroupRows({ entry }) {
  const collapsed = state.collapsedGroups.value.includes(entry.group);
  const lockable = entry.layers.filter((layer) => !isArray(layer));
  return (
    <>
      <GroupRow
        group={entry.group}
        layers={entry.layers}
        collapsed={collapsed}
        visible={entry.layers.every((layer) => layer.visible)}
        locked={lockable.length > 0 && lockable.every((layer) => layer.locked)}
        lockable={lockable.length > 0}
        count={entry.layers.reduce(
          (total, layer) => total + doodadsIn(layer).length,
          0,
        )}
        mark={groupMark(entry.group, entry.layers)}
        editing={state.editingName("group", entry.group)}
      />
      {collapsed ? null : <LayerRows layers={entry.layers} indented />}
    </>
  );
}

/**
 * What a group is and how it stands: whether it is being worked on, its name,
 * how many doodads it holds, and the two flags -- which are its members' flags,
 * read as "all of them" and written to all of them.
 *
 * Nothing outside this panel learns what a group is: `viewport/groups.js` goes
 * on obeying two booleans per layer, the way it did before groups existed. It is
 * the reason a group is a name and not an object, applied to the flags.
 *
 * The name is committed once, when the editor is closed, and not per keystroke.
 * A group is its name, so every keystroke would be a group -- one that the
 * members are moved into, that a half-typed name may collide with, and that the
 * fold state and the active group both have to follow. See `Name`.
 */
function GroupRow({
  group,
  layers,
  collapsed,
  visible,
  locked,
  lockable,
  count,
  mark,
  editing,
}) {
  const edge = state.dropEdge(layerDrop.rowKey({ group }));
  return (
    <li
      class={rowClass(
        "layer-row",
        "group-row",
        mark && `layer-row-${mark}`,
        edge && `layer-drop-${edge}`,
      )}
      data-group={group}
      title={`Work on the group '${group}': its ${layers.length} layers move together. Drop a layer here to put it in the group`}
      onClick={(event) => pickRow(event, () => activateGroup(group, layers))}
      draggable={!editing}
      onDragStart={(event) => startDrag(event, { group }, group)}
      onDragEnd={endDrag}
    >
      <button
        type="button"
        class="btn btn-sm btn-link p-0 group-caret"
        title={collapsed ? "Show these layers" : "Fold this group"}
        onClick={() => state.toggleCollapsed(group)}
      >
        <i
          class={`bi ${collapsed ? "bi-caret-right-fill" : "bi-caret-down-fill"}`}
        ></i>
      </button>
      <i class="bi bi-collection" title="A layer group"></i>
      <Name
        name={group}
        editing={editing}
        title="The name of this group, which is what its layers carry"
        edit={() => state.editName("group", group)}
        commit={(typed) => renameGroup(group, typed)}
      />
      <span class="layer-count">{count}</span>
      <Toggle
        layers={layers}
        flag="visible"
        enabled={visible}
        on="bi-eye"
        off="bi-eye-slash"
        title="Visible: every layer of the group"
      />
      {lockable ? (
        <Toggle
          layers={layers.filter((layer) => !isArray(layer))}
          flag="locked"
          enabled={locked}
          on="bi-lock"
          off="bi-unlock"
          title="Locked: every layer of the group"
        />
      ) : null}
    </li>
  );
}

/**
 * The actions, once, acting on whatever row is picked -- a layer, or a group.
 *
 * A group answers the same two slots as a layer, meaning them of the whole
 * group: duplicating copies every member into a group of its own, deleting takes
 * them all after saying so.
 *
 * The array half stays a layer's: an array is one member of a group, and the
 * align and the detach are about that one array.
 *
 * A slot that does not apply is disabled and not hidden -- a hidden slot takes
 * its width with it and the rest slide over, and a delete button that moves is
 * a delete button pressed by accident. The `title` says why a slot is off.
 *
 * The slots are grouped by what they act on, in two `btn-group`s: the two any
 * layer answers, and the two only an array answers. see t47.
 *
 * Add doodad stays outside both, placing a doodad in the layer rather than
 * acting on the layer. It is the palette's.
 *
 * The bar also holds the way out of a group, above the buttons and only while a
 * grouped layer is being dragged -- this is the part of the panel that does not
 * scroll. see `LeaveGroup`, t78.
 */
function LayerActions() {
  const target = activeTarget();
  return (
    <div class="mb-2 layer-actions">
      <LeaveGroup />
      <div class="d-flex gap-1 flex-nowrap align-items-center">
        <AddDoodadButton />
        <div class="btn-group" role="group" aria-label="This layer">
          <ActionButton
            icon="bi-copy"
            title={`Duplicate this ${target.what}`}
            disabled={!target.canDuplicate}
            onClick={target.duplicate}
          />
          <ActionButton
            icon="bi-trash"
            extra="text-danger"
            title={target.deleteTitle}
            disabled={!target.canDelete}
            onClick={target.remove}
          />
        </div>
        <ArrayButtons layer={arrayOf(target.layer)} />
      </div>
    </div>
  );
}

/**
 * What the bar acts on: the group being worked on, the layer being worked on, or
 * neither -- one shape either way, so the bar reads its slots and does not ask
 * which kind of thing it is holding.
 *
 * `what` names the thing in every title, which is the whole of what the bar says
 * differently for a group.
 */
function activeTarget() {
  state.layers.value;
  const group = state.activeGroup.value;
  if (group !== null && document_()?.layersInGroup(group).length > 0) {
    return groupTarget(group);
  }

  const layer = activeLayer();
  if (layer === null) return NO_TARGET;
  return layerTarget(layer);
}

/** The layer being worked on, and `null` while a group or nothing is. */
function activeLayer() {
  return document_()?.findLayer(state.activeLayer.value) ?? null;
}

const NO_TARGET = {
  what: "layer",
  layer: null,
  canDuplicate: false,
  duplicate: () => {},
  canDelete: false,
  deleteTitle: "Delete this layer",
  remove: () => {},
};

function groupTarget(group) {
  const target = neighbourOfGroup(group);
  return {
    what: "group",
    layer: null,
    canDuplicate: true,
    duplicate: () => duplicateGroup(group),
    canDelete: target !== null,
    deleteTitle:
      target === null
        ? "Every layer is in this group, and a document keeps one layer"
        : "Delete this group and all its layers",
    remove: () => removeGroup(group, target),
  };
}

function layerTarget(layer) {
  return {
    what: "layer",
    layer,
    canDuplicate: true,
    duplicate: () => duplicate(layer),
    canDelete: state.layers.value.length > 1,
    deleteTitle: "Delete this layer",
    remove: () => remove(layer),
  };
}

/** A layer outside a group, to hand its doodads to when the group goes. */
function neighbourOfGroup(group) {
  return state.layers.value.find((layer) => layer.group !== group) ?? null;
}

/** Whether a layer carries a generator, which is what makes it an array. */
function isArray(layer) {
  return Boolean(document_().findGenerator(layer.id));
}

/** The layer if it carries a generator, and null for the bar to disable by. */
function arrayOf(layer) {
  if (layer === null) return null;
  return isArray(layer) ? layer : null;
}

/**
 * What a layer is and how it stands: which one is being worked on, its name, the
 * colour its doodads are drawn in, its tally, and its two flags. What is done to
 * it is the bar's, below.
 *
 * The swatch leads the row rather than sitting by the name: it is read against
 * the canvas, and a column of swatches down the left is the same list the
 * doodads make out there.
 *
 * An array's row carries the button for its settings and no lock, its doodads
 * being unselectable already. It can still be the active layer, and the palette refuses to place
 * there and says why.
 *
 * Everything the row draws is passed as well as the layer it came off, and has
 * to be: `@preact/signals` skips a render when no prop changed by reference and
 * no signal read has changed, and a flag is written into the layer object the
 * row already holds. see t50, t42. Whether the layer is an
 * array is passed for the same reason.
 *
 * So a row is a function of the values it draws: the layer is what the controls
 * edit, the rest is what they show.
 */
function LayerRow({
  layer,
  name,
  color,
  group,
  visible,
  locked,
  array,
  indented,
  mark,
  editing,
}) {
  const edge = state.dropEdge(layerDrop.rowKey({ layer: layer.id }));
  return (
    <li
      class={rowClass(
        "layer-row",
        indented && "layer-row-grouped",
        mark && `layer-row-${mark}`,
        edge && `layer-drop-${edge}`,
      )}
      data-layer={layer.id}
      title={activateTitle(array, group)}
      onClick={(event) => pickRow(event, () => activate(layer))}
      draggable={!editing}
      onDragStart={(event) => startDrag(event, { layer: layer.id }, layer.name)}
      onDragEnd={endDrag}
    >
      <input
        type="color"
        class="form-control form-control-color layer-color"
        title="The colour this layer's doodads are drawn in"
        value={color}
        onInput={(event) => recolor(layer, event.currentTarget.value)}
      />
      <Name
        name={name}
        editing={editing}
        title="The name of this layer"
        edit={() => state.editName("layer", layer.id)}
        commit={(typed) => rename(layer, typed)}
      />
      {array && <ArraySettingsToggle layer={layer} />}
      <span class="layer-count">{doodadsIn(layer).length}</span>
      <Toggle
        layers={[layer]}
        flag="visible"
        enabled={visible}
        on="bi-eye"
        off="bi-eye-slash"
        title="Visible"
      />
      {array ? null : (
        <Toggle
          layers={[layer]}
          flag="locked"
          enabled={locked}
          on="bi-lock"
          off="bi-unlock"
          title="Locked"
        />
      )}
    </li>
  );
}

/**
 * What picking the row does. A layer in a group answers for itself, the group
 * row being what answers for the group -- so the group changes nothing about
 * this except that it is worth saying which one moves.
 */
function activateTitle(array, group) {
  const alone = group === null ? "" : ", by itself";
  if (array) return `Work on this array${alone}: its box and handles come up`;
  return `Work on this layer${alone}: new doodads land here, and its doodads are selected`;
}

/**
 * The two flags, which differ only in which icon says which way round.
 *
 * `flag` is what is written and `enabled` is what is drawn, which reads like one
 * thing said twice and is not: the value has to arrive as a prop for the row
 * above to redraw at all. See `LayerRow`.
 *
 * A list of layers rather than one, because a group's flag is its members'
 * flags: they are all written to what `enabled` was not, so a group half of
 * whose layers are hidden shows itself hidden and opens all of them at once.
 */
function Toggle({ layers, flag, enabled, on, off, title }) {
  return (
    <button
      type="button"
      class="btn btn-sm btn-link p-0"
      title={title}
      onClick={() => toggle(layers, flag, enabled)}
    >
      <i class={`bi ${enabled ? on : off}`}></i>
    </button>
  );
}

/**
 * Writes a flag on some layers, and asks again what is being worked on when
 * they are part of it.
 *
 * What is up on the canvas was derived from the flags when the row was picked:
 * a hidden layer's doodads are not selected and a hidden array does not ride
 * with its group. So a flag is something the answer depends on, and changing
 * one asks again.
 *
 * Only when these layers are part of what is up -- toggling an eye elsewhere
 * would otherwise throw away a selection the player banded by hand.
 */
function toggle(layers, flag, enabled) {
  for (const layer of layers) {
    layer[flag] = !enabled;
  }
  state.layersChanged();
  if (worksOn(layers)) reactivate(layers[0]);
}

/** Whether any of these layers is part of what is being worked on. */
function worksOn(layers) {
  const group = state.activeGroup.value;
  if (group !== null) return layers.some((layer) => layer.group === group);
  return layers.some((layer) => layer.id === state.activeLayer.value);
}

function document_() {
  return state.hideoutDocument.value;
}

/**
 * The doodads in a layer, and -- for a caller that renders -- a subscription to
 * their being deleted. Deletion is the one thing that changes a layer's tally
 * without changing the layer list, and `doodadCount` is how it is published:
 * the document itself cannot be subscribed to. See `state.js`.
 */
function doodadsIn(layer) {
  state.doodadCount.value;
  return document_().doodadsIn(layer.id);
}

/**
 * A layer renamed, once -- when the editor closes and not per keystroke, which
 * is what leaves an Escape something to put back. See `Name`.
 *
 * An empty name is no answer and is ignored, the way a group's is. The list is
 * drawn again either way: the editor has just gone, and the row has to come back
 * as text.
 */
function rename(layer, typed) {
  const name = typed.trim();
  if (name !== "") layer.name = name;
  state.layersChanged();
}

function groupNames() {
  return state.hideoutDocument.value?.groupNames() ?? [];
}

/**
 * A group holding one layer, which is all a new group can be: a group is a name
 * its layers carry, so it comes into being with its first member and not before.
 *
 * The layer becomes the group's only member and goes on being the layer worked
 * on, `reactivate` taking the group up instead when a group was up. Joining
 * moves the layer to the group's run -- here that is a run of one, and it is the
 * same `groupLayer` a drop calls.
 */
function addGroup(layer) {
  document_().groupLayer(layer.id, newGroupName());
  state.layersChanged();
  reactivate(layer);
}

/**
 * The next free `Group N`, the way a new layer is the next `Layer N`.
 *
 * Free rather than simply next: two groups cannot share a name, sharing one
 * *being* one group (see decisions/layer-groups), so a taken `Group 2` has to
 * be stepped over or "add group" would silently join it.
 */
function newGroupName() {
  const taken = groupNames();
  let number = taken.length + 1;
  while (taken.includes(`Group ${number}`)) number += 1;
  return `Group ${number}`;
}

/**
 * Takes up again whatever is being worked on, now that the membership has
 * changed. `fallback` is the layer that changed, and it is what is taken up when
 * the group that was active has just lost its last member.
 */
function reactivate(fallback) {
  const group = state.activeGroup.value;
  if (group === null) {
    const layer = document_().findLayer(state.activeLayer.value);
    if (layer) activate(layer);
    return;
  }

  const members = document_().layersInGroup(group);
  if (members.length > 0) {
    activateGroup(group, members);
    return;
  }
  activate(fallback);
}

/**
 * A group renamed, which is the name written on every member -- see
 * `model.renameGroup`. An empty name is no answer and is ignored, the way the
 * new-group prompt ignores one.
 *
 * The fold and the active group follow the name: they hold group names, and the
 * group they held is the one that has just been renamed.
 */
function renameGroup(group, renamed) {
  const name = renamed.trim();
  if (name === "" || name === group) {
    state.layersChanged();
    return;
  }

  document_().renameGroup(group, name);
  state.collapsedGroups.value = state.collapsedGroups.value.map((other) =>
    other === group ? name : other,
  );
  if (state.activeGroup.value === group) state.activeGroup.value = name;
  state.layersChanged();
}

/**
 * The colour this layer's doodads are drawn in. `onInput` rather than `onChange`
 * so that the canvas follows the picker while it is open: a colour is chosen by
 * looking at what it does to the hideout, not by reading a hex code.
 */
function recolor(layer, color) {
  layer.color = color;
  state.layersChanged();
}

/**
 * A new layer, holding whatever is selected. A layer is made to hold something,
 * and an empty selection still gives the empty layer -- so the one button
 * covers both, and the selection needs no button of its own.
 */
function addLayer() {
  const layer = document_().addLayer(`Layer ${state.layers.value.length + 1}`);
  document_().assign(state.selection.value, layer.id);
  state.layersChanged();
  activate(layer);
}

/**
 * A copy of a layer, which becomes the layer being worked on: a copy is made in
 * order to work on it, and it lands exactly on the original, so the one thing
 * wanted next is to drag it off.
 *
 * What "a copy" means differs by what the layer is, and that is the document's
 * answer -- see `model.duplicateLayer`. Here it is one gesture either way, which
 * is the bar's pattern: a slot whose meaning follows the layer.
 */
function duplicate(layer) {
  const copy = document_().duplicateLayer(layer.id);
  state.doodadCount.value = document_().doodads.length;
  state.layersChanged();
  activate(copy);
}

/**
 * A copy of a whole group, in a group of its own, which becomes the one being
 * worked on -- `duplicate`'s reasoning, one level up: the copy is made in order
 * to work on it, and it is standing exactly on the original.
 */
function duplicateGroup(group) {
  const copies = document_().duplicateGroup(group);
  state.doodadCount.value = document_().doodads.length;
  state.layersChanged();
  activateGroup(copies[0].group, copies);
}

/**
 * Working on a layer: it takes new doodads, and what it already holds is put in
 * front of the player.
 *
 * For an ordinary layer that is its doodads, selected -- the viewport skips the
 * hidden and the locked, so a locked layer answers with an empty selection. For
 * an array it is the box and its handles. The previous selection is dismissed
 * either way, one layer at a time being the point of the control.
 *
 * A layer in a group answers for itself: picking it says which of several
 * layers that move together, the group being picked by its own row. see
 * `activateGroup`, decisions/layer-groups.
 */
function activate(layer) {
  state.workOnLayer(layer.id);
  state.movingArrays.value = [];
  if (document_().findGenerator(layer.id)) {
    state.requestSelection([]);
    state.editArray(layer.id);
    return;
  }

  state.editArray(null);
  state.requestSelection(doodadsIn(layer));
}

/**
 * Working on a group: every ordinary member's doodads selected, and every array
 * member carried along with them under the one box.
 *
 * No array's own handles come up, however many arrays are in the group. Two
 * boxes over one array is two answers to what a drag would do, and the group is
 * the one being asked for; the array by itself is what its settings are for.
 *
 * A hidden array is left where it is, the way the viewport leaves a hidden
 * layer's doodads unselected: a layer that cannot be seen moving is a layer that
 * has moved without the player watching.
 *
 * No layer is active while a group is. A group is not a place a doodad lands, so
 * the palette refuses and names the layer to pick instead -- falling through to
 * some member would be the editor answering the question the pick asks.
 */
function activateGroup(group, layers) {
  state.workOnGroup(group);
  state.editArray(null);
  state.movingArrays.value = layers
    .filter((layer) => isArray(layer) && layer.visible)
    .map((layer) => layer.id);
  state.requestSelection(
    layers
      .filter((layer) => !isArray(layer))
      .flatMap((layer) => doodadsIn(layer)),
  );
}

/**
 * Deleting a layer never deletes doodads, and an array is the one exception --
 * its doodads are computed and there is nothing to hand them to. Either way what
 * happens is stated before it happens, because a player cannot undo finding out
 * afterwards.
 */
function remove(layer) {
  const target = neighbourOf(layer);
  const count = doodadsIn(layer).length;
  if (!confirm(removeWarning(layer, target, count))) return;

  const wasArray = Boolean(document_().findGenerator(layer.id));
  document_().removeLayer(layer.id, target.id);
  if (state.activeLayer.value === layer.id) {
    state.workOnLayer(target.id);
  }
  if (wasArray) {
    if (state.editedArray.value === layer.id) state.editArray(null);
    state.doodadCount.value = document_().doodads.length;
  }
  state.layersChanged();
}

function removeWarning(layer, target, count) {
  if (document_().findGenerator(layer.id)) {
    return (
      `Delete the array '${layer.name}'?\n\n` +
      `Its ${count} doodads are generated by it, so they are deleted with it. ` +
      `Detach the array first to keep them.`
    );
  }
  if (count === 0) {
    return `Delete the layer '${layer.name}'?\n\nIt holds no doodads.`;
  }
  return (
    `Delete the layer '${layer.name}'?\n\n` +
    `Its ${count} doodads are not deleted. They move to the layer ` +
    `'${target.name}'.`
  );
}

function neighbourOf(layer) {
  const layers = state.layers.value;
  const index = layers.indexOf(layer);
  return layers[index === 0 ? 1 : index - 1];
}

/**
 * Deleting a group deletes its layers, so it says how many and what becomes of
 * their doodads -- `remove`'s rule, said once for all of them rather than once
 * per layer, which would be a row of confirms nobody reads by the third.
 *
 * The doodads go to a layer outside the group, `neighbourOfGroup`'s answer: a
 * member would be about to be deleted itself.
 */
function removeGroup(group, target) {
  const layers = document_().layersInGroup(group);
  if (!confirm(removeGroupWarning(group, layers, target))) return;

  document_().removeGroup(group, target.id);
  state.collapsedGroups.value = state.collapsedGroups.value.filter(
    (other) => other !== group,
  );
  state.editArray(null);
  state.movingArrays.value = [];
  state.requestSelection([]);
  state.doodadCount.value = document_().doodads.length;
  state.layersChanged();
  activate(target);
}

function removeGroupWarning(group, layers, target) {
  const arrays = layers.filter((layer) => isArray(layer));
  const kept = layers
    .filter((layer) => !isArray(layer))
    .reduce((total, layer) => total + doodadsIn(layer).length, 0);
  const generated = arrays.reduce(
    (total, layer) => total + doodadsIn(layer).length,
    0,
  );
  return (
    `Delete the group '${group}' and its ${layers.length} layers?\n\n` +
    `Their ${kept} doodads are not deleted. They move to the layer ` +
    `'${target.name}'.` +
    (arrays.length === 0
      ? ""
      : `\n\nThe ${arrays.length} arrays among them generate their own ` +
        `${generated} doodads, so those are deleted with them. Detach an array ` +
        `first to keep its doodads.`)
  );
}
