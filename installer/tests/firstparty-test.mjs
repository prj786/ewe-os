// ewe's own apps on a new install (src/lib/firstparty.js, ewe-os 0.19):
// every one of them is there, none is a pick, nothing is installed twice, and
// ewe Browser is gone from the ISO.
//
//   node installer/tests/firstparty-test.mjs [<plugins dir>] [<ewe .PKGINFO>]
//
// With a payload's plugins dir (an ewe checkout's plugins/, or
// /usr/share/ewe/plugins) it also checks the Plugins screen against it; with
// the `ewe` package's .PKGINFO (tar -xOf ewe-*.pkg.tar.zst .PKGINFO), that
// every included app the installer does not add itself is a dependency of
// `ewe`.
import { strict as assert } from "node:assert";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { INCLUDED_APPS, INCLUDED_PACKAGES, EXTRA_PACKAGES, includedNames, extraRepoApps } from "../src/lib/firstparty.js";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
let n = 0;
const ok = (name) => { n++; console.log(`ok    ${name}`); };

// the owner's list (2026-12-14): every app ported from Tauri to libewe, and the
// browser; Calendar since 2027-01-01 (the `ewe` package depends on it)
const WANT = ["Web", "Files", "Player", "Viewer", "Mail", "Calendar", "Safe", "Mobile",
  "Sync", "Settings", "Komble"];
assert.deepEqual(INCLUDED_APPS.map((a) => a.name), WANT);
assert.equal(includedNames(), "Web, Files, Player, Viewer, Mail, Calendar, Safe, Mobile, Sync, Settings and Komble");
ok("the eleven apps every install comes with, named in one line");

for (const a of INCLUDED_APPS) assert.match(a.pkg, /^[a-z0-9@_+][a-z0-9@._+-]{0,99}$/, a.pkg);
assert.ok(!INCLUDED_PACKAGES.includes("ewe-browser"), "ewe Browser is not one of them");
assert.ok(INCLUDED_PACKAGES.includes("ewe-web"));
for (const p of EXTRA_PACKAGES) assert.ok(INCLUDED_PACKAGES.includes(p), p);
ok("package names the helper accepts; Web, not ewe Browser");

// both installers take the extra packages from ONE line: ewe-install's
// EWE_PACKAGES, in the same pacman run as `ewe` (the GUI's `layer` verb runs it)
const install = readFileSync(join(repo, "iso/airootfs/usr/local/bin/ewe-install"), "utf8");
const m = /^EWE_PACKAGES=\(([^)]*)\)$/m.exec(install);
assert.ok(m, "ewe-install has no EWE_PACKAGES=(…) line");
const layerPkgs = m[1].trim().split(/\s+/);
assert.deepEqual(layerPkgs, ["ewe", ...EXTRA_PACKAGES]);
assert.match(install, /pacman -Sy --noconfirm --needed "\$NO_STALL" [^\n]*"\$\{EWE_PACKAGES\[@\]\}"/, "the layer's pacman run does not install EWE_PACKAGES");
ok(`ewe-install's layer installs ${layerPkgs.join(" ")} in one pacman run`);

const helper = readFileSync(join(repo, "installer/helper/ewe-install-helper"), "utf8");
assert.match(helper, /ewe-install --layer-only/, "the helper's layer verb no longer runs ewe-install --layer-only");
ok("the graphical installer's layer verb is that same step");

// a pick never asks for one of them again (an old URL, a restored pick list)
const picks = [{ pkg: "ewe-mobile", source: "repo" }, { pkg: "ewe-safe", source: "repo" }, { pkg: "steam", source: "repo" },
  { pkg: "spotify", source: "aur" }];
assert.deepEqual(extraRepoApps(picks).map((a) => a.pkg), ["steam"]);
assert.deepEqual(extraRepoApps(null), []);
ok("an app ewe brings is never passed to the apps verb");

// ewe Browser is out of the image and out of the words
const pkgs = readFileSync(join(repo, "iso/packages.x86_64"), "utf8").split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
assert.ok(!pkgs.includes("ewe-browser"), "packages.x86_64 names ewe-browser");
assert.ok(pkgs.includes("ewe"));
for (const f of ["README.md", "docs/INSTALL.md", "iso/airootfs/usr/local/bin/ewe-live-deploy", "installer/src/lib/steps/Apps.svelte",
  "installer/src/lib/steps/Summary.svelte"]) {
  const t = readFileSync(join(repo, f), "utf8");
  assert.ok(!/ewe[- ]browser/i.test(t), `${f} still names ewe Browser`);
}
ok("no ewe-browser in the ISO's package list, the README, the install guide or the live deploy");

const dir = process.argv[2];
if (dir) {
  const read = (id) => JSON.parse(readFileSync(join(dir, id, "manifest.json"), "utf8"));
  // the Safe plugin requires the package; it is already there, so a pick
  // installs nothing twice (ewe-install reports only MISSING packages)
  const safe = read("ewe.safe");
  assert.ok((safe.requires?.packages || []).includes("ewe-safe"), "ewe.safe does not require ewe-safe");
  ok(`${dir}: the Safe plugin requires ewe-safe, which the layer already installed`);
  const phone = read("ewe.phone");
  for (const p of phone.requires?.packages || []) assert.ok(/^[a-z0-9@._+-]+$/.test(p), p);
  ok(`${dir}: the Phone plugin's packages (${(phone.requires?.packages || []).join(", ") || "none"}) are plain names`);
}

const pkginfo = process.argv[3];
if (pkginfo && existsSync(pkginfo)) {
  const deps = readFileSync(pkginfo, "utf8").split("\n").filter((l) => l.startsWith("depend = ")).map((l) => l.slice(9).split(/[<>=]/)[0]);
  for (const p of INCLUDED_PACKAGES.filter((x) => !EXTRA_PACKAGES.includes(x)))
    assert.ok(deps.includes(p), `ewe does not depend on ${p}: the installer must add it`);
  for (const p of EXTRA_PACKAGES) assert.ok(!deps.includes(p), `ewe depends on ${p} now: drop it from EWE_PACKAGES`);
  assert.ok(!deps.includes("ewe-browser"), "ewe depends on ewe-browser");
  ok(`${pkginfo}: ewe brings the rest (${INCLUDED_PACKAGES.filter((x) => !EXTRA_PACKAGES.includes(x)).join(", ")})`);
}
console.log(`all good (${n} checks)`);
