import { describe, expect, it } from "vitest";

import * as theme from "../src/theme.js";

const DEFAULTS = { text: "#ddddcc", "panel-border-intensity": "0.32" };

describe("a stored theme", () => {
  it("holds only what differs from the defaults", () => {
    const chosen = { ...DEFAULTS, text: "#ffffff" };
    expect(theme.differing(chosen, DEFAULTS)).toEqual({ text: "#ffffff" });
    expect(theme.differing(DEFAULTS, DEFAULTS)).toEqual({});
  });

  it("is read back as it was stored", () => {
    const chosen = { text: "#ffffff", "panel-border-intensity": "0.5" };
    expect(theme.parse(JSON.stringify(chosen))).toEqual(chosen);
  });

  it("loses what is no value of the theme", () => {
    const stored = {
      text: "red",
      primary: 7,
      danger: "#ff0000",
      "panel-border-intensity": "1.5",
      "button-border-intensity": "1",
      unknown: "#ffffff",
    };
    expect(theme.parse(JSON.stringify(stored))).toEqual({
      danger: "#ff0000",
      "button-border-intensity": "1",
    });
  });

  it("is empty when there is none, or none that can be read", () => {
    for (const text of [null, "", "{", "null", "3"]) {
      expect(theme.parse(text)).toEqual({});
    }
  });
});
