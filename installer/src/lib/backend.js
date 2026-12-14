// The one way a screen talks to the backend. Inside Tauri it is the Rust
// commands (src-tauri/src/lib.rs) and their events; in a plain browser with
// `?mock` (`npm run dev`, then /?mock&step=<key>) it is lib/mock.js, which
// answers every command the screens use — so every screen, the Install
// screen's progress, its Done and its failure included, can be looked at and
// screenshotted without a live ISO.
import { invoke } from "@tauri-apps/api/core";
import { listen as tauriListen } from "@tauri-apps/api/event";

export const params = new URLSearchParams(location.search);
export const inTauri = "__TAURI_INTERNALS__" in window;
export const isMock = params.has("mock") && !inTauri;

export async function call(cmd, args = {}) {
  if (isMock) {
    const m = await import("./mock.js");
    return m.mockCall(cmd, args, params);
  }
  return invoke(cmd, args);
}

export async function listen(event, handler) {
  if (isMock) {
    const m = await import("./mock.js");
    return m.mockListen(event, handler);
  }
  return tauriListen(event, handler);
}

// Close the installer window (the rail's Quit). Tauri needs the
// core:window:allow-close permission (capabilities/default.json).
export async function quit() {
  if (inTauri) {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    await getCurrentWindow().close();
  } else {
    window.close();
  }
}
