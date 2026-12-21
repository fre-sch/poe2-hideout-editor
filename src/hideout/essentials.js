/**
 * The doodads the game places itself, which the Doodad Limit does not count.
 * see specifications/game-facts, "Essential doodads".
 *
 * A snapshot, not a truth: the set changes between patches. This is
 * `hideouts/game-export/1.0-essentials.hideout`, Felled Hideout, 2026-12-21,
 * and it agrees with `FixedHideoutDoodadTypes` and `HideoutNPCs` of the 1.0
 * export. see t14, t82.
 *
 * A forgotten essential is counted, so a stale table warns too early rather
 * than too late -- which is why the warning states the count rather than
 * blocking the export.
 *
 * `name` is the English name the game writes. `role` is where a new hideout
 * lays the doodad out, see `hideout/scratch.js`. Within a role the table is in
 * layout order.
 */

export const MAP_DEVICE = "map device";
export const WAYPOINT = "waypoint";
export const WARDROBE = "wardrobe";
export const NPC = "npc";
export const CRAFTING = "crafting";
export const UTILITY = "utility";

export const ESSENTIALS = [
  { hash: 76459657, name: "Ziggurat Map Device", role: MAP_DEVICE },
  { hash: 1224707366, name: "Waypoint", role: WAYPOINT },
  { hash: 2914603195, name: "Wardrobe Decoration", role: WARDROBE },
  { hash: 2115859440, name: "Alva", role: NPC },
  { hash: 3673653565, name: "Doryani", role: NPC },
  { hash: 2297799330, name: "Ange", role: NPC },
  { hash: 1986775202, name: "Hilda", role: NPC },
  { hash: 204349116, name: "Jado", role: NPC },
  { hash: 434172762, name: "Farrow", role: NPC },
  { hash: 1164458895, name: "Varric", role: NPC },
  { hash: 3491164784, name: "Oswald", role: NPC },
  { hash: 2202854545, name: "Sebastian Carroway", role: NPC },
  { hash: 3263423625, name: "Forgemaster's Bench", role: CRAFTING },
  { hash: 2283920690, name: "Reforging Bench", role: CRAFTING },
  { hash: 3734046884, name: "Salvage Bench", role: CRAFTING },
  { hash: 2920892519, name: "Verisium Anvil", role: CRAFTING },
  { hash: 3230065491, name: "Stash", role: UTILITY },
  { hash: 139228481, name: "Guild Stash", role: UTILITY },
  { hash: 12969733, name: "Relic Locker", role: UTILITY },
  { hash: 2057229261, name: "Well", role: UTILITY },
];

const ESSENTIAL_HASHES = new Set(ESSENTIALS.map((essential) => essential.hash));

export function isEssential(doodad) {
  return ESSENTIAL_HASHES.has(doodad.hash);
}

/** How many of these doodads the Doodad Limit counts. */
export function countPlaced(doodads) {
  return doodads.filter((doodad) => !isEssential(doodad)).length;
}

/** The essentials of one role, in layout order. */
export function withRole(role) {
  return ESSENTIALS.filter((essential) => essential.role === role);
}
