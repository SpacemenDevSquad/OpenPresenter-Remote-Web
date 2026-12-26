// The device's name in the navbar, and its edit icon: the name turns into
// a field, Enter or tapping elsewhere saves it, Esc puts it back. Devices
// choose their own names; OpenPresenter only shows them.

import { cleanName, firstCharacters, LONGEST_NAME } from "../remote/device_name";
import { element, input } from "./screens";

/** Shows `name` in the navbar. */
export function showDeviceName(name: string): void {
  element("device-name").textContent = name;
}

/** Wires the edit icon, once. `renamed` hears a new name, cleaned as
 * OpenPresenter keeps it; nothing is heard when it is unchanged or
 * empty. */
export function wireDeviceName(renamed: (name: string) => void): void {
  const shown = element("device-name");
  const edit = element("edit-name");
  const field = input("device-name-field");
  let editing = false;

  const finish = (save: boolean): void => {
    if (!editing) return;
    editing = false;
    const name = cleanName(field.value);
    field.classList.add("d-none");
    shown.classList.remove("d-none");
    edit.classList.remove("d-none");
    if (save && name !== "" && name !== shown.textContent) {
      showDeviceName(name);
      renamed(name);
    }
  };

  edit.addEventListener("click", () => {
    editing = true;
    field.value = shown.textContent ?? "";
    shown.classList.add("d-none");
    edit.classList.add("d-none");
    field.classList.remove("d-none");
    field.focus();
    field.select();
  });
  field.addEventListener("input", () => {
    // Not maxlength: it counts an emoji as two.
    const limited = firstCharacters(field.value, LONGEST_NAME);
    if (limited !== field.value) field.value = limited;
  });
  field.addEventListener("keydown", (event) => {
    if (event.key === "Enter") finish(true);
    if (event.key === "Escape") finish(false);
  });
  field.addEventListener("blur", () => finish(true));
}
