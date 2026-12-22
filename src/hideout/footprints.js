/**
 * What `footprints.json` says of a doodad: its *Footprint* as svg path data, in
 * stage axes around the doodad's position, at `r = 0` and not mirrored.
 */

import * as variation from "./variation.js";

export class Footprints {
  constructor(data) {
    this.doodads = data.doodads;
  }

  /**
   * `{ outline, roofFade }` of the variation a doodad is, either missing where
   * there is none, or `undefined` for a doodad without any, such as an NPC.
   */
  of(doodad) {
    return this.doodads[doodad.hash]?.[variation.of(doodad.fv)] ?? undefined;
  }
}
