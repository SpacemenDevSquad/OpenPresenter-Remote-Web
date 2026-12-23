// Asks OpenPresenter every few seconds whether it is there, and which
// version of the remote it now serves. No service worker can run over
// plain HTTP, so a newer version is picked up by reloading the page.

/** What the last check found. */
export type Connection = "connecting" | "connected" | "unreachable";

/** How often OpenPresenter is asked, while the page is in view. */
const CHECK_EVERY_MILLISECONDS = 5000;
/** How long an answer may take before OpenPresenter counts as unreachable. */
const ANSWER_WITHIN_MILLISECONDS = 3000;
/** Remembers the version last reloaded for, so a reload that still gets
 * the old files can't repeat forever. */
const RELOADED_FOR_KEY = "openpresenter-remote-reloaded-for";

/** Whether the page should reload to get `served`: only for a version it
 * isn't running and hasn't already reloaded for. */
export function shouldReload(running: string, served: string, reloadedFor: string | null): boolean {
  return served !== running && served !== reloadedFor;
}

/** The version OpenPresenter serves, or `null` when it can't be reached. */
async function servedVersion(): Promise<string | null> {
  const abort = new AbortController();
  const timer = window.setTimeout(() => abort.abort(), ANSWER_WITHIN_MILLISECONDS);
  try {
    const answer = await fetch("version.json", { cache: "no-store", signal: abort.signal });
    if (!answer.ok) return null;
    const details: unknown = await answer.json();
    if (typeof details === "object" && details !== null && "version" in details) {
      // Not destructured: esbuild can't lower that for Safari 14 here.
      const version = details.version;
      return typeof version === "string" ? version : null;
    }
    return null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/** Checks now and every few seconds while the page is in view, calling
 * `changed` whenever the connection changes. */
export function keepChecking(changed: (connection: Connection) => void): void {
  let shown: Connection = "connecting";
  let timer: number | undefined;

  const check = async (): Promise<void> => {
    window.clearTimeout(timer);
    const served = await servedVersion();
    const connection: Connection = served === null ? "unreachable" : "connected";
    if (connection !== shown) {
      shown = connection;
      changed(connection);
    }
    if (served !== null) {
      const reloadedFor = window.sessionStorage.getItem(RELOADED_FOR_KEY);
      if (shouldReload(REMOTE_VERSION, served, reloadedFor)) {
        window.sessionStorage.setItem(RELOADED_FOR_KEY, served);
        window.location.reload();
        return;
      }
    }
    if (!document.hidden) {
      timer = window.setTimeout(() => void check(), CHECK_EVERY_MILLISECONDS);
    }
  };

  // A phone asleep or in another app isn't asked; it checks on coming back.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      window.clearTimeout(timer);
    } else {
      void check();
    }
  });
  changed(shown);
  void check();
}
