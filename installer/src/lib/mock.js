// Dev mock of the backend for a plain browser (`npm run dev`, then
// /?mock&step=<key>): every command the screens call, answered the way the
// live ISO answers it. Only used OUTSIDE Tauri (lib/backend.js); the real
// installer reads the live system.
//
// The plugin catalogue: the 17 first-party plugins of ewe 0.57's payload,
// copied from their manifests (regenerate from <ewe>/plugins when they change).
export const MOCK_ADDONS = [
  {
    "id": "ewe.cast",
    "name": "Cast to TV",
    "description": "Mirror the screen to a Miracast or Chromecast TV from Quick settings, through ewe Cast.",
    "icon": "icCast",
    "category": "Connections",
    "version": "1.0.2"
  },
  {
    "id": "ewe.clipboard",
    "name": "Clipboard & emoji",
    "description": "Clipboard history and an emoji picker under a clipboard icon in the bar; records copies, never passwords.",
    "icon": "icClipboard",
    "category": "Desktop",
    "version": "1.3.0"
  },
  {
    "id": "ewe.companion",
    "name": "Shaun",
    "description": "Shaun, your desktop companion: a notch under the top bar with what your AI agents are doing, their requests to approve, a glance at what needs you, quick actions and a small chat for questions and commands, with ewe Safe, ewe Browser and your files. Its Assistant (off until you turn it on) gives you a morning brief, check-ins, routines and background tasks through your own Claude Code and your claude.ai connectors, and asks before anything goes out.",
    "icon": "icMessage",
    "category": "System",
    "version": "0.9.0"
  },
  {
    "id": "ewe.dock",
    "name": "Dock",
    "description": "A centred bottom dock: app launcher, Overview, Komble, one box per workspace with its windows, your minimized windows, downloads from ewe Browser and ewe Web, and the dock items other plugins provide. On the main screen, on every screen, or on none — or inside ewe's merged bar, like a Windows taskbar.",
    "icon": "icApps",
    "category": "Desktop",
    "version": "1.7.1"
  },
  {
    "id": "ewe.insomnia",
    "name": "Insomnia",
    "description": "Keeps the screen awake and stops sleep until you turn it off.",
    "icon": "icEye",
    "category": "System",
    "version": "1.0.2"
  },
  {
    "id": "ewe.mail",
    "name": "Mail",
    "description": "Unread mail from every account in ewe Mail (Gmail and any other mailbox): an Inbox page in Quick settings, an envelope with the count in the bar, and a notification for new mail that opens it in ewe Mail.",
    "icon": "icMail",
    "category": "Communication",
    "version": "2.0.0"
  },
  {
    "id": "ewe.media",
    "name": "Music",
    "description": "Now playing: artwork, controls and a seek bar for any MPRIS player, above the dock or under the bar.",
    "icon": "icMusic",
    "category": "Media",
    "version": "1.1.0"
  },
  {
    "id": "ewe.passwords",
    "name": "Passwords",
    "description": "Fill a login from your password manager (ewe Safe, 1Password, Bitwarden, pass) into any window — Super+P.",
    "icon": "icLock",
    "category": "Security",
    "version": "1.3.1"
  },
  {
    "id": "ewe.phone",
    "name": "Phone",
    "description": "Your phone in ewe: a dock button with its apps (real icons, open here or on the phone) and its files, pairing, battery, notifications and SMS on the Mobile page, a phone glyph in the bar. No KDE Connect window anywhere.",
    "icon": "icPhone",
    "category": "Connections",
    "version": "1.2.1"
  },
  {
    "id": "ewe.places",
    "name": "Places",
    "description": "A compact file browser above the dock or under the bar: your home, pinned folders, drag any file out into another app.",
    "icon": "icFolder",
    "category": "Files",
    "version": "1.2.0"
  },
  {
    "id": "ewe.safe",
    "name": "ewe Safe",
    "description": "ewe Safe on your desktop: a lock in the bar, Quick Access to every item (Super+Shift+P) and a Quick settings tile. Copy a password, a username or a one-time code; lock and unlock.",
    "icon": "icLock",
    "category": "Security",
    "version": "1.2.0"
  },
  {
    "id": "ewe.screenshot",
    "name": "Screenshot",
    "description": "A camera in the bar and the Print keys: region, screen or window to ~/Pictures/Screenshots, with a draggable preview stack.",
    "icon": "icCamera",
    "category": "Desktop",
    "version": "1.1.2"
  },
  {
    "id": "ewe.slack",
    "name": "Slack",
    "description": "Unread Slack direct messages on your desktop: a card with who wrote and what, newest first; one click opens the conversation in Slack. Asks for your Slack token on first start and keeps it in the keyring.",
    "icon": "icMessage",
    "category": "Communication",
    "version": "0.4.0"
  },
  {
    "id": "ewe.ssh",
    "name": "SSH",
    "description": "Your ~/.ssh/config hosts in Quick settings: a terminal in one click, a SOCKS tunnel with a saved browse script per host, and a glyph in the bar while a tunnel is up.",
    "icon": "icSsh",
    "category": "Network",
    "version": "1.1.0"
  },
  {
    "id": "ewe.switcher",
    "name": "Window switcher",
    "description": "Alt+Tab: the open windows as icons while Alt is held, most recent first; let go to switch. This workspace, this display, or everywhere.",
    "icon": "icFloating",
    "category": "Desktop",
    "version": "1.0.1"
  },
  {
    "id": "ewe.sysmon",
    "name": "System monitor",
    "description": "CPU, memory and internet speed in the bar. Click it for the details, and put the same card on your desktop if you want it.",
    "icon": "icCpu",
    "category": "System",
    "version": "2.2.0"
  },
  {
    "id": "ewe.vpn",
    "name": "VPN",
    "description": "Your NetworkManager VPN connections in Quick settings: a toggle tile, a list with a one-time sign-in form, and a shield in the bar while one is up.",
    "icon": "icVpn",
    "category": "Network",
    "version": "1.0.3"
  }
];

// Dev mock of the account step's commands (`?mock&step=cloud`; `&backup=none`
// for an account without a backup). Signing in "waits for the browser" for
// a moment, then answers like ewe-cloud does.
export function mockCloud(cmd, args, params) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  switch (cmd) {
    case "cloud_login":
      // &login=wrong: the server refuses the password and points at the browser
      if (params.get("login") === "wrong" && args.password)
        return wait(params.has("still") ? 0 : 600).then(() => ({
          ok: false, error: "unauthorized", browser: true,
          message: "Nextcloud didn't accept that username and password. If your account uses two-step verification or single sign-on, sign in with the browser instead."
        }));
      return wait(params.has("still") ? 0 : 1200).then(() => ({
        ok: true, server: "https://" + String(args.server || "cloud.example.org").replace(/^https?:\/\//, ""),
        user: "dolly", login_name: "dolly", display_name: "Dolly Sheep", email: "dolly@example.org"
      }));
    case "cloud_backup":
      return Promise.resolve(params.get("backup") === "none" ? { exists: false } : {
        exists: true, machine: "emoh", modified: new Date(Date.now() - 5 * 3600e3).toISOString(),
        apps: 24, folders: ["Documents", "Desktop", "Projects"],
        plugins: ["ewe.clipboard", "ewe.dock", "ewe.media", "ewe.screenshot"], scheme: "ewe-dark"
      });
    default:
      return Promise.resolve(null);
  }
}

// ── the rest of the backend, for the mock ──────────────────────────────────
// Query knobs: &net=off|wifi|portal (default: wired, online) · &disks=none|one
// · &tz=unsure|none · &install=done|fail|fail-early (the Install screen runs
// the whole sequence in a few seconds and ends that way; default: it keeps
// running, so the progress can be looked at) · &battery
const handlers = new Map();   // event name → [handler]
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function mockListen(event, handler) {
  if (!handlers.has(event)) handlers.set(event, []);
  handlers.get(event).push(handler);
  return Promise.resolve(() => {
    handlers.set(event, (handlers.get(event) || []).filter((h) => h !== handler));
  });
}
function emit(event, payload) {
  for (const h of handlers.get(event) || []) h({ payload });
}

const NETS = [
  { ssid: "Dolly's Wi-Fi", signal: 82, secured: true, in_use: false },
  { ssid: "Barn 5G", signal: 61, secured: true, in_use: false },
  { ssid: "Cafe Guest", signal: 28, secured: false, in_use: false },
];

// a slice of the zones `timedatectl list-timezones` names (canonical only)
const ZONES = ["Africa/Cairo", "Africa/Johannesburg", "America/Chicago", "America/Los_Angeles", "America/New_York",
  "America/Sao_Paulo", "Asia/Kolkata", "Asia/Tbilisi", "Asia/Tokyo", "Australia/Sydney", "Europe/Berlin",
  "Europe/London", "Europe/Paris", "Europe/Vienna", "Pacific/Auckland", "UTC"];

// what one helper verb says while it runs (a few lines, like the real one)
const LINES = {
  partition: ["wiping /dev/nvme0n1", "GPT: 1G ESP + root", "done"],
  mkfs: ["ESP: vfat", "root: btrfs + @ /@home subvolumes (zstd)", "mounted at /mnt/ewe-install"],
  pacstrap: ["installing the base system (this is the long one)", ":: Synchronizing package databases...",
    "Packages (159) acl-2.4.0-1 archlinux-keyring-20261204-1 attr-2.6.0-1 …", "Total Download Size:   696.94 MiB",
    ":: Retrieving packages...", "(159/159) installing linux-firmware", "base installed, fstab written"],
  layer: ["delegating to ewe-install --layer-only (the field-tested path)", ":: layering the ewe desktop onto the target",
    "Packages (611) 7zip-26.06-1 … ewe-0.57.0beta-1 ewe-mobile-0.3.0beta-1 ewe-safe-0.6.0beta-1 ewe-web-0.2.1beta-1",
    "ok [ewe] repo + ewe package on the target", "ok greeter (greetd → cage → Quickshell greeter) + core services enabled", "done"],
  upgrade: ["updating the installed system (kernel, firmware, the desktop)", " there is nothing to do", "the installed system is current"],
  bootloader: ["systemd-boot", "done"],
};

let failed = false;
export async function mockCall(cmd, args, params) {
  if (cmd.startsWith("cloud_")) return mockCloud(cmd, args, params);
  const net = params.get("net");
  switch (cmd) {
    case "net_status":
      return {
        connectivity: net === "off" ? "none" : net === "portal" ? "portal" : "full",
        wired: !net, wifi_device: params.get("wifi") !== "none", ssid: net === "wifi" ? "Dolly's Wi-Fi" : "",
      };
    case "wifi_list":
      await wait(args?.rescan ? 300 : 0);
      return NETS.map((n, i) => ({ ...n, in_use: net === "wifi" && i === 0 }));
    case "wifi_connect":
      await wait(500);
      if (args.password === "wrongpass") throw new Error("Secrets were required, but not provided.");
      return null;
    case "timezones":
      return ZONES;
    case "suggest_timezone":
      if (params.get("tz") === "none") return { zone: "", confident: false };
      return { zone: "Europe/Berlin", confident: params.get("tz") !== "unsure" };
    case "probe": {
      const d = params.get("disks");
      const disks = d === "none" ? [] : [
        { name: "nvme0n1", path: "/dev/nvme0n1", size: "476.9G", model: "Samsung SSD 980 PRO 500GB", type: "disk", rm: false, tran: "nvme" },
        { name: "sda", path: "/dev/sda", size: "1.8T", model: "", type: "disk", rm: false, tran: "sata" },
      ];
      return { disks: d === "one" ? disks.slice(0, 1) : disks, battery: params.has("battery"), ram_gb: 16 };
    }
    case "run_step": {
      const mode = params.get("install");
      if (!mode) await wait(60000 * 60);                  // keep "running" for the eye
      const lines = LINES[args.step] || [`${args.step} ${args.args.join(" ")}`.trim(), "done"];
      for (const l of lines) {
        emit("install-progress", { phase: args.step, msg: l });
        await wait(40);
      }
      if (args.step === "addons")
        for (const id of String(args.args[0] || "").split(",").filter(Boolean))
          emit("install-progress", { phase: "addons", addon: id, ok: id !== "ewe.slack", msg: id === "ewe.slack" ? "the Slack plugin needs a token first" : `ok add-on ${id}` });
      if (mode === "fail" && args.step === "layer" && !failed) {
        failed = true;
        emit("install-progress", { phase: "layer", msg: "error: failed retrieving file 'ewe-0.57.0beta-1-any.pkg.tar.zst' from github.com : Operation too slow" });
        throw "the ewe layer failed — usually the [ewe] repo or a mirror was unreachable; check the connection and retry";
      }
      return null;
    }
    default:
      return null;
  }
}
