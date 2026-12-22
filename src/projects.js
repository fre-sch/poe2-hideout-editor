/**
 * The projects kept in the browser: which one is open, and writing it.
 *
 * What a record is and how a file is matched to one is `hideout/library.js`.
 * This is the wiring between that, `localStorage` and `state.js`. see
 * decisions/stored-projects.
 *
 * The open document is edited in place from many spots, and nothing says that
 * it was. So it is written when its text differs from what was written last,
 * looked at every second and when the page is left.
 */

import { signal } from "@preact/signals";

import * as library from "./hideout/library.js";
import * as project from "./hideout/project.js";
import * as state from "./state.js";
import { HideoutDocument } from "./hideout/model.js";

const PREFIX = "poe2-hideout-editor.project.";

/** Which project was open last: of this tab, and of any for a new tab. */
const LAST_OPEN = "poe2-hideout-editor.last-open-project";

const LOOK_EVERY = 1000;

/** The projects as the sidebar lists them: their records without `project`. */
export const projects = signal([]);

/** The id of the open project, or `null`. */
export const openId = signal(null);

/** What the player has to be told about storing, or `null`. */
export const notice = signal(null);

/** Why the open project is not being kept, or `null` while it is. */
export const storageError = signal(null);

/**
 * A file sharing its name with a project, waiting for the player to say what it
 * is, as `{ hideout, name, record }`, or `null`.
 */
export const nameClash = signal(null);

/** The open project as this tab last read or wrote it. */
let held = null;

/** Lists the projects, opens the last one, and starts keeping it. */
export function start() {
  refresh();
  const last = lastOpen();
  if (last !== null && find(last)) open(last);

  setInterval(keep, LOOK_EVERY);
  window.addEventListener("pagehide", keep);
  document.addEventListener("visibilitychange", keep);
  // Only other tabs' writes arrive here.
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key.startsWith(PREFIX)) refresh();
  });
}

function shelf() {
  return new library.Library(window.localStorage, PREFIX);
}

function refresh() {
  try {
    projects.value = shelf().all().map(summaryOf);
  } catch (error) {
    failed(error);
    return;
  }
  const opened = find(openId.value);
  if (opened) state.projectName.value = opened.name;
}

function find(id) {
  return projects.value.find((summary) => summary.id === id);
}

function summaryOf({ project: { hideout }, ...summary }) {
  return { ...summary, hideout: hideout.hideout_name };
}

/** Puts a record's row in the list, in place of the one it had. */
function listed(record) {
  projects.value = library.newestFirst([
    summaryOf(record),
    ...projects.value.filter((summary) => summary.id !== record.id),
  ]);
}

// -- keeping the open project -------------------------------------------------

/** Writes the open project if it has changed since it was written. */
export function keep() {
  const document_ = state.hideoutDocument.value;
  if (document_ === null || held === null) return;

  const text = library.contents(document_);
  if (text === held.text) return;
  try {
    keepChanged(document_, text);
  } catch (error) {
    failed(error);
  }
}

/**
 * Another tab may have written this project, and the last to write would win
 * silently. So this tab's work becomes a project of its own then.
 *
 * The name is read again because a rename in another tab is no such change.
 */
function keepChanged(document_, text) {
  const current = shelf().read(held.id);
  if (current !== null && current.changed !== held.changed) {
    const original = current.name;
    write(newRecord(document_, original, current.source), text);
    notice.value =
      `'${original}' was changed in another tab. Your version is now ` +
      `'${state.projectName.value}'.`;
    return;
  }

  const record = newRecord(document_, held.name, held.source);
  write({ ...record, id: held.id, name: current?.name ?? held.name }, text);
}

function newRecord(document_, name, source) {
  return {
    id: crypto.randomUUID(),
    name: library.freeName(name, projects.value),
    source,
    changed: Date.now(),
    doodads: document_.doodads.length,
    project: project.toData(document_),
  };
}

/** Writes the open document's record, which is the open project from then on. */
function write(record, text) {
  shelf().write(record);
  storageError.value = null;
  hold(record, text);
  listed(record);
}

/** `text` is what is stored, or `null` when nothing is yet. */
function hold({ id, name, source, changed }, text) {
  held = { id, name, source, changed, text };
  openId.value = id;
  state.projectName.value = name;
  rememberOpen(id);
}

/**
 * The editor works without storage, so this says what is lost and goes on. The
 * open project is tried again until it can be written.
 */
function failed(error) {
  storageError.value =
    error.name === "QuotaExceededError"
      ? "The browser's storage is full, so this project is not being kept. " +
        "Delete a project, or save this one as a file."
      : "The browser refuses to store anything, so this project is not being " +
        "kept. Save it as a file.";
}

function lastOpen() {
  try {
    return sessionStorage.getItem(LAST_OPEN) ?? localStorage.getItem(LAST_OPEN);
  } catch (error) {
    return null;
  }
}

/** Only a convenience, so a refusal is not worth a word. */
function rememberOpen(id) {
  try {
    sessionStorage.setItem(LAST_OPEN, id);
    localStorage.setItem(LAST_OPEN, id);
  } catch (error) {
    // See above.
  }
}

// -- what is opened -----------------------------------------------------------

/**
 * Opens a file's text, as the project it already is or as a new one. Throws
 * what the parsers throw, before anything has changed.
 */
export function load(text, fileName) {
  const name = library.nameOfFile(fileName);
  state.loadError.value = null;
  if (project.looksLikeProject(text)) {
    arrived(project.parse(text), name, library.holding);
  } else {
    arrived(HideoutDocument.fromText(text), name, library.exportedBy);
  }
}

function arrived(hideout, name, findSame) {
  keep();
  const records = storedRecords();
  const same = findSame(hideout, records);
  if (same.length > 0) {
    openSame(same, name);
    return;
  }

  const record = library.named(name, records);
  if (record === null) add(hideout, name, name);
  else nameClash.value = { hideout, name, record };
}

/** A new hideout. An untouched one of the same type is opened again. */
export function startNew(hideout, name) {
  keep();
  const same = library.holding(hideout, storedRecords());
  if (same.length > 0) openSame(same, name);
  else add(hideout, name, null);
}

/** Without storage there is nothing to match, and `keep` has said why. */
function storedRecords() {
  try {
    return shelf().all();
  } catch (error) {
    failed(error);
    return [];
  }
}

/** Of several, a duplicate being one, the one of that name. */
function openSame(records, name) {
  const record = library.named(name, records) ?? records[0];
  open(record.id);
  notice.value =
    `The project '${record.name}' already holds exactly this, so it was ` +
    `opened.`;
}

/** The answers to `nameClash`. */
export function replaceClash() {
  const { hideout, record } = nameClash.value;
  nameClash.value = null;
  // Held as it is stored, and with no text, so that `keep` writes over it.
  show(hideout, record, null);
  keep();
}

export function addClash() {
  const { hideout, name } = nameClash.value;
  nameClash.value = null;
  add(hideout, name, name);
}

export function dismissClash() {
  nameClash.value = null;
}

function add(hideout, name, source) {
  show(hideout, newRecord(hideout, name, source), null);
  keep();
}

/** Opens a stored project. The one already open stays as it is. */
export function open(id) {
  if (id === openId.value) return;

  keep();
  try {
    const record = shelf().read(id);
    if (record === null) throw new Error("This project is no longer stored.");
    const hideout = project.fromData(record.project);
    show(hideout, record, library.contents(hideout));
  } catch (error) {
    state.loadError.value = error;
  }
}

function show(hideout, record, text) {
  state.openDocument(hideout);
  hold(record, text);
  notice.value = null;
}

// -- what the sidebar does to them ---------------------------------------------

/**
 * A new name for a project, numbered if another carries it. `changed` stays: it
 * is what the project holds that other tabs must not write over.
 */
export function rename(id, typed) {
  const others = projects.value.filter((summary) => summary.id !== id);
  const name = library.freeName(typed.trim(), others);
  if (typed.trim() === "" || name === find(id).name) return;

  edit(() => {
    const record = { ...shelf().read(id), name };
    shelf().write(record);
    listed(record);
    if (id !== openId.value) return;
    held.name = name;
    state.projectName.value = name;
  });
}

/** A copy beside the original, which stays the open one. Answers its id. */
export function duplicate(id) {
  keep();
  return edit(() => {
    const original = shelf().read(id);
    const copy = {
      ...original,
      id: crypto.randomUUID(),
      name: library.freeName(original.name, projects.value),
      changed: Date.now(),
    };
    shelf().write(copy);
    listed(copy);
    return copy.id;
  });
}

/** Deletes a project for good. Deleting the open one closes it. */
export function remove(id) {
  edit(() => {
    shelf().remove(id);
    projects.value = projects.value.filter((summary) => summary.id !== id);
    if (id === openId.value) close();
  });
}

function close() {
  held = null;
  openId.value = null;
  notice.value = null;
  storageError.value = null;
  state.closeDocument();
}

/** The text of a stored project's file. */
export function fileText(id) {
  if (id === openId.value) {
    return project.serialize(state.hideoutDocument.value);
  }
  return project.fileText(shelf().read(id).project);
}

/** A storage error here is about the action, which has not happened. */
function edit(action) {
  try {
    return action();
  } catch (error) {
    notice.value = `That did not work: ${error.message}`;
    return null;
  }
}
