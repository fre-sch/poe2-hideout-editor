import * as state from "../state.js";

/**
 * A name in the list of layers or of projects: text to read, and a field once it
 * has been double-clicked.
 *
 * A name is read far more often than written, and a layer written per keystroke
 * leaves nothing for an Escape to put back. So the name is text, the double
 * click is the way in, and the editor holds a name not yet the layer's. see
 * t67.
 *
 * Enter commits and closes, Escape closes and keeps the old name, clicking away
 * commits -- losing a typed name to a stray click is the worse mistake. The
 * keys are stopped here: Escape also clears the selection and closes a dialog.
 *
 * `editing` arrives as a prop for the reason every other value does, see
 * `LayerRow`.
 */
export function Name({ name, editing, title, edit, commit }) {
  if (!editing) {
    return (
      <span
        class="form-control-plaintext form-control-sm layer-name"
        title={`${title}. Double-click to rename it`}
        onDblClick={edit}
      >
        {name}
      </span>
    );
  }

  return (
    <input
      type="text"
      class="form-control form-control-sm"
      value={name}
      title={title}
      ref={focusName}
      onBlur={(event) => finishNameEdit(commit, event.currentTarget.value)}
      onKeyDown={(event) => nameKey(event, commit, name)}
    />
  );
}

/**
 * The editor takes the focus as it appears, and offers its text, so that typing
 * replaces the name and an arrow key keeps it.
 *
 * A named function and not an inline one: a ref that changes identity is a ref
 * Preact calls again on every redraw, which would take the focus back from
 * wherever the player had put it. `autofocus` is not enough here -- the field is
 * inserted long after the document loaded.
 */
function focusName(input) {
  if (input === null) return;
  input.focus();
  input.select();
}

function nameKey(event, commit, name) {
  if (event.key === "Enter") {
    event.stopPropagation();
    finishNameEdit(commit, event.currentTarget.value);
    return;
  }
  if (event.key !== "Escape") return;

  event.stopPropagation();
  cancelNameEdit(event.currentTarget, name);
}

function finishNameEdit(commit, typed) {
  state.endNameEdit();
  commit(typed);
}

/**
 * Escape: the field goes away and nothing is written.
 *
 * The typed text is put back first. Closing the editor removes the field, and a
 * browser that answers that with a `blur` would otherwise commit what was just
 * abandoned; with the old name in the box, that commit is not a change.
 */
function cancelNameEdit(input, name) {
  input.value = name;
  state.endNameEdit();
}
