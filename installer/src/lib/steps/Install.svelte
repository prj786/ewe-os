<script>
  // Drives the helper verbs in order, streaming its JSON progress. One verb
  // fails → the run stops and says so; the log is always visible. The disk
  // is only touched after a last connectivity check: pacstrap and the ewe
  // layer download everything, and an erased disk with no network behind it
  // was the first bare-metal failure (2026-09-02). The buttons (Restart, Try
  // again, Back) are the window's footer's, driven by the `run` store.
  import { onMount } from "svelte";
  import { call, listen } from "../backend.js";
  import { choices, run, langData } from "../state.js";
  import { layoutStrings, imePackages } from "../lang.js";
  import { extraRepoApps } from "../firstparty.js";
  import { followTail } from "../follow.js";
  import { stepLabel, stepWeight, logLine } from "../progress.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";

  let log = [];
  let phase = "";
  let seq = [];           // the verbs of this run, in order
  let at = -1;            // the index of the running verb
  let addonsFailed = [];  // [{id, why}] — a plugin that did not install (the OS did)
  let warnings = [];      // a best-effort part (typing, a dictionary, an app) that did not make it

  function push(l) { if (l) log = [...log.slice(-400), l]; }
  function setRun(patch) { run.update((r) => ({ ...r, ...patch })); }

  async function go() {
    setRun({ status: "running", touched: false, error: "", offline: false });
    phase = ""; at = -1; seq = [];
    log = []; addonsFailed = []; warnings = [];
    const un = await listen("install-progress", (e) => {
      const p = e.payload || {};
      // the addons verb reports each plugin once: {"addon": id, "ok": bool}
      if (p.addon && p.ok === false) addonsFailed = [...addonsFailed, { id: p.addon, why: p.msg || "" }];
      // {"warn": "…"}: the language/apps verbs' plain-words note for the Done screen
      if (p.warn) warnings = [...warnings, String(p.warn)];
      // an empty line of pacman's output is nothing to show (0.18 printed
      // the whole JSON object for it)
      push(logLine(p));
    });
    try {
      let net = { connectivity: "unknown" };
      try { net = await call("net_status"); } catch {}
      if (net.connectivity !== "full") {
        $choices.online = false;
        setRun({ offline: true });
        throw new Error("This computer lost its internet connection. Connect again on the Network step; nothing was written to the disk.");
      }
      const c = $choices;
      const erase = `ERASE=${c.disk.path}`;
      // language first (0.17): the keyboards as Hyprland's parallel lists, the
      // input method's packages from ewe-ime's catalogue, the dictionary's
      const [layouts, variants] = layoutStrings(c.layouts);
      const langPkgs = [...imePackages(c.ime, $langData.ime), ...(c.dict ? [c.dict.package] : [])];
      // plain English on a US keyboard needs none of it: the verb is skipped
      const language = c.ime.length || c.dict || layouts !== "us" || variants !== "";
      // ewe's own apps come with the layer (ewe-install's EWE_PACKAGES): never asked for again here
      const repoApps = extraRepoApps(c.apps).map((a) => a.pkg);
      const laterApps = c.apps.filter((a) => a.source !== "repo").map((a) => `${a.source}:${a.pkg}`);
      const apps = repoApps.length || laterApps.length;
      seq = [
        ["partition", [c.disk.path, c.fs, erase], null],
        ["mkfs", [c.disk.path, c.fs, erase], null],
        ["pacstrap", [], null],
        ...(c.hibernate ? [["hibernate", [c.fs], null]] : []),
        ["settz", [c.timezone], null],
        // the locale + en_US.UTF-8 + the formats' locale, LANG and LC_* in
        // /etc/locale.conf; the console and X11 keymap from the keyboards
        ["setlocale", [c.locale, c.formats || c.locale], null],
        ["setkeymap", [layouts, variants], null],
        ["sethostname", [c.hostname], null],
        ["user", [c.realName, c.username], c.password],
        // the ewe package, and ewe Safe and ewe Mobile beside it (0.19)
        ["layer", [], null],
        // a full -Syu in the target so first boot owes nothing; before
        // bootloader, which reads the final kernel + microcode
        ["upgrade", [], null],
        // the input method + the spelling dictionary (one pacman run), and
        // [desktop.input] / [desktop.ime] / [desktop.language] through
        // ewe-conf as the new user — before the account, whose restore (when
        // asked for) brings that computer's settings over these
        ...(language ? [["language", [c.username, layouts, variants, c.ime.join(","), c.dict?.name || "", langPkgs.join(",")], null]] : []),
        // apps for day one: repo apps now; AUR / AppImage picks (and any repo
        // app that could not be installed) go to Komble's picks file
        ...(apps ? [["apps", [c.username, repoApps.join(","), ...laterApps], null]] : []),
        // the ewe account: the app password into the new login keyring and,
        // when the account has a backup and the user kept "bring it back",
        // the account's ewe.conf in place of the fresh one — before the
        // plugins, which then record themselves in the restored file
        ...(c.account ? [["account", [c.username, c.account.backup?.exists && c.account.restore ? "yes" : "no"], c.password]] : []),
        // the picked plugins, for the new account, each one best-effort:
        // the helper logs a failure and goes on — a plugin can never fail
        // the OS install (they are one click away in Komble afterwards)
        ...(c.addons.length ? [["addons", [c.addons.join(",")], null]] : []),
        ["bootloader", [], null],
      ];
      for (const [i, [stepName, args, secret]] of seq.entries()) {
        at = i;
        phase = stepName;
        setRun({ touched: true });
        await call("run_step", { step: stepName, args, secret });
      }
      at = seq.length;
      phase = "done";
      setRun({ status: "done" });
    } catch (e) {
      let msg = e instanceof Error ? e.message : String(e);
      msg = msg.charAt(0).toUpperCase() + msg.slice(1);   // the helper writes its sentences in lowercase
      if (!$run.offline) push(`!! ${msg}`);
      setRun({ status: "failed", error: msg });
    }
    un();
  }

  function reboot() {
    call("run_step", { step: "reboot", args: [], secret: null }).catch(() => {});
  }

  onMount(() => {
    setRun({ retry: go, reboot });
    go();
  });

  // progress by weight: the base system and the ewe layer are most of the
  // ten minutes, a timezone is a moment
  $: total = seq.reduce((n, [s]) => n + stepWeight(s), 0) || 1;
  $: doneWeight = seq.slice(0, Math.max(0, at)).reduce((n, [s]) => n + stepWeight(s), 0);
  $: pct = $run.status === "done" ? 100 : Math.min(99, Math.round((100 * doneWeight) / total));
</script>

<div class="page page--wide">
  <header class="page__head">
    <h1 class="page__title">
      {$run.status === "done" ? "ewe is installed" : $run.status === "failed" ? ($run.offline ? "No internet connection" : "The install stopped") : "Installing ewe"}
    </h1>
    <p class="page__desc">
      {#if $run.status === "done"}
        {$choices.account ? "Restart, then sign in: your account is already there and your folders come down by themselves." : "Restart, then sign in with the password you chose."}
      {:else if $run.status === "failed"}
        {$run.touched ? "Something went wrong on the way. The details are below." : "Nothing was written to the disk."}
      {:else}
        This takes about ten minutes, most of it downloading. You can keep using the live desktop meanwhile.
      {/if}
    </p>
  </header>

  {#if $run.status === "failed"}
    <div class="ewe-alert ewe-alert--danger" role="alert">
      <Icon cp={G.alert} />
      <div class="ewe-alert__body"><span class="ewe-alert__desc">{$run.error}</span></div>
    </div>
  {:else}
    <div class="ewe-progress ewe-progress--lg {$run.status === 'done' ? 'ewe-progress--success' : ''}">
      <div class="ewe-progress__head">
        <span class="ewe-progress__label">
          {$run.status === "done" ? "Done" : at < 0 ? "Checking the connection" : `${stepLabel(phase)}`}
        </span>
        <span class="ewe-progress__value">{at >= 0 && seq.length ? `${Math.min(at + 1, seq.length)} of ${seq.length}` : ""}</span>
      </div>
      <div class="ewe-progress__track"><div class="ewe-progress__fill" style="--value: {pct}%"></div></div>
    </div>
  {/if}

  {#if $run.status === "done" && (warnings.length || addonsFailed.length)}
    <div class="ewe-alert ewe-alert--warning" role="status">
      <Icon cp={G.warning} />
      <div class="ewe-alert__body">
        <span class="ewe-alert__title">ewe is installed; a few extras did not make it</span>
        {#each warnings as w}<span class="ewe-alert__desc">{w}</span>{/each}
        {#if addonsFailed.length}
          <span class="ewe-alert__desc">
            {addonsFailed.length === 1 ? "One plugin could not be installed" : `${addonsFailed.length} plugins could not be installed`}
            ({addonsFailed.map((a) => a.id).join(", ")}). Add {addonsFailed.length === 1 ? "it" : "them"} later in Komble → Plugins.
          </span>
        {/if}
      </div>
    </div>
  {/if}

  <div class="group">
    <h2 class="ewe-section__title ewe-section__title--overline">What is happening</h2>
    <!-- the log follows its last line, like a terminal (lib/follow.js) -->
    <div use:followTail class="log" role="log" aria-live="polite">
      {#each log as l}<div>{l}</div>{/each}
      {#if !log.length}<div class="dim">{$run.status === "failed" ? "Nothing ran." : "Starting…"}</div>{/if}
    </div>
  </div>
</div>

<style>
  .log {
    box-sizing: border-box;
    height: calc(9 * var(--control-md));
    overflow-y: auto;
    padding: var(--space-s) calc(var(--space-s) + var(--space-xs));
    background: var(--surface-sunken);
    border: var(--border-width-1) solid var(--border-subtle);
    border-radius: var(--primary);
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    line-height: var(--line-height-s);
    color: var(--text-secondary);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    user-select: text;
  }
  .dim {
    color: var(--text-muted);
  }
</style>
