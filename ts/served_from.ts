// Which computer the remote came from: the OpenPresenter it will talk to.

/** "From 192.168.1.20:8543", or "Opened from this device" for a page
 * opened from the disk. */
export function servedFrom(location: Pick<Location, "host">): string {
  return location.host === "" ? "Opened from this device" : `From ${location.host}`;
}
