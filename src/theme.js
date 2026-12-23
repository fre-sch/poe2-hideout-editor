/**
 * The theme: `theme.css` holds the defaults and derives every other colour of
 * the page from them. This reads them, puts what the player chose over them, and
 * publishes the values for the canvas, which CSS does not reach. see
 * decisions/theming.
 *
 * A value is the text of the custom property, `#rrggbb` for a colour and a
 * number from 0 to 1 for an intensity.
 */

import { effect, signal } from "@preact/signals";

import * as colors from "./hideout/colors.js";
import * as preferences from "./preferences.js";

/** The custom properties a player sets, without the dashes, and their labels. */
export const GROUPS = [
  [
    "Panels",
    {
      "panel-background": "Background",
      "panel-border-intensity": "Border",
    },
  ],
  [
    "Text",
    {
      text: "Text",
      "text-muted": "Muted",
      "text-highlight": "Highlight",
    },
  ],
  [
    "Buttons",
    {
      primary: "Primary",
      success: "Success",
      secondary: "Secondary",
      danger: "Danger",
      "button-border-intensity": "Border",
      "button-disabled-intensity": "Disabled",
    },
  ],
  [
    "Inputs",
    {
      "input-background": "Background",
      "input-active": "Active outline",
      "input-border-intensity": "Border",
      "input-disabled-intensity": "Disabled",
    },
  ],
  [
    "Canvas",
    {
      "canvas-background": "Background",
      "grid-major": "Major grid lines",
      "grid-minor": "Minor grid lines",
      bounds: "Hideout bounds",
    },
  ],
  [
    "Doodad preview",
    {
      "preview-background": "Background",
      "preview-outline": "Outline",
    },
  ],
];

export const NAMES = GROUPS.flatMap(([, labels]) => Object.keys(labels));

const PREFERENCE = "theme";

let defaults = {};

/** Every value by its name. A new object per change. */
export const values = signal({});

/** Before the first render, the canvas needs the values. */
export function start() {
  defaults = readDefaults();
  restore();
  effect(() => {
    show(values.value);
    preferences.write(
      PREFERENCE,
      JSON.stringify(differing(values.value, defaults)),
    );
  });
  preferences.onWritten(PREFERENCE, restore);
}

export function change(name, value) {
  values.value = { ...values.value, [name]: value };
}

export function reset(names = NAMES) {
  const restored = names.map((name) => [name, defaults[name]]);
  values.value = { ...values.value, ...Object.fromEntries(restored) };
}

export function isDefault(names = NAMES) {
  return names.every((name) => values.value[name] === defaults[name]);
}

export function isIntensity(name) {
  return name.endsWith("-intensity");
}

/** Only these are stored, so that a later change of a default is seen. */
export function differing(chosen, defaults) {
  return Object.fromEntries(
    Object.entries(chosen).filter(([name, value]) => value !== defaults[name]),
  );
}

/** The usable values of a stored theme. Anyone can write to storage. */
export function parse(text) {
  const stored = parseObject(text);
  return Object.fromEntries(
    NAMES.filter((name) => isUsable(name, stored[name])).map((name) => [
      name,
      stored[name],
    ]),
  );
}

function parseObject(text) {
  try {
    return JSON.parse(text) ?? {};
  } catch (error) {
    return {};
  }
}

function isUsable(name, value) {
  if (typeof value !== "string") return false;
  return isIntensity(name)
    ? /^(0(\.\d+)?|1)$/.test(value)
    : /^#[0-9a-f]{6}$/.test(value);
}

function restore() {
  values.value = { ...defaults, ...parse(preferences.read(PREFERENCE)) };
}

function readDefaults() {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(
    NAMES.map((name) => {
      const value = style.getPropertyValue(`--${name}`).trim();
      // The build shortens `0.32` to `.32`.
      return [name, isIntensity(name) ? String(Number(value)) : value];
    }),
  );
}

function show(shown) {
  const { style } = document.documentElement;
  for (const [name, value] of Object.entries(shown)) {
    style.setProperty(`--${name}`, value);
  }
  // What the browser draws itself, scrollbars and lists, follows the panels.
  style.colorScheme = colors.isBright(shown["panel-background"])
    ? "light"
    : "dark";
}
