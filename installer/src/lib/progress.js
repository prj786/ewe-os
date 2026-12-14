// The Install screen's words and weights for the helper's verbs. Until 0.19
// it showed the verb itself ("current step: pacstrap", "sethostname") and,
// for an empty line of pacman's output, the raw JSON object
// ({"log":"","phase":"pacstrap"}). Plain data, so tests can run it.

const LABELS = {
  partition: "Preparing the disk",
  mkfs: "Formatting the disk",
  pacstrap: "Installing the base system",
  hibernate: "Making room for hibernation",
  settz: "Setting the time zone",
  setlocale: "Setting the language",
  setkeymap: "Setting the keyboard",
  sethostname: "Naming this computer",
  user: "Creating your login",
  layer: "Installing ewe and its apps",
  upgrade: "Bringing everything up to date",
  language: "Setting up typing and spelling",
  apps: "Installing your apps",
  account: "Signing in to your ewe account",
  addons: "Installing your plugins",
  bootloader: "Making the disk start ewe",
};

// roughly how much of the ten minutes each verb takes (downloads dominate)
const WEIGHTS = { pacstrap: 30, layer: 40, upgrade: 10, apps: 8, language: 3, addons: 3, bootloader: 2, account: 2 };

export function stepLabel(verb) {
  return LABELS[verb] || "Installing";
}

export function stepWeight(verb) {
  return WEIGHTS[verb] || 1;
}

// one progress object → one line of the log, or "" for nothing to show
export function logLine(p) {
  if (!p || typeof p !== "object") return "";
  if (p.warn) return `!! ${p.warn}`;
  const l = typeof p.msg === "string" && p.msg !== "" ? p.msg : typeof p.log === "string" ? p.log : "";
  return l.trim() === "" ? "" : l;
}
