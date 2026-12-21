/**
 * The path data of the outline files, fetched once each.
 *
 * Beside `table.js` and not in `hideout/`, which is framework-free and fetches
 * nothing: the outlines are static assets rather than source. The viewport draws
 * them and a new hideout is laid out inside one. see t21, t87.
 */

import * as bounds from "./hideout/bounds.js";

const CACHE = new Map();

/** The `d` attributes of the outline of a `hideout_hash`; none for a hash
 *  nobody has traced. */
export async function pathData(hash) {
  const file = bounds.outlineFor(hash);
  if (!file) return [];

  if (!CACHE.has(file)) {
    CACHE.set(file, fetchPathData(file));
  }
  return CACHE.get(file);
}

/** The outline of a `hideout_hash` as `bounds.ringsOf` reads it. */
export async function ringsOf(hash) {
  return bounds.ringsOf(await pathData(hash));
}

/**
 * Read with a regular expression rather than `DOMParser`: these files are
 * written by one script in one shape, and every path is wanted.
 */
async function fetchPathData(file) {
  const url = `${import.meta.env.BASE_URL}bounds/${file}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url}: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  return [...text.matchAll(/\bd="([^"]+)"/g)].map((match) => match[1]);
}
