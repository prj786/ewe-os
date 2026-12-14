// ewe's own apps — every one of them on every new install (ewe-os 0.19, the
// owner's call: everything ported from Tauri to libewe is there from the
// first boot). Nothing here is a choice: the Apps screen names them in one
// quiet line and the Summary repeats it.
//
// Most of them come with the `ewe` package itself (its dependencies: ewe Web,
// ewe-apps = Files + Player + Viewer, ewe Mail, ewe Sync, ewe Settings,
// Komble). ewe Safe and ewe Mobile are opt-in packages in [ewe] — the `ewe`
// package does NOT depend on them, so an upgrade never pushes them onto a
// machine whose owner left them out — and the installer adds them next to
// `ewe` in the same pacman run: EXTRA_PACKAGES, which ewe-install's layer
// step (the one both the graphical and the terminal installer use) installs
// as `EWE_PACKAGES`. tests/firstparty-test.mjs holds the two lists together.
//
// A pick on the Plugins screen never installs an app twice: the ewe Safe
// plugin requires the ewe-safe package, which is then already there, and
// the Phone plugin opens ewe Mobile where it is installed.
export const INCLUDED_APPS = [
  { name: "ewe Web", pkg: "ewe-web" },
  { name: "ewe Files", pkg: "ewe-apps" },
  { name: "ewe Player", pkg: "ewe-apps" },
  { name: "ewe Viewer", pkg: "ewe-apps" },
  { name: "ewe Mail", pkg: "ewe-mail" },
  { name: "ewe Safe", pkg: "ewe-safe" },
  { name: "ewe Mobile", pkg: "ewe-mobile" },
  { name: "ewe Sync", pkg: "ewe-sync" },
  { name: "ewe Settings", pkg: "ewe-settings" },
  { name: "Komble", pkg: "komble-arch" },
];

// installed beside `ewe` by ewe-install's layer step (not its dependencies)
export const EXTRA_PACKAGES = ["ewe-safe", "ewe-mobile"];

// every package the included apps come in
export const INCLUDED_PACKAGES = [...new Set(INCLUDED_APPS.map((a) => a.pkg))];

// "ewe Web, ewe Files, …, ewe Settings and Komble"
export function includedNames() {
  const n = INCLUDED_APPS.map((a) => a.name);
  return `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
}

// The repo picks the `apps` verb installs, minus anything ewe already
// brings (an older URL, a restored pick list): never asked for twice.
export function extraRepoApps(apps) {
  const have = new Set(INCLUDED_PACKAGES);
  return (apps || []).filter((a) => a.source === "repo" && !have.has(a.pkg));
}
