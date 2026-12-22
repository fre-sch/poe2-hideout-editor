/**
 * Loading a file and writing the game's.
 *
 * The editor's own file is written from the list of projects, see
 * `projects.jsx`: a project keeps layers and generators, and a `.hideout` can
 * carry neither. Which file to hand the game is the one thing a player must not
 * get wrong, so the one written here is it.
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
import * as projects from "../projects.js";
import * as scratch from "../hideout/scratch.js";
import * as state from "../state.js";
import * as table from "../table.js";
import { Message } from "./message.jsx";
import { ProjectsButton } from "./projects.jsx";
import { download } from "./download.js";

export default function File() {
  const loaded = state.hideoutDocument.value !== null;
  return (
    <details class="sidebar-item" open={!loaded}>
      <summary>
        File
        <span class="details-summary-extra">
          &nbsp;
          <span class="text-body">{state.projectName.value}</span>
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
        <ProjectsButton />
      </div>
      <p class="usage-text">
        New starts a hideout of the type chosen, its essentials laid out around
        the map device. Load takes a `.hideout` or a project file. Export writes
        the game's file, from the visible layers. What you work on is kept in
        this browser, under Projects.
      </p>
    </details>
  );
}

/**
 * A file the parser rejects says so, and says where -- a tab that no longer
 * hangs still tells the player nothing. see t2. Drawn outside of the section,
 * which is folded shut while a project is open.
 */
export function LoadError() {
  if (state.loadError.value === null) return null;
  return (
    <Message
      error
      text={state.loadError.value.message}
      onDismiss={() => {
        state.loadError.value = null;
      }}
    />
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
    projects.startNew(hideout, type.name);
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
    projects.load(await file.text(), file.name);
  } catch (error) {
    state.loadError.value = error;
  }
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

  download(project.bake(document_), `${state.projectName.value}.hideout`);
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
