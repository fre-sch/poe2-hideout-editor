/**
 * The doodads the game places itself, which the Doodad Limit does not count.
 * see specifications/game-facts, "Essential doodads".
 *
 * A snapshot, not a truth: the set changes between patches. This is
 * `hideouts/game-export/1.0-essentials.hideout`, Felled Hideout, 2026-12-21,
 * and it agrees with `FixedHideoutDoodadTypes` and `HideoutNPCs` of the 1.0
 * export. see issues/0014, issues/0082.
 *
 * A forgotten essential is counted, so a stale table warns too early rather
 * than too late -- which is why the warning states the count rather than
 * blocking the export.
 */

const ESSENTIAL_HASHES = new Set([
  3230065491, // Stash
  139228481, // Guild Stash
  1224707366, // Waypoint
  76459657, // Ziggurat Map Device
  12969733, // Relic Locker
  3263423625, // Forgemaster's Bench
  3734046884, // Salvage Bench
  2057229261, // Well
  2914603195, // Wardrobe Decoration
  2920892519, // Verisium Anvil
  2283920690, // Reforging Bench
  2115859440, // Alva
  3673653565, // Doryani
  2297799330, // Ange
  1986775202, // Hilda
  204349116, // Jado
  434172762, // Farrow
  1164458895, // Varric
  3491164784, // Oswald
  2202854545, // Sebastian Carroway
]);

export function isEssential(doodad) {
  return ESSENTIAL_HASHES.has(doodad.hash);
}

/** How many of these doodads the Doodad Limit counts. */
export function countPlaced(doodads) {
  return doodads.filter((doodad) => !isEssential(doodad)).length;
}
