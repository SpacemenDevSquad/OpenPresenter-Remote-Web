// What the remote shows and does: choosing to connect as a Controller,
// pairing, signing in again on its own, and forgetting the pairing.

import { showConnection } from "../connection/indicator";
import { element, show, showText } from "../screens/screens";
import {
  showPairing,
  showPairingProblem,
  showPasswordField,
  typedName,
  wirePairing,
} from "../screens/pairing";
import { guessDeviceName } from "./device_name";
import { Link } from "./link";
import { readOptions, refusalText, text, type Options } from "./messages";
import { forgetPairing, rememberedPairing, rememberPairing } from "./storage";

/** The remote, from the page's start. */
export class Flow {
  private readonly link: Link;
  private options: Options | null = null;
  /** This connection's pairing code. */
  private code = "";
  /** The person chose to pair, so it picks up again after a drop. */
  private pairing = false;
  private readonly guessedName = guessDeviceName(navigator.userAgent, navigator.maxTouchPoints);

  constructor() {
    this.link = new Link(
      {
        state: (state) => {
          showConnection(state);
          if (state !== "connected" && this.options === null) show("waiting");
        },
        secured: (code) => {
          this.code = code;
          this.options = null;
        },
        message: (message) => this.heard(message),
        identityChanged: () => show("changed"),
      },
      () => rememberedPairing()?.identity ?? null,
    );
    element("choose-controller").addEventListener("click", () => this.startPairing());
    element("forget").addEventListener("click", () => this.forget());
    element("pair-again").addEventListener("click", () => {
      forgetPairing();
      this.link.restart();
    });
    wirePairing({
      pair: (name, password) => this.link.send({ type: "pair", name, password }),
      rename: (name) => this.link.send({ type: "pairing", name }),
      cancel: () => {
        this.pairing = false;
        this.options = null;
        this.link.restart();
      },
    });
  }

  /** Shows the waiting screen and connects. */
  start(): void {
    show("waiting");
    this.link.start();
  }

  private heard(message: Record<string, unknown>): void {
    const options = readOptions(message);
    if (options) {
      this.optionsChanged(options);
      return;
    }
    switch (message.type) {
      case "paired": {
        const identity = this.link.identity;
        if (identity) rememberPairing({ secret: text(message, "secret"), identity });
        this.pairing = false;
        this.showConnected(text(message, "name"));
        break;
      }
      case "signed_in":
        this.showConnected(text(message, "name"));
        break;
      case "named":
        element("connected-name").textContent = text(message, "name");
        break;
      case "refused":
        this.refused(text(message, "reason"));
        break;
    }
  }

  private optionsChanged(options: Options): void {
    const first = this.options === null;
    this.options = options;
    const paired = rememberedPairing();
    if (paired && options.controller) {
      this.link.send({ type: "sign_in", secret: paired.secret });
    } else if (this.pairing && options.controller && options.newDevices) {
      if (first) this.sendPairing();
      showPasswordField(options.password);
    } else {
      this.pairing = false;
      this.showHome();
    }
  }

  private startPairing(): void {
    showText("home-problem", "");
    if (!this.options?.newDevices) {
      showText("home-problem", refusalText("new_devices_off"));
      return;
    }
    this.pairing = true;
    this.sendPairing();
  }

  private sendPairing(): void {
    showPairing(this.code, this.options?.password ?? true, this.guessedName);
    this.link.send({ type: "pairing", name: typedName() });
  }

  private refused(reason: string): void {
    if (reason === "wrong_password") {
      showPairingProblem(refusalText(reason));
      return;
    }
    if (reason === "unknown_device") forgetPairing();
    // OpenPresenter closes the connection; the home screen shows why once
    // it is made again.
    this.pairing = false;
    this.options = null;
    showText("home-problem", refusalText(reason));
  }

  private forget(): void {
    this.link.send({ type: "forget" });
    forgetPairing();
    this.options = null;
  }

  private showConnected(name: string): void {
    element("connected-name").textContent = name;
    showText("home-problem", "");
    show("connected");
  }

  private showHome(): void {
    const controller = this.options?.controller === true;
    element("choose-controller").classList.toggle("d-none", !controller);
    element("home-nothing").classList.toggle("d-none", controller);
    show("home");
  }
}
