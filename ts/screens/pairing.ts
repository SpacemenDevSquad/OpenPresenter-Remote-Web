// The pairing screen: the code to compare with OpenPresenter's, and the
// password when OpenPresenter asks for one. The name is the navbar's.

import { element, input, show, showText } from "./screens";

/** What the pairing screen asks the rest of the remote to do. */
export interface PairingActions {
  pair(password: string): void;
  cancel(): void;
}

/** Wires the screen's form and buttons, once. */
export function wirePairing(actions: PairingActions): void {
  element("pairing-form").addEventListener("submit", (event) => {
    event.preventDefault();
    setBusy(true);
    showText("pairing-problem", "");
    actions.pair(input("pairing-password").value);
  });
  element("pairing-cancel").addEventListener("click", () => actions.cancel());
}

/** Shows the screen with `code` ("123456"), asking for the password when
 * `password`. */
export function showPairing(code: string, password: boolean): void {
  element("pairing-code").textContent = `${code.slice(0, 3)}-${code.slice(3)}`;
  input("pairing-password").value = "";
  showText("pairing-problem", "");
  showPasswordField(password);
  setBusy(false);
  show("pairing");
}

/** Shows or hides the password, as OpenPresenter now asks. */
export function showPasswordField(password: boolean): void {
  element("pairing-password-group").classList.toggle("d-none", !password);
  input("pairing-password").required = password;
}

/** Says what went wrong, and lets them try again. */
export function showPairingProblem(problem: string): void {
  setBusy(false);
  showText("pairing-problem", problem);
  input("pairing-password").select();
}

function setBusy(busy: boolean): void {
  const button = element("pairing-submit");
  if (button instanceof HTMLButtonElement) button.disabled = busy;
}
