/**
 * The theme's values: read from `theme.css`, which holds the defaults and
 * derives every other colour of the page, and kept here for the canvas, which
 * CSS does not reach. see decisions/theming.
 *
 * A value is the text of the custom property, `#rrggbb` for a colour and a
 * number from 0 to 1 for an intensity.
 */

import { signal } from "@preact/signals";

import * as colors from "./hideout/colors.js";

/** The custom properties of `theme.css`, without the dashes. */
export const NAMES = [
  "panel-background",
  "panel-border-intensity",
  "text",
  "text-muted",
  "text-highlight",
  "primary",
  "success",
  "secondary",
  "danger",
  "button-border-intensity",
  "button-disabled-intensity",
  "input-background",
  "input-active",
  "input-border-intensity",
  "input-disabled-intensity",
  "canvas-background",
  "grid-major",
  "grid-minor",
  "bounds",
  "preview-background",
  "preview-outline",
];

/** Every value by its name. A new object per change. */
export const values = signal({});

/** Reads the defaults. Before the first render, the canvas needs them. */
export function start() {
  const style = getComputedStyle(document.documentElement);
  values.value = Object.fromEntries(
    NAMES.map((name) => [name, style.getPropertyValue(`--${name}`).trim()]),
  );
}

export function change(name, value) {
  document.documentElement.style.setProperty(`--${name}`, value);
  values.value = { ...values.value, [name]: value };
  if (name === "panel-background") matchColorScheme(value);
}

/** What the browser draws itself, scrollbars and lists, follows the panels. */
function matchColorScheme(background) {
  document.documentElement.style.colorScheme = colors.isBright(background)
    ? "light"
    : "dark";
}
