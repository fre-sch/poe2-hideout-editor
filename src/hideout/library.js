/**
 * The projects kept in the browser: how one is stored, named and found again.
 *
 * A record is `{ id, name, source, changed, doodads, project }`. `source` is the
 * name of the file it was loaded from, which a rename leaves alone, `changed` a
 * timestamp and `project` what a project file holds.
 *
 * Which of them is open, and when it is written, is `src/projects.js`. see
 * decisions/stored-projects.
 */

import * as project from "./project.js";

export class Library {
  /** `storage` is a `Storage`. Whatever it throws is the caller's to report. */
  constructor(storage, prefix) {
    this.storage = storage;
    this.prefix = prefix;
  }

  /** Every record, the last changed first. */
  all() {
    return newestFirst(
      this.keys()
        .map((key) => readRecord(this.storage.getItem(key)))
        .filter((record) => record !== null),
    );
  }

  keys() {
    return Array.from({ length: this.storage.length }, (_, index) =>
      this.storage.key(index),
    ).filter((key) => this.holds(key));
  }

  holds(key) {
    return key.startsWith(this.prefix);
  }

  /** `null` for a project that is not there, deleted by another tab say. */
  read(id) {
    return readRecord(this.storage.getItem(this.prefix + id));
  }

  write(record) {
    this.storage.setItem(this.prefix + record.id, JSON.stringify(record));
  }

  remove(id) {
    this.storage.removeItem(this.prefix + id);
  }
}

/** Text that is no JSON was not written by the editor, and is no project. */
function readRecord(text) {
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

export function newestFirst(records) {
  return [...records].sort((one, other) => other.changed - one.changed);
}

/** A file's name as a project's: without the extensions the editor writes. */
export function nameOfFile(fileName) {
  return fileName.replace(/(\.project)?\.(hideout|json)$/i, "");
}

/**
 * `name`, or the first of `name (2)`, `name (3)` that no record carries. A
 * number it already has is counted on from, not added to.
 */
export function freeName(name, records) {
  const taken = new Set(records.map((record) => record.name));
  if (!taken.has(name)) return name;

  const unnumbered = name.replace(/ \(\d+\)$/, "");
  let number = 2;
  while (taken.has(`${unnumbered} (${number})`)) number += 1;
  return `${unnumbered} (${number})`;
}

/**
 * The projects a loaded `.hideout` is: those that would export it.
 *
 * Compared as exports, a `.hideout` having no layers to compare. So loading a
 * project's own export finds the project, layers and all.
 */
export function exportedBy(document_, records) {
  return withSame(project.bake, document_, records);
}

/** The projects holding exactly this document. */
export function holding(document_, records) {
  return withSame(contents, document_, records);
}

/** The document as compact project text, which two equal documents share. */
export function contents(document_) {
  return JSON.stringify(project.toData(document_));
}

function withSame(text, document_, records) {
  const wanted = text(document_);
  const hash = document_.header.hideout_hash;
  return records
    .filter((record) => record.project.hideout?.hideout_hash === hash)
    .filter((record) => textOf(record, text) === wanted);
}

/** A project this build cannot read is like no document it has just read. */
function textOf(record, text) {
  try {
    return text(project.fromData(record.project));
  } catch (error) {
    return null;
  }
}

/**
 * The project a file's name points at, or `null`. The name it goes by comes
 * before the name it was loaded under.
 */
export function named(name, records) {
  return (
    records.find((record) => record.name === name) ??
    records.find((record) => record.source === name) ??
    null
  );
}
