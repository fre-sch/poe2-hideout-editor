/**
 * The theme, set in a sidebar of its own. It closes no other, what a colour is
 * for being seen in the others. see decisions/theming.
 */

import * as state from "../state.js";
import * as theme from "../theme.js";
import { ActionButton } from "./buttons.jsx";

export function ThemeButton() {
  return (
    <button
      type="button"
      class="button button-link"
      onClick={state.toggleTheme}
    >
      Theme
    </button>
  );
}

export function ThemeSidebar() {
  if (!state.showTheme.value) return null;
  return (
    <div class="sidebar" id="theme-sidebar">
      <div class="sidebar-heading">
        <h2>Theme</h2>
        <button
          type="button"
          class="button-close"
          aria-label="Close the theme"
          onClick={state.toggleTheme}
        ></button>
      </div>
      <hr />
      {theme.GROUPS.map(([title, labels]) => (
        <Group title={title} labels={labels} values={theme.values.value} />
      ))}
      <div>
        <button
          type="button"
          class="button theme-reset"
          disabled={theme.isDefault()}
          onClick={resetEverything}
        >
          Reset everything
        </button>
      </div>
    </div>
  );
}

function resetEverything() {
  if (!confirm("Reset the whole theme?\n\nThe colours you set are lost.")) {
    return;
  }
  theme.reset();
}

/** The button is beside the summary and not in it, where a click would fold. */
function Group({ title, labels, values }) {
  const names = Object.keys(labels);
  return (
    <div class="theme-group">
      <details class="sidebar-item" open>
        <summary>{title}</summary>
        {names.map((name) => {
          const Field = theme.isIntensity(name) ? Intensity : Color;
          return (
            <Field
              label={labels[name]}
              value={values[name]}
              onChange={(value) => theme.change(name, value)}
            />
          );
        })}
      </details>
      <ActionButton
        icon="bi-arrow-counterclockwise"
        extra="button-bare"
        title={`Reset this group: ${title}`}
        disabled={theme.isDefault(names)}
        onClick={() => theme.reset(names)}
      />
    </div>
  );
}

/** The square comes first: Chromium opens its popup to the right of it. */
function Color({ label, value, onChange }) {
  return (
    <label class="theme-field theme-color">
      <input
        type="color"
        class="swatch"
        title={value}
        value={value}
        onInput={(event) => onChange(event.currentTarget.value)}
      />
      <span>{label}</span>
    </label>
  );
}

function Intensity({ label, value, onChange }) {
  const percent = Math.round(value * 100);
  return (
    <label class="theme-field theme-intensity">
      <span>{label}</span>
      <input
        type="range"
        class="slider"
        min="0"
        max="100"
        value={percent}
        onInput={(event) => onChange(String(event.currentTarget.value / 100))}
      />
      <output>{percent} %</output>
    </label>
  );
}
