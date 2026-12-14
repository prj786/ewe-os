// What "Your login" accepts, checked BEFORE the disk is touched. Until 0.19
// the screen took any username and computer name: "2pac" or "My PC" passed
// Next and the Summary, the disk was erased, and the install stopped minutes
// later at the helper's own check (valid_user, sethostname) — on an empty
// disk. The rules here are the helper's rules, said in words.
//
// Plain data and functions (no Svelte), so tests/helper-test.sh's node part
// can run them against the helper's own regexes.

// The helper's checks (installer/helper/ewe-install-helper)
export const USER_RE = /^[a-z_][a-z0-9_-]{0,31}$/;
export const HOST_RE = /^[a-z0-9-]{1,63}$/;

// Names a new ewe system already has, as a user or as a group (read from an
// installed ewe 0.57's /etc/passwd and /etc/group, plus a few a plugin or a
// later package adds). `useradd` refuses an existing user or group; and as
// the login is created BEFORE the ewe layer, a login called "avahi" or "git"
// would be taken over by that package's own service user afterwards.
export const TAKEN = new Set([
  "root", "bin", "daemon", "mail", "ftp", "http", "nobody", "dbus", "uuidd", "tss", "alpm", "avahi",
  "polkitd", "rtkit", "greeter", "colord", "geoclue", "git", "usbmux", "flatpak", "brltty", "dnsmasq",
  "cups", "saned", "ntp", "qemu", "nvidia-persistenced", "nm-openvpn", "nm-openconnect", "openvpn",
  "systemd-coredump", "systemd-network", "systemd-oom", "systemd-journal-remote", "systemd-resolve",
  "systemd-timesync", "systemd-journal", "nixbld", "tailscale", "libvirt-qemu", "fwupd", "passim", "pcscd",
  "_talkd", "smmsp", "rpc", "sddm", "gdm",
  // groups
  "adm", "audio", "disk", "floppy", "games", "input", "kmem", "kvm", "locate", "log", "lp", "mem",
  "network", "optical", "power", "render", "rfkill", "scanner", "sgx", "storage", "sys", "tty", "users",
  "utmp", "uucp", "video", "wheel", "keys", "groups", "nogroup", "proc", "lock", "sshd", "bluetooth",
  "plugdev", "autologin", "empower", "clock", "seat",
]);

// "Dolly Sheep" → "dollysheep": letters and digits, starting with a letter
export function deriveUsername(name) {
  return String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "").replace(/^[0-9]+/, "").slice(0, 16);
}

// what the field keeps while typing: lowercase, no spaces
export function cleanUsername(u) {
  return String(u || "").toLowerCase().replace(/[^a-z0-9_-]+/g, "").slice(0, 32);
}

// "My PC" → "my-pc": lowercase letters, digits and dashes
export function cleanHostname(h) {
  return String(h || "").toLowerCase().replace(/[\s_.]+/g, "-").replace(/[^a-z0-9-]+/g, "").replace(/-{2,}/g, "-").slice(0, 63);
}

// "" when fine, otherwise the sentence the field shows
export function usernameProblem(u) {
  if (!u) return "Choose a username.";
  if (/^[0-9-]/.test(u)) return "A username starts with a letter.";
  if (!USER_RE.test(u)) return "Lowercase letters, digits, - and _ only.";
  if (TAKEN.has(u) || u.startsWith("systemd-") || u.startsWith("nixbld")) return `“${u}” is already taken by the system. Choose another.`;
  return "";
}

export function hostnameProblem(h) {
  if (!h) return "Give this computer a name.";
  if (!HOST_RE.test(h)) return "Lowercase letters, digits and dashes only.";
  if (h.startsWith("-") || h.endsWith("-")) return "A computer name does not start or end with a dash.";
  return "";
}

export function passwordProblem(pw, again) {
  if (pw.length < 4) return "At least 4 characters.";
  if (again !== pw) return "The two passwords are not the same.";
  return "";
}
