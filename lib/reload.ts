/* A deploy renames every chunk. A page opened before it then asks for files that
   are gone, and only a reload gets it the new names. */

const KEY = "koushik_reloaded";
const AGAIN_AFTER_MS = 30_000;

/** Reloads the page, unless it did so a moment ago. Says whether it did, so a
 *  file that is missing for good cannot trap a visitor in a loop. */
export function reloadOnce(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY)) < AGAIN_AFTER_MS) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* No storage, so no way to tell a first try from a loop. */
    return false;
  }
  window.location.reload();
  return true;
}
