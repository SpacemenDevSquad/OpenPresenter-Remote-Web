// What the remote shows and does: choosing to connect as a Controller,
// pairing, signing in again, going back home, and the device's name. The
// Controller screen itself is ../controls.

import { showConnection } from "../connection/indicator";
import { clearControls, heardControls, wireControls } from "../controls/controls";
import { showDeviceName, wireDeviceName } from "../screens/device_name_field";
import { ControllerPages } from "../screens/pages";
import { element, show, showText, shownScreen } from "../screens/screens";
import {
  showPairing,
  showPairingProblem,
  showPasswordField,
  wirePairing,
} from "../screens/pairing";
import { cleanName, guessDeviceName } from "./device_name";
import { SlideView } from "../slides/slides";
import { LinkClient } from "./link_client";
import { applyTheme } from "./theme";
import { readOptions, refusalText, text, type Options } from "./messages";
import {
  forgetPairing,
  rememberedName,
  rememberedPairing,
  rememberName,
  rememberPairing,
} from "./storage";

/** The remote, from the page's start. */
export class Flow {
  private readonly link: LinkClient;
  private readonly slides: SlideView;
  private readonly pages = new ControllerPages();
  private options: Options | null = null;
  /** This connection's pairing code. */
  private code = "";
  /** The person chose Controller, so it picks up again after a drop. */
  private wantsController = false;
  /** Pairing is under way on this connection. */
  private pairing = false;
  /** Signed in as a Controller on this connection. */
  private signedIn = false;
  private name: string;

  constructor() {
    this.name =
      cleanName(rememberedName() ?? "") ||
      guessDeviceName(navigator.userAgent, navigator.maxTouchPoints);
    showDeviceName(this.name);
    this.link = new LinkClient({
      state: (state) => {
        showConnection(state);
        if (state !== "connected" && this.options === null) show("waiting");
      },
      secured: (code) => {
        this.code = code;
        this.options = null;
        this.pairing = false;
        this.signedIn = false;
      },
      message: (message) => this.heard(message),
      identityChanged: () => show("changed"),
    });
    element("go-home").addEventListener("click", () => this.goHome());
    element("choose-controller").addEventListener("click", () => this.chooseController());
    element("pair-again").addEventListener("click", () => {
      this.forgetPairing();
      this.link.restart();
    });
    wirePairing({
      pair: (password) => this.link.send({ type: "pair", name: this.name, password }),
      cancel: () => this.goHome(),
    });
    wireDeviceName((name) => this.renamed(name));
    // Pieces go from the connection worker to the slide worker, past the
    // page.
    this.slides = new SlideView(
      (request) => this.link.send(request),
      () => {
        const channel = new MessageChannel();
        this.link.sendPiecesTo(channel.port1);
        return channel.port2;
      },
    );
    wireControls(
      (request) => this.link.send(request),
      (direction) => this.slides.moves.press(direction),
    );
  }

  /** Shows the waiting screen and connects. */
  start(): void {
    show("waiting");
    this.link.start(rememberedPairing()?.identity ?? null);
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
        if (identity) {
          rememberPairing({ secret: text(message, "secret"), identity });
          this.link.remember(identity);
        }
        this.pairing = false;
        this.showController();
        break;
      }
      case "signed_in":
        this.showController();
        break;
      case "refused":
        this.refused(text(message, "reason"));
        break;
      case "theme":
        applyTheme(message.name);
        break;
      default:
        if (!this.slides.heard(message)) heardControls(message);
    }
  }

  private optionsChanged(options: Options): void {
    const first = this.options === null;
    this.options = options;
    if (this.wantsController && options.controller && rememberedPairing()) {
      if (!this.signedIn) this.signIn();
    } else if (this.wantsController && options.controller && options.newDevices) {
      if (first || !this.pairing) this.startPairing();
      else showPasswordField(options.password);
    } else {
      this.wantsController = false;
      this.showHome();
    }
  }

  private chooseController(): void {
    showText("home-problem", "");
    if (rememberedPairing()) {
      this.wantsController = true;
      this.signIn();
    } else if (this.options?.newDevices) {
      this.wantsController = true;
      this.startPairing();
    } else {
      showText("home-problem", refusalText("new_devices_off"));
    }
  }

  private signIn(): void {
    const paired = rememberedPairing();
    if (paired) this.link.send({ type: "sign_in", secret: paired.secret, name: this.name });
  }

  private startPairing(): void {
    this.pairing = true;
    showPairing(this.code, this.options?.password ?? true);
    this.link.send({ type: "pairing", name: this.name });
  }

  /** The logo: back home, no longer a Controller. Dropping the connection
   * is what tells OpenPresenter, and a fresh one starts at once. */
  private goHome(): void {
    this.wantsController = false;
    showText("home-problem", "");
    if (this.signedIn || this.pairing) {
      this.options = null;
      this.link.restart();
    } else if (this.options) {
      this.showHome();
    }
  }

  private renamed(name: string): void {
    this.name = name;
    rememberName(name);
    if (this.signedIn) this.link.send({ type: "rename", name });
    else if (this.pairing) this.link.send({ type: "pairing", name });
  }

  private refused(reason: string): void {
    if (reason === "wrong_password") {
      showPairingProblem(refusalText(reason));
      return;
    }
    if (reason === "unknown_device") this.forgetPairing();
    // OpenPresenter closes the connection; the home screen shows why once
    // it is made again.
    this.wantsController = false;
    this.pairing = false;
    this.signedIn = false;
    this.options = null;
    showText("home-problem", refusalText(reason));
  }

  /** Forgets the pairing here and in the connection worker. */
  private forgetPairing(): void {
    forgetPairing();
    this.link.remember(null);
  }

  private showController(): void {
    // What it controls follows at once.
    clearControls();
    this.slides.reconnected();
    this.signedIn = true;
    showText("home-problem", "");
    // Arriving starts on Slides; signing in again after a drop stays put.
    if (shownScreen() !== "controller") this.pages.showClicker();
    show("controller");
  }

  private showHome(): void {
    const controller = this.options?.controller === true;
    element("controller-card").classList.toggle("d-none", !controller);
    element("home-nothing").classList.toggle("d-none", controller);
    show("home");
  }
}
