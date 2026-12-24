// What OpenPresenter says once the channel is made, as defined in its
// crates/network src/remote/messages.rs.

/** What this device may do: sent first, and again when it changes. */
export interface Options {
  /** Devices may connect as Controllers. */
  controller: boolean;
  /** New devices may pair. */
  newDevices: boolean;
  /** New devices need the password. */
  password: boolean;
}

/** The options in `message`, if it is an `options` message. */
export function readOptions(message: Record<string, unknown>): Options | null {
  if (message.type !== "options") return null;
  return {
    controller: message.controller === true,
    newDevices: message.new_devices === true,
    password: message.password === true,
  };
}

/** The text field `name` of `message`, or "". */
export function text(message: Record<string, unknown>, name: string): string {
  const value = message[name];
  return typeof value === "string" ? value : "";
}

/** What to tell people about `reason`. */
export function refusalText(reason: string): string {
  switch (reason) {
    case "controller_off":
      return "Controller is turned off in OpenPresenter.";
    case "new_devices_off":
      return "OpenPresenter isn't allowing new devices.";
    case "no_password":
      return "No password is set in OpenPresenter.";
    case "wrong_password":
      return "Wrong password.";
    case "unknown_device":
      return "This device was removed in OpenPresenter.";
    case "pairing_stopped":
      return "OpenPresenter stopped the pairing.";
    default:
      return "OpenPresenter refused.";
  }
}
