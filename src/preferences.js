/**
 * Preferences outlive a refresh, and reaching storage is the whole of it.
 *
 * Both directions are explicitly silenced. A browser with site data blocked
 * throws on the very first read, and a preference is worth less than the editor
 * it would otherwise take down; what a player loses instead is the memory of a
 * checkbox.
 */

const PREFIX = "poe2-hideout-editor.";

/** What is stored, as text, or `null`. */
export function read(key) {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch (error) {
    return null;
  }
}

export function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch (error) {
    // See above.
  }
}

/** Calls back when another tab wrote the preference. */
export function onWritten(key, callback) {
  window.addEventListener("storage", (event) => {
    // No key at all is storage having been cleared.
    if (event.key === null || event.key === PREFIX + key) callback();
  });
}
