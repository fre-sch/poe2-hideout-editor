/**
 * The manual: a chapter per topic, in a sidebar of its own so that a gesture can
 * be tried while its chapter is open. It closes no other sidebar, several of its
 * chapters being about one of them. see decisions/help-dialog.
 *
 * What a tooltip says is not repeated here.
 */

import { signal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";

import * as state from "../state.js";

const CHAPTERS = [
  ["Projects", Projects],
  ["Viewport", Viewport],
  ["Adding doodads", AddingDoodads],
  ["Selecting and moving doodads", SelectingDoodads],
  ["Copying doodads", CopyingDoodads],
  ["Configuring an array", ConfiguringAnArray],
  ["Layers", Layers],
  ["Groups", Groups],
  ["Exporting", Exporting],
  ["Keys and mouse", KeysAndMouse],
];

/** The title of the open chapter, or `null`. Kept while the manual is closed. */
const openChapter = signal(null);

export function ManualButton() {
  return (
    <button
      type="button"
      class="btn btn-link btn-sm"
      onClick={state.toggleManual}
    >
      Manual
    </button>
  );
}

export function ManualSidebar() {
  if (!state.showManual.value) return null;
  return (
    <div class="sidebar" id="manual-sidebar">
      <div class="d-flex justify-content-between align-items-center">
        <h2>Manual</h2>
        <button
          type="button"
          class="btn-close btn-close-white"
          aria-label="Close the manual"
          onClick={state.toggleManual}
        ></button>
      </div>
      <hr />
      {CHAPTERS.map(([title, Text]) => (
        <Chapter title={title} open={openChapter.value === title}>
          <Text />
        </Chapter>
      ))}
    </div>
  );
}

/**
 * One at a time, so that the titles stay in reach. A long chapter closing above
 * this one would carry its title out of sight, hence the scrolling.
 */
function Chapter({ title, open, children }) {
  const summary = useRef(null);
  useEffect(() => {
    if (open) summary.current.scrollIntoView({ block: "nearest" });
  }, [open]);

  return (
    <details
      class="sidebar-item manual-chapter"
      open={open}
      onToggle={(event) => toggled(title, event.currentTarget.open)}
    >
      <summary ref={summary}>{title}</summary>
      {children}
    </details>
  );
}

function toggled(title, open) {
  if (open) openChapter.value = title;
  else if (openChapter.value === title) openChapter.value = null;
}

function Key({ children }) {
  return <span class="shortcut">{children}</span>;
}

/** An icon of the editor, as the text refers to it. */
function Icon({ name, label }) {
  return <i class={`bi ${name}`} role="img" aria-label={label}></i>;
}

// -- the chapters --------------------------------------------------------------

function Projects() {
  return (
    <>
      <p>
        What you work on is a project. Start one with <b>New</b>, or <b>Load</b>{" "}
        a .hideout file from the game or a project file.
      </p>
      <p>
        Every change is kept in this browser as you make it, and the last
        project is open again when you come back. <b>Projects</b> lists them
        all, to open, rename, duplicate or delete.
      </p>
      <p>
        <b>There is no undo.</b> Duplicate a project before trying something.
      </p>
      <p>
        Loading a file you already have as a project opens that project. If only
        the name is the same, you are asked whether to replace it.
      </p>
      <p>
        Clearing the browser's site data deletes the projects.{" "}
        <b>Save as file</b> keeps one safe, with its layers, groups and arrays.
      </p>
    </>
  );
}

function Viewport() {
  return (
    <>
      <ul>
        <li>
          Drag with the <Key>middle mouse button</Key> to pan.
        </li>
        <li>
          Turn the <Key>mouse wheel</Key> to zoom at the pointer.
        </li>
        <li>
          Drag sideways with the <Key>right mouse button</Key> to turn the view,
          and press <Key>G</Key> to turn it back to the game's perspective.
        </li>
        <li>
          Press <Key>F</Key> to frame the selection.
        </li>
      </ul>
      <p>
        Turning the view helps with selecting: line a diagonal row of doodads up
        with the screen, and a box fits around it.
      </p>
      <p>
        The checkboxes over the view show and hide the doodads' names, the grid,
        how much room each doodad takes, and the tree crowns the game hides when
        they block the camera.
      </p>
      <p>
        The line around the hideout is a guide. The editor does not check where
        doodads may stand, the game does.
      </p>
    </>
  );
}

function AddingDoodads() {
  return (
    <>
      <p>
        <b>Add doodad</b> under the layer list opens the palette. Search it by
        name, or narrow it by category and tag: a click includes one, a second
        click excludes it.
      </p>
      <ul>
        <li>
          <Key>Drag</Key> a doodad into the view to place it there.
        </li>
        <li>
          <Key>Double-click</Key> one to place it in the middle of the view.
        </li>
      </ul>
      <p>
        It goes in the layer being worked on. If that is hidden or locked, or if
        you are working on a group, dragging makes a new layer for it.
      </p>
      <p>
        Working on an array, the palette sets what the array is made of. See{" "}
        <i>Configuring an array</i>.
      </p>
    </>
  );
}

function SelectingDoodads() {
  return (
    <>
      <p>
        <Key>Click</Key> a doodad, or <Key>drag</Key> a box around several.
        Start with <Key>Shift</Key> held to add to the selection, or{" "}
        <Key>Ctrl</Key> to remove from it. A click on a layer selects all of its
        doodads.
      </p>
      <p>The selection has a box of its own:</p>
      <ul>
        <li>Drag inside of it to move the doodads.</li>
        <li>Drag the handle above it to turn them.</li>
        <li>
          Drag its edges and corners to spread the doodads out or bring them
          together. They keep their size.
        </li>
      </ul>
      <p>
        <Key>Del</Key> deletes the selection, <Key>Esc</Key> clears it.
      </p>
      <p>
        The <b>Selection</b> tab lists the selected doodads. The number steps
        through a doodad's variations, the button beside it mirrors it. Point at
        a row to see which doodad it is.
      </p>
      <p>
        Doodads of an array, and those in a hidden or locked layer, cannot be
        selected.
      </p>
    </>
  );
}

function CopyingDoodads() {
  return (
    <>
      <p>
        Press <Key>D</Key> to duplicate the selection at the mouse position. The
        copies are selected, and go in the layer being worked on. If that is
        hidden, locked or an array, or if you are working on a group, they get a
        new layer.
      </p>
      <p>
        <Icon name="bi-copy" label="Duplicate" /> under the layer list
        duplicates the layer, array or group being worked on. The copy lies
        exactly on the original, ready to be dragged off.
      </p>
      <p>
        For many copies in a regular pattern, use an array. See{" "}
        <i>Configuring an array</i>.
      </p>
    </>
  );
}

function ConfiguringAnArray() {
  return (
    <>
      <p>
        An array places doodads along a shape: a grid, an ellipse, a polygon, a
        line or a curve. Select the doodads to make it of, and press{" "}
        <b>Add array</b>. They become the array, in a layer of its own.
      </p>
      <p>
        <Icon name="bi-grid-3x3" label="The grid icon" /> in its row of the
        layer list opens and closes the settings:
      </p>
      <ul>
        <li>
          <b>Shape</b>: which one, where, how large, and how many doodads.
        </li>
        <li>
          <b>Rotation</b>: the angle of the doodads, a step added from one to
          the next, and whether they follow the shape.
        </li>
        <li>
          <b>Randomness</b>: how far each one strays from its place.
        </li>
        <li>
          <b>Source</b>: the doodads it is made of, which variations are used,
          and which are mirrored.
        </li>
      </ul>
      <p>
        In the view, drag the outline to move the array, and its handles to
        resize or turn it. Lines and curves have a handle at each end, and a
        curve two more to bend it.
      </p>
      <p>
        To change its doodads, <Key>double-click</Key> one in the palette. With{" "}
        <Key>Shift</Key> held, or by dragging it into the view, it joins the
        ones already used.
      </p>
      <p>
        <Icon name="bi-scissors" label="Detach" /> under the layer list turns
        the array into ordinary doodads. The settings cannot be brought back.
      </p>
    </>
  );
}

function Layers() {
  return (
    <>
      <p>
        <Key>Click</Key> a layer to work on it: its doodads are selected, and
        new ones go there.
      </p>
      <p>
        <b>Add layer</b> makes a new one, and moves the selected doodads into
        it.
      </p>
      <ul>
        <li>
          <Key>Drag</Key> a row to change the order. A line shows where it
          lands.
        </li>
        <li>
          <Key>Double-click</Key> a name to change it. <Key>Esc</Key> keeps the
          old one.
        </li>
        <li>Click the coloured square to change the colour in the view.</li>
        <li>
          <Icon name="bi-eye" label="The eye" /> hides a layer, which also
          leaves it out of the export.
        </li>
        <li>
          <Icon name="bi-lock" label="The lock" /> keeps its doodads from being
          selected. They are exported.
        </li>
      </ul>
      <p>
        Deleting a layer keeps its doodads, they move to a neighbouring layer.
        Deleting an array deletes its doodads.
      </p>
    </>
  );
}

function Groups() {
  return (
    <>
      <p>
        A group holds layers that belong together. <Key>Click</Key> its row to
        move and turn all of them at once, arrays included. Click a layer in it
        to work on that layer alone. Hidden and locked layers stay where they
        are.
      </p>
      <ul>
        <li>
          <b>Add group</b> puts the layer being worked on in a new group.
        </li>
        <li>
          <Key>Drag</Key> a layer onto the group's row, or between its layers,
          to put it in the group.
        </li>
        <li>
          Drag it out of the group, or onto the strip that appears under the
          list, to take it out.
        </li>
        <li>Drag the group's row to move the group in the list.</li>
      </ul>
      <p>
        A group cannot be spread out. Select the doodads with a box, or work on
        the array by itself.
      </p>
      <p>
        <Icon name="bi-bullseye" label="Align" /> puts the other arrays of the
        group on the centre of the array being worked on.
      </p>
    </>
  );
}

function Exporting() {
  return (
    <>
      <p>
        <b>Export .hideout</b> writes the file to import in the game. Arrays
        become ordinary doodads in it, and layers and groups are not part of it.
        Your project keeps them.
      </p>
      <p>
        Hidden layers are left out, which is a way of exporting a part of a
        hideout.
      </p>
      <p>
        The game imports 750 doodads and drops the rest without saying so. The
        editor warns you before that happens. Layers are exported from the top
        of the list to the bottom, so what matters most belongs at the top.
        Waypoint, stash and the like do not count.
      </p>
    </>
  );
}

const ACTIONS = [
  ["Click, drag", "Select"],
  ["Shift + drag", "Add to the selection"],
  ["Ctrl + drag", "Remove from the selection"],
  ["Drag in the box", "Move the selection"],
  ["Middle drag", "Pan"],
  ["Right drag", "Turn the view"],
  ["Wheel", "Zoom"],
  ["D", "Duplicate at the mouse position"],
  ["Del", "Delete the selection"],
  ["Esc", "Clear the selection"],
  ["F", "Frame the selection"],
  ["G", "Back to the game's perspective"],
  ["H", "Open and close this manual"],
];

function KeysAndMouse() {
  return (
    <>
      <table class="manual-actions">
        <tbody>
          {ACTIONS.map(([action, effect]) => (
            <tr>
              <th scope="row">
                <Key>{action}</Key>
              </th>
              <td>{effect}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        The keys work while the view has the focus. Click it once if one does
        nothing.
      </p>
    </>
  );
}
