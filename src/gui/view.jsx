/**
 * What the viewport draws besides the doodads, toggled from over the canvas.
 *
 * There is nothing to switch between, the selection always carrying its box and
 * handles. see t38.
 */

import * as state from "../state.js";

export default function ViewToggles() {
  return (
    <div class="view-toggles">
      <Toggle flag={state.showLabels} label="Labels" />
      <Toggle flag={state.showGrid} label="Grid" />
    </div>
  );
}

/**
 * A checkbox over a signal. The signals here remember themselves, so a toggle
 * is the whole of it -- see `state.js`.
 */
function Toggle({ flag, label }) {
  return (
    <label class="view-toggle">
      <input
        class="form-check-input"
        type="checkbox"
        checked={flag.value}
        onChange={(event) => {
          flag.value = event.currentTarget.checked;
        }}
      />
      {label}
    </label>
  );
}
