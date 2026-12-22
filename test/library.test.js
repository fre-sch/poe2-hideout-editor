import { beforeEach, describe, expect, it } from "vitest";
import * as library from "../src/hideout/library.js";
import * as project from "../src/hideout/project.js";
import { HideoutDocument } from "../src/hideout/model.js";

const PREFIX = "test.project.";

/** The part of `Storage` the library uses, insertion ordered. */
class MemoryStorage {
  items = new Map();

  get length() {
    return this.items.size;
  }
  key(index) {
    return [...this.items.keys()][index] ?? null;
  }
  getItem(key) {
    return this.items.get(key) ?? null;
  }
  setItem(key, value) {
    this.items.set(key, value);
  }
  removeItem(key) {
    this.items.delete(key);
  }
}

function hideout(x = 392) {
  return HideoutDocument.fromFields(
    {
      version: 1,
      language: "English",
      hideout_name: "Shrine Hideout",
      hideout_hash: 26805,
    },
    [
      ["Stash", { hash: 3230065491, x, y: 389, r: 0, fv: 0 }],
      ["Lamp", { hash: 279768580, x: 393, y: 389, r: 32768, fv: 128 }],
    ],
  );
}

function record(id, document_, fields = {}) {
  return {
    id,
    name: id,
    source: null,
    changed: 1,
    doodads: document_.doodads.length,
    project: JSON.parse(library.contents(document_)),
    ...fields,
  };
}

describe("Library", () => {
  let storage;
  let shelf;

  beforeEach(() => {
    storage = new MemoryStorage();
    shelf = new library.Library(storage, PREFIX);
  });

  it("reads back what it wrote", () => {
    const written = record("a", hideout());
    shelf.write(written);

    expect(shelf.read("a")).toEqual(written);
  });

  it("answers null for a project that is not there", () => {
    expect(shelf.read("a")).toBeNull();
  });

  it("lists the last changed first and nothing but projects", () => {
    storage.setItem("test.show-grid", "true");
    storage.setItem(`${PREFIX}broken`, "{");
    shelf.write(record("old", hideout(), { changed: 1 }));
    shelf.write(record("new", hideout(), { changed: 3 }));
    shelf.write(record("middle", hideout(), { changed: 2 }));

    expect(shelf.all().map(({ id }) => id)).toEqual(["new", "middle", "old"]);
  });

  it("removes one and leaves the others", () => {
    shelf.write(record("a", hideout()));
    shelf.write(record("b", hideout()));
    shelf.remove("a");

    expect(shelf.all().map(({ id }) => id)).toEqual(["b"]);
  });
});

describe("nameOfFile", () => {
  it("drops the extensions the editor and the game write", () => {
    expect(library.nameOfFile("Cozy Shrine-1.0.hideout")).toBe(
      "Cozy Shrine-1.0",
    );
    expect(library.nameOfFile("Shrine.project.json")).toBe("Shrine");
    expect(library.nameOfFile("Shrine.json")).toBe("Shrine");
    expect(library.nameOfFile("Shrine")).toBe("Shrine");
  });
});

describe("freeName", () => {
  const taken = [{ name: "Shrine" }, { name: "Shrine (2)" }];

  it("keeps a name nobody has", () => {
    expect(library.freeName("Canal", taken)).toBe("Canal");
  });

  it("counts on from a name that is taken", () => {
    expect(library.freeName("Shrine", taken)).toBe("Shrine (3)");
    expect(library.freeName("Shrine (2)", taken)).toBe("Shrine (3)");
  });
});

describe("exportedBy", () => {
  it("finds the project a .hideout was exported from, layers and all", () => {
    const layered = hideout();
    const garden = layered.addLayer("Garden");
    layered.assign([layered.doodads[1]], garden.id);
    const loaded = HideoutDocument.fromText(project.bake(layered));

    const records = [record("other", hideout(1)), record("mine", layered)];

    expect(library.exportedBy(loaded, records)).toEqual([records[1]]);
    expect(library.holding(loaded, records)).toEqual([]);
  });

  it("finds nothing once a doodad has moved", () => {
    expect(library.exportedBy(hideout(), [record("a", hideout(393))])).toEqual(
      [],
    );
  });

  it("passes over a project it cannot read", () => {
    const unreadable = record("a", hideout());
    unreadable.project.format_version = 99;

    expect(library.exportedBy(hideout(), [unreadable])).toEqual([]);
  });
});

describe("named", () => {
  const renamed = { id: "a", name: "My shrine", source: "Shrine" };
  const same = { id: "b", name: "Shrine", source: null };

  it("finds a renamed project by the file it came from", () => {
    expect(library.named("Shrine", [renamed])).toBe(renamed);
  });

  it("prefers the name a project goes by", () => {
    expect(library.named("Shrine", [renamed, same])).toBe(same);
  });

  it("answers null for a new name", () => {
    expect(library.named("Canal", [renamed, same])).toBeNull();
  });
});
