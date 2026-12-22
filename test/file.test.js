import { describe, expect, it } from "vitest";
import * as file from "../src/hideout/file.js";

const BOM = "﻿";

// A hideout with the format's defining property: a repeated doodad name.
const TWO_BURNERS = `${BOM}{
  "version": 1,
  "language": "English",
  "hideout_name": "Shrine Hideout",
  "hideout_hash": 26805,
  "doodads": {
    "Maraketh Incense Burner": {
      "hash": 279768580,
      "x": 392,
      "y": 389,
      "r": 0,
      "fv": 0
    },
    "Maraketh Incense Burner": {
      "hash": 279768580,
      "x": 393,
      "y": 389,
      "r": 32768,
      "fv": 128
    }
  }
}`;

describe("parse", () => {
  it("keeps doodads that repeat a display name", () => {
    const data = file.parse(TWO_BURNERS);

    expect(data.doodads).toHaveLength(2);
    expect(data.doodads.map(([name]) => name)).toEqual([
      "Maraketh Incense Burner",
      "Maraketh Incense Burner",
    ]);
    expect(data.doodads.map(([, fields]) => fields.x)).toEqual([392, 393]);
  });

  it("loses them through JSON.parse, which is why the parser exists", () => {
    expect(Object.keys(JSON.parse(file.stripBom(TWO_BURNERS)).doodads)).toEqual(
      ["Maraketh Incense Burner"],
    );
  });

  it("reads the header", () => {
    const data = file.parse(TWO_BURNERS);

    expect(data.version).toBe(1);
    expect(data.language).toBe("English");
    expect(data.hideout_name).toBe("Shrine Hideout");
    expect(data.hideout_hash).toBe(26805);
  });

  it("reads a file without a byte order mark", () => {
    expect(file.parse(file.stripBom(TWO_BURNERS)).doodads).toHaveLength(2);
  });
});

describe("parse agrees with JSON.parse", () => {
  const values = [
    String.raw`"\" \\ \/ \b \f \n \r \t"`,
    String.raw`"\u00e9 \u00E9 \ud83d\ude00"`,
    String.raw`"\\n \\\" \\u0041"`,
    "[-5, -0.5, 1e2, 1E+2, 25e-1, -1.5e3]",
  ];

  for (const text of values) {
    it(`on ${text}`, () => {
      expect(file.parse(text)).toEqual(JSON.parse(text));
    });
  }
});

describe("parse rejects malformed input", () => {
  // Each of these hung the browser or passed silently before, t2.
  const truncations = {
    "mid string": '{ "hideout_name": "Shrine Hid',
    "mid object": '{ "hideout_name": "Shrine Hideout",',
    "mid array": '{ "doodads": [1, 2',
    "before any value": "  ",
  };

  for (const [where, text] of Object.entries(truncations)) {
    it(`truncated ${where}`, () => {
      expect(() => file.parse(text)).toThrow(SyntaxError);
    });
  }

  it("reports the offset where parsing failed", () => {
    expect(() => file.parse('{ "name": "abc')).toThrow(/offset 10/);
  });

  const malformed = {
    "an unknown escape": ["a\\x", /Unknown escape at offset 12/],
    "a short unicode escape": ["a\\u12", /unicode escape at offset 12/],
    "a unicode escape without digits": [
      "\\uzzzz",
      /unicode escape at offset 11/,
    ],
  };

  for (const [what, [text, message]] of Object.entries(malformed)) {
    it(`rejects ${what} at its offset`, () => {
      expect(() => file.parse(`{ "name": "${text}" }`)).toThrow(message);
    });
  }

  it("rejects a string ending in a backslash", () => {
    expect(() => file.parse('{ "name": "a\\')).toThrow(SyntaxError);
    expect(() => file.parse('{ "name": "a\\"')).toThrow(/Unterminated string/);
  });

  for (const digits of ["-", "1.2.3", "1e", "--1", "1-2", "1e999"]) {
    it(`rejects ${digits} as a number at its offset`, () => {
      expect(() => file.parse(`{ "x": ${digits} }`)).toThrow(
        `Not a number: '${digits}' at offset 7`,
      );
    });
  }

  it("rejects trailing content after the document", () => {
    expect(() => file.parse("{} garbage")).toThrow(/Expected end of input/);
  });

  it("rejects a bare word", () => {
    expect(() => file.parse('{ "name": nope }')).toThrow(SyntaxError);
  });
});

describe("serialize", () => {
  it("writes back what was read, byte for byte", () => {
    expect(file.serialize(file.parse(TWO_BURNERS))).toBe(TWO_BURNERS);
  });

  it("writes escaped strings and negative positions back as read", () => {
    const text = TWO_BURNERS.replace("English", String.raw`Eng\\lish`)
      .replace("Shrine Hideout", String.raw`\"Shrine\"\nHideout`)
      .replaceAll("Maraketh Incense Burner", String.raw`Poço \"Karui\"`)
      .replace('"x": 392', '"x": -5');
    const data = file.parse(text);

    expect(data.language).toBe("Eng\\lish");
    expect(data.hideout_name).toBe('"Shrine"\nHideout');
    expect(data.doodads[0]).toEqual(['Poço "Karui"', expect.any(Object)]);
    expect(data.doodads[0][1].x).toBe(-5);
    expect(file.serialize(data)).toBe(text);
  });

  it("emits the byte order mark the game writes", () => {
    expect(file.serialize(file.parse(TWO_BURNERS)).startsWith(BOM)).toBe(true);
  });
});
