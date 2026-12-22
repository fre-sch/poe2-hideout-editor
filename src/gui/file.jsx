/**
 * Loading a file, and the two ways of saving one.
 *
 * The two are the cost of a format of the editor's own: a project keeps layers
 * and generators, and a `.hideout` can carry neither. see
 * discussions/project-format-and-user-layers. Which file to hand the game is
 * the one thing a player must not get wrong, so the buttons differ in label and
 * colour and each says what it writes.
 *
 * Loading takes both, told apart by content rather than name -- a player who
 * picked the file has already said which it is.
 *
 * Or no file at all: a new hideout of a chosen type, its essentials laid out by
 * `hideout/scratch.js`. see t87, t88.
 *
 * Saving serializes the document and goes nowhere near the viewport: what is on
 * the canvas and what is in the file are the same doodads. see
 * decisions/transform-control-reparenting.
 */

import { useEffect, useRef, useState } from "preact/hooks";

import * as outlines from "../outlines.js";
import * as project from "../hideout/project.js";
import * as scratch from "../hideout/scratch.js";
import * as state from "../state.js";
import * as table from "../table.js";
import { HideoutDocument } from "../hideout/model.js";

export default function File() {
  const loaded = state.hideoutDocument.value !== null;
  return (
    <details class="sidebar-item" open={!loaded}>
      <summary>
        File
        <span class="details-summary-extra">
          &nbsp;
          <span class="text-body">{state.fileName.value}</span>
        </span>
      </summary>
      <div class="file-buttons">
        <NewHideout />
        <label class="btn btn-primary btn-sm" role="button">
          <i class="bi bi-folder2-open"></i> Load
          <input type="file" accept=".hideout,.json" hidden onChange={load} />
        </label>
        <button
          type="button"
          class="btn btn-success btn-sm"
          disabled={!loaded}
          onClick={exportHideout}
          title="The file for the game. Visible layers only, baked into one."
        >
          <i class="bi bi-box-arrow-down"></i> Export .hideout
        </button>
        <button
          type="button"
          class="btn btn-secondary btn-sm"
          disabled={!loaded}
          onClick={saveProject}
          title="Your work, layers and all. The game cannot read it."
        >
          <i class="bi bi-hdd"></i> Save project
        </button>
      </div>
      <p class="usage-text">
        New starts a hideout of the type chosen, its essentials laid out around
        the map device. Load takes a `.hideout` or a saved project. Export
        writes the game's file, from the visible layers. Save project writes the
        editor's, from all of them.
      </p>
      <LoadError />
    </details>
  );
}

/**
 * A file the parser rejects says so, and says where -- a tab that no longer
 * hangs still tells the player nothing. see t2.
 */
function LoadError() {
  if (state.loadError.value === null) return null;
  return (
    <p class="text-danger mt-2 mb-0">{`${state.loadError.value.message}`}</p>
  );
}

/**
 * A button opening a menu of the hideout types. The types are named in English,
 * the language a new hideout is written in, whatever the loaded document's.
 *
 * The menu is a native popover: Bootstrap's dropdown needs Bootstrap's
 * JavaScript, which is not loaded, and a popover closes on a click outside and
 * on Escape by itself.
 */
function NewHideout() {
  const [types, setTypes] = useState(null);
  const menu = useRef(null);
  useEffect(() => {
    table
      .hideoutsIn("English")
      .then(setTypes)
      .catch((error) => (state.loadError.value = error));
  }, []);

  const choose = (type) => {
    menu.current.hidePopover();
    startNew(type);
  };
  return (
    <>
      <button
        type="button"
        class="btn btn-primary btn-sm dropdown-toggle"
        popovertarget="new-hideout-menu"
        disabled={!types}
        onClick={(event) => placeUnder(menu.current, event.currentTarget)}
        title="A new hideout of a chosen type, its essentials laid out around the map device."
      >
        <i class="bi bi-file-earmark-plus"></i> New
      </button>
      <ul
        id="new-hideout-menu"
        class="dropdown-menu new-hideout-menu"
        popover="auto"
        ref={menu}
      >
        {(types?.enabled ?? []).map((type) => (
          <li>
            <button
              type="button"
              class="dropdown-item new-hideout-type"
              onClick={() => choose(type)}
            >
              {type.name}
              {type.file ? null : <span class="no-outline">no outline</span>}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * A popover opens in the middle of the window. Runs on the click, which comes
 * before the popover opens.
 */
function placeUnder(menu, button) {
  const below = button.getBoundingClientRect();
  menu.style.top = `${below.bottom + MENU_GAP}px`;
  menu.style.left = `${below.left}px`;
  menu.style.maxHeight = `${window.innerHeight - below.bottom - 4 * MENU_GAP}px`;
}

const MENU_GAP = 2;

async function startNew(type) {
  try {
    const hideout = scratch.hideout(type, await outlines.ringsOf(type.hash));
    open(hideout, `${type.name}.hideout`);
  } catch (error) {
    state.loadError.value = error;
  }
}

async function load(event) {
  const [file] = event.target.files;
  // The same file twice in a row is a real thing to want, and without this the
  // input reports no change the second time.
  event.target.value = "";
  if (!file) return;

  try {
    const text = await file.text();
    const hideout = project.looksLikeProject(text)
      ? project.parse(text)
      : HideoutDocument.fromText(text);

    open(hideout, file.name);
  } catch (error) {
    state.loadError.value = error;
  }
}

/** Makes `hideout` the document being edited, as if read from `fileName`. */
function open(hideout, fileName) {
  state.hideoutDocument.value = hideout;
  state.layers.value = [...hideout.layers];
  state.workOnLayer(firstOrdinaryLayer(hideout).id);
  state.fileName.value = fileName;
  state.hideoutType.value = hideout.header.hideout_hash;
  state.fileType.value = {
    hash: hideout.header.hideout_hash,
    name: hideout.header.hideout_name,
  };
  state.language.value = hideout.header.language;
  state.doodadCount.value = hideout.doodads.length;
  state.loadError.value = null;
  // A loaded file resets the GUI. The palette in particular describes one
  // document -- its table is the document's language, and its names have been
  // checked against the document's own -- so a palette that survived a load
  // would be describing the previous file.
  state.showPalette.value = false;
  // And an array's handles and settings with it, for the same reason: they
  // describe one array of one document.
  state.editArray(null);
  // Folded groups are the previous document's groups.
  state.collapsedGroups.value = [];
}

/**
 * Where new doodads land after a load: the first layer that is not an array.
 *
 * An array writes its own doodads and writes over anything else in its layer,
 * so making one the active layer is a way of losing a doodad the moment a
 * parameter changes. A project whose every layer is an array falls back to the
 * first of them, and the palette refuses to place there.
 */
function firstOrdinaryLayer(hideout) {
  const ordinary = hideout.layers.find(
    (layer) => !hideout.findGenerator(layer.id),
  );
  return ordinary ?? hideout.layers[0];
}

function saveProject() {
  const document_ = state.hideoutDocument.value;
  download(project.serialize(document_), `${baseName()}.project.json`);
}

/**
 * The limit is checked here because here is the last moment it can be. The game
 * truncates an oversized import silently, in file order, so a player who is not
 * told now finds out by missing doodads later.
 *
 * It warns rather than refuses: the count is the editor's best reading of a
 * rule measured in game, and a player who knows better must still be able to
 * write the file.
 */
/**
 * Hidden layers are left out of the export on purpose, and the sidebar says so.
 * Hiding all of them is the one case that cannot be meant: it writes a hideout
 * with nothing in it, and the game reads exactly that.
 */
const EMPTY_WARNING =
  "Every layer holding doodads is hidden, so this exports an empty hideout.\n\n" +
  "Export anyway?";

function exportHideout() {
  const document_ = state.hideoutDocument.value;
  const counted = project.count(document_);
  if (hidesEverything(document_, counted) && !confirm(EMPTY_WARNING)) return;
  if (counted.exceeded && !confirm(limitWarning(counted))) return;

  download(project.bake(document_), `${baseName()}.hideout`);
}

function hidesEverything(document_, counted) {
  return counted.total === 0 && document_.doodads.length > 0;
}

function limitWarning(counted) {
  return (
    `This exports ${counted.placed} placed doodads, over the game's limit ` +
    `of ${counted.limit}. (${counted.essential} more are placed by the game ` +
    `itself and do not count.)\n\n` +
    `The game will import the first ${counted.limit} in file order and ` +
    `discard the rest without saying so.\n\nExport anyway?`
  );
}

/** The loaded file's name, with whichever extension it arrived under taken off. */
function baseName() {
  const name = state.fileName.value || "hideout";
  return name.replace(/(\.project)?\.(hideout|json)$/i, "");
}

function download(text, name) {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}
