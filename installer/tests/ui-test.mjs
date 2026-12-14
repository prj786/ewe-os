// The installer's words and checks that are plain JavaScript (ewe-os 0.19):
// what "Your login" accepts, how a disk reads, what the Install screen says.
//
//   node installer/tests/ui-test.mjs
//
// tests/helper-test.sh holds validate.js to the helper's own rules.
import { strict as assert } from "node:assert";
import { usernameProblem, hostnameProblem, passwordProblem, deriveUsername, cleanUsername, cleanHostname } from "../src/lib/validate.js";
import { diskSize, diskTitle, diskDetail } from "../src/lib/disks.js";
import { stepLabel, stepWeight, logLine } from "../src/lib/progress.js";

let n = 0;
const ok = (name) => { n++; console.log(`ok    ${name}`); };

// Your login: what the helper would refuse after erasing the disk is refused here
for (const u of ["dolly", "d", "dolly_sheep", "dolly-2", "_x"]) assert.equal(usernameProblem(u), "", u);
for (const u of ["", "2pac", "-dolly", "Dolly", "dol ly", "root", "git", "avahi", "wheel", "greeter", "systemd-x", "nixbld03",
  "a".repeat(33)]) assert.notEqual(usernameProblem(u), "", u);
ok("usernames: a letter first, lowercase, not one the system already has");

assert.equal(deriveUsername("Dolly Sheep"), "dollysheep");
assert.equal(deriveUsername("2 Hunt Tester"), "hunttester");
assert.equal(deriveUsername("ნინო"), "");
assert.equal(cleanUsername("Dolly Sheep"), "dollysheep");
ok("the username follows the name, and never starts with a digit");

assert.equal(cleanHostname("My PC"), "my-pc");
assert.equal(cleanHostname("dolly's.laptop"), "dollys-laptop");
assert.equal(cleanHostname("My PC -"), "my-pc-");
for (const h of ["ewe", "my-pc", "x1"]) assert.equal(hostnameProblem(h), "", h);
for (const h of ["", "-x", "x-", "My PC", "a".repeat(64)]) assert.notEqual(hostnameProblem(h), "", h);
ok("computer names: lowercase letters, digits and dashes");

assert.equal(passwordProblem("baa!", "baa!"), "");
assert.notEqual(passwordProblem("baa", "baa"), "");
assert.notEqual(passwordProblem("baa!", "baa?"), "");
ok("the password is typed twice and is at least 4 characters");

// Disk: words, not lsblk's shorthand
assert.equal(diskSize("40G"), "40 GB");
assert.equal(diskSize("476.9G"), "476.9 GB");
assert.equal(diskSize("1.8T"), "1.8 TB");
assert.equal(diskTitle({ path: "/dev/vda", model: "", tran: "virtio" }), "Virtual disk");
assert.equal(diskDetail({ path: "/dev/vda", model: "", tran: "virtio" }), "/dev/vda");
assert.equal(diskTitle({ path: "/dev/nvme0n1", model: "Samsung SSD 980 PRO 500GB", tran: "nvme" }), "Samsung SSD 980 PRO 500GB");
assert.equal(diskDetail({ path: "/dev/nvme0n1", model: "Samsung SSD 980 PRO 500GB", tran: "nvme" }), "/dev/nvme0n1 · NVMe");
assert.equal(diskTitle({ path: "/dev/sda", model: null, tran: "sata" }), "SATA disk");
ok("a disk reads as its model or its kind, a path once, a size in GB");

// Install: a sentence per verb, never the verb; nothing for an empty line
for (const v of ["partition", "mkfs", "pacstrap", "hibernate", "settz", "setlocale", "setkeymap", "sethostname", "user",
  "layer", "upgrade", "language", "apps", "account", "addons", "bootloader"]) {
  assert.ok(stepLabel(v) !== v && /^[A-Z]/.test(stepLabel(v)), v);
  assert.ok(stepWeight(v) >= 1, v);
}
assert.equal(logLine({ log: "", phase: "pacstrap" }), "");
assert.equal(logLine({ log: "   ", phase: "pacstrap" }), "");
assert.equal(logLine({ phase: "layer", msg: "done" }), "done");
assert.equal(logLine({ phase: "apps", warn: "1 app(s) could not be installed now" }), "!! 1 app(s) could not be installed now");
assert.equal(logLine({ pct: 40 }), "");
ok("the Install screen names each step in words; an empty line is not a JSON object in the log");

console.log(`all good (${n} checks)`);
