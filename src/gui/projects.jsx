/**
 * The projects kept in the browser: the button that opens their list, the list,
 * and what the player is told and asked about them.
 *
 * A click picks a row and the buttons under the list act on it, as in the layer
 * list, which leaves the double click to rename. Opening a project is a button
 * and not the click for the same reason.
 *
 * What the buttons do is `src/projects.js`. see decisions/stored-projects.
 */

import { useEffect, useRef } from "preact/hooks";
import { signal } from "@preact/signals";

import * as project from "../hideout/project.js";
import * as projects from "../projects.js";
import * as state from "../state.js";
import { download } from "./download.js";
import { Message } from "./message.jsx";
import { Name } from "./name.jsx";

/** The id of the row the buttons act on, or `null` for the open project's. */
const picked = signal(null);

function pickedId() {
  const known = projects.projects.value.some(({ id }) => id === picked.value);
  return known ? picked.value : projects.openId.value;
}

export function ProjectsButton() {
  return (
    <button
      type="button"
      class="btn btn-secondary btn-sm"
      onClick={() => {
        picked.value = null;
        state.toggleProjects();
      }}
      title="The projects kept in this browser: open, rename, copy, delete, or save as a file."
    >
      <i class="bi bi-collection"></i> Projects
    </button>
  );
}

export function ProjectsSidebar() {
  if (!state.showProjects.value) return null;
  return (
    <div class="sidebar" id="projects-sidebar">
      <div class="d-flex justify-content-between align-items-center">
        <h2>Projects</h2>
        <button
          type="button"
          class="btn-close btn-close-white"
          aria-label="Close the projects"
          onClick={() => {
            state.showProjects.value = false;
          }}
        ></button>
      </div>
      <hr />
      <List />
      <Actions />
      <p class="usage-text">
        Every change is kept in this browser as you make it. Clearing the
        browser's site data deletes the projects, so save those worth keeping as
        files. Double-click a name to change it.
      </p>
    </div>
  );
}

function List() {
  const listed = projects.projects.value;
  if (listed.length === 0) {
    return (
      <p class="project-list list-empty">
        No projects yet. Start a new hideout or load one.
      </p>
    );
  }
  return (
    <ul class="list-unstyled mb-2 project-list">
      {listed.map((summary) => (
        <Row
          key={summary.id}
          {...summary}
          picked={summary.id === pickedId()}
          opened={summary.id === projects.openId.value}
          editing={state.editingName("project", summary.id)}
        />
      ))}
    </ul>
  );
}

function Row({ id, name, hideout, doodads, changed, picked, opened, editing }) {
  return (
    <li
      class={`project-row ${picked ? "project-row-picked" : ""}`}
      onClick={() => pick(id)}
    >
      <div class="project-title">
        <Name
          name={name}
          editing={editing}
          title={name}
          edit={() => state.editName("project", id)}
          commit={(typed) => projects.rename(id, typed)}
        />
        {opened ? <span class="badge text-bg-primary">open</span> : null}
      </div>
      <div class="project-details">
        {hideout}, {counted(doodads, "doodad")}
        <br />
        {when(changed)}
      </div>
    </li>
  );
}

function pick(id) {
  picked.value = id;
}

function counted(number, noun) {
  return `${number} ${noun}${number === 1 ? "" : "s"}`;
}

function when(changed) {
  return new Date(changed).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function Actions() {
  const id = pickedId();
  const summary = projects.projects.value.find((other) => other.id === id);
  const opened = id === projects.openId.value;
  return (
    <div class="project-actions">
      <button
        type="button"
        class="btn btn-primary btn-sm"
        disabled={!summary || opened}
        title={opened ? "This project is open." : "Work on this project."}
        onClick={() => projects.open(id)}
      >
        <i class="bi bi-folder2-open"></i> Open
      </button>
      <button
        type="button"
        class="btn btn-secondary btn-sm"
        disabled={!summary}
        title="A copy beside this one. Make one before trying something, there is no undo."
        onClick={() => pick(projects.duplicate(id))}
      >
        <i class="bi bi-copy"></i> Duplicate
      </button>
      <button
        type="button"
        class="btn btn-secondary btn-sm"
        disabled={!summary}
        title="Your work as a file, layers and all. The game cannot read it."
        onClick={() => saveAsFile(id, summary.name)}
      >
        <i class="bi bi-hdd"></i> Save as file
      </button>
      <button
        type="button"
        class="btn btn-link btn-sm text-danger"
        disabled={!summary}
        title="Delete this project"
        onClick={() => remove(summary)}
      >
        <i class="bi bi-trash"></i>
      </button>
    </div>
  );
}

function saveAsFile(id, name) {
  download(projects.fileText(id), `${name}.project.json`);
}

function remove({ id, name, doodads }) {
  const warning =
    `Delete the project '${name}'?\n\n` +
    `Its ${counted(doodads, "doodad")}, its layers and its arrays are gone ` +
    `for good, unless you saved it as a file.`;
  if (confirm(warning)) projects.remove(id);
}

/**
 * What there is to say about storing, under the file section. Outside of that
 * section, which folds shut as a project opens.
 */
export function ProjectNotices() {
  return (
    <>
      <StorageError />
      <Notice />
    </>
  );
}

function StorageError() {
  if (projects.storageError.value === null) return null;
  if (state.hideoutDocument.value === null) return null;
  return (
    <div class="sidebar-item storage-error">
      <p>{projects.storageError.value}</p>
      <button
        type="button"
        class="btn btn-secondary btn-sm"
        onClick={() =>
          download(
            project.serialize(state.hideoutDocument.value),
            `${state.projectName.value}.project.json`,
          )
        }
      >
        <i class="bi bi-hdd"></i> Save as file
      </button>
    </div>
  );
}

function Notice() {
  if (projects.notice.value === null) return null;
  return (
    <Message
      text={projects.notice.value}
      onDismiss={() => {
        projects.notice.value = null;
      }}
    />
  );
}

/**
 * Asked when a loaded file has the name of a project and not its contents.
 * Whether it is a newer version of that project or another hideout is the
 * player's to know. Escape is Cancel, and loads nothing.
 */
export function NameClashDialog() {
  const dialog = useRef(null);
  const clash = projects.nameClash.value;

  useEffect(() => {
    if (clash) dialog.current.showModal();
    else dialog.current.close();
  }, [clash]);

  return (
    <dialog
      class="help-modal"
      ref={dialog}
      onCancel={(event) => {
        // The signal closes it, or the two would disagree for a moment.
        event.preventDefault();
        projects.dismissClash();
      }}
    >
      {clash ? <NameClash {...clash} /> : null}
    </dialog>
  );
}

function NameClash({ hideout, name, record }) {
  return (
    <>
      <h2>Replace the project '{record.name}'?</h2>
      <p>
        {record.name === name
          ? "There is a project of this name already, and the file holds something else."
          : `This project was loaded from a file called '${name}', and this file holds something else.`}
      </p>
      <dl class="clash-sides">
        <dt>Project</dt>
        <dd>
          {record.project.hideout.hideout_name},{" "}
          {counted(record.doodads, "doodad")},{" "}
          {counted(record.project.layers.length, "layer")}, changed{" "}
          {when(record.changed)}
        </dd>
        <dt>File</dt>
        <dd>
          {hideout.header.hideout_name},{" "}
          {counted(hideout.doodads.length, "doodad")},{" "}
          {counted(hideout.layers.length, "layer")}
        </dd>
      </dl>
      <p>
        Replacing cannot be undone. Adding keeps both, the file under a number.
      </p>
      <div class="clash-actions">
        <button
          type="button"
          class="btn btn-secondary btn-sm"
          onClick={projects.dismissClash}
        >
          Cancel
        </button>
        <button
          type="button"
          class="btn btn-danger btn-sm"
          onClick={projects.replaceClash}
        >
          Replace
        </button>
        <button
          type="button"
          class="btn btn-primary btn-sm"
          onClick={projects.addClash}
        >
          Add as new
        </button>
      </div>
    </>
  );
}
