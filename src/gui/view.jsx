/**
 * What the viewport draws besides the doodads, toggled from over the canvas.
 *
 * There is nothing to switch between, the selection always carrying its box and
 * handles. see t38.
 */

import { footprintsError } from "../footprints.js";
import * as state from "../state.js";

export default function ViewToggles() {
  return (
    <div class="view-toggles">
      <Toggle flag={state.showLabels} label="Labels" />
      <Toggle flag={state.showGrid} label="Grid" />
      <Toggle
        flag={state.showOutlines}
        label="Outlines"
        title="The shape of each doodad, seen from above."
        error={footprintsError.value}
      />
      <Toggle
        flag={state.showRoofFades}
        label="Tree crowns"
        title="The parts of trees the game hides when they block the camera."
      />
    </div>
  );
}

/**
 * A checkbox over a signal. The signals here remember themselves, so a toggle
 * is the whole of it -- see `state.js`. `error` is why it has nothing to show.
 */
function Toggle({ flag, label, title, error }) {
  return (
    <label class="view-toggle" title={error ? error.message : title}>
      <input
        class="form-check-input"
        type="checkbox"
        checked={flag.value}
        onChange={(event) => {
          flag.value = event.currentTarget.checked;
        }}
      />
      {label}
      {error && <i class="bi bi-exclamation-triangle"></i>}
    </label>
  );
}
