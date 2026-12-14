<script>
  // ewe-installer — one decision per screen (RFC-003). The rail on the left
  // is orientation and the way back: any step already reached is one click
  // away. The footer is the only way forward, and nothing installs until the
  // Summary's explicit button. The window is ewe Settings' shape: a rail on
  // surface-base, the step on one raised pane, every value a design token.
  import { onMount } from "svelte";
  import { call, params, isMock, inTauri, quit } from "./lib/backend.js";
  import { choices, step, reached, run, visibleSteps, addonsCatalog, langData, indexOf } from "./lib/state.js";
  import { layoutStrings, suggestLayouts, enginesFor } from "./lib/lang.js";
  import { curatedCategories } from "./lib/curated.js";
  import { usernameProblem, hostnameProblem, passwordProblem } from "./lib/validate.js";
  import Icon from "./lib/Icon.svelte";
  import { G } from "./lib/glyphs.js";
  import mark from "./assets/ewe-mark-bold.svg?raw";
  import Language from "./lib/steps/Language.svelte";
  import Keyboard from "./lib/steps/Keyboard.svelte";
  import Apps from "./lib/steps/Apps.svelte";
  import Network from "./lib/steps/Network.svelte";
  import TimePlace from "./lib/steps/TimePlace.svelte";
  import Disk from "./lib/steps/Disk.svelte";
  import User from "./lib/steps/User.svelte";
  import Cloud from "./lib/steps/Cloud.svelte";
  import Addons from "./lib/steps/Addons.svelte";
  import Summary from "./lib/steps/Summary.svelte";
  import Install from "./lib/steps/Install.svelte";

  const COMPONENTS = { language: Language, keyboard: Keyboard, network: Network, timeplace: TimePlace, disk: Disk,
                       user: User, cloud: Cloud, addons: Addons, apps: Apps, summary: Summary, install: Install };

  // The first-party plugin catalogue is read once, from the live payload —
  // an older ewe on the ISO has none, and then the Plugins step simply is
  // not there. Outside Tauri (`npm run dev` in a browser) `?mock` serves the
  // fixtures and `?step=<key>` opens a screen directly — the screenshot recipe.
  onMount(async () => {
    loadLanguages();
    try {
      const r = isMock ? (await import("./lib/mock.js")).MOCK_ADDONS : await call("addons");
      addonsCatalog.set(Array.isArray(r) ? r : []);
    } catch {
      addonsCatalog.set([]);
    }
    if (isMock) {
      if (params.has("pick")) $choices.addons = params.get("pick").split(",").filter(Boolean);
      if (params.has("user")) {
        $choices.realName = "Dolly Sheep"; $choices.username = "dolly"; $choices.password = $choices.password2 = "baa!";
      }
      if (params.get("step") === "summary" || params.get("step") === "install") {
        $choices.disk = { path: "/dev/nvme0n1", size: "476.9G", model: "Samsung SSD 980 PRO 500GB" };
        $choices.timezone = "Europe/Berlin"; $choices.tzConfident = true; $choices.online = params.get("net") !== "off";
        $choices.realName = "Dolly Sheep"; $choices.username = "dolly"; $choices.password = $choices.password2 = "baa!";
        $choices.hibernate = params.has("battery");
      }
      if (params.has("step")) {
        const i = Math.max(0, $visibleSteps.findIndex((s) => s.key === params.get("step")));
        step.set(i);
        reached.set(i);
      }
    }
  });

  // The Language and Keyboard screens' data, read once from the live system
  // (in a plain browser with ?mock: a small fixture). Each part on its own —
  // a missing one leaves its suggestions out, never the screen.
  async function loadLanguages() {
    const get = async (cmd) => {
      if (isMock) {
        const m = await import("./lib/mock-lang.js");
        return { languages: m.MOCK_LANGUAGES, keyboard_db: m.MOCK_KBDB, ime_catalog: m.MOCK_IME }[cmd];
      }
      try { const r = await call(cmd); return Array.isArray(r) ? r : []; } catch { return []; }
    };
    const [rows, kbdb, ime] = await Promise.all([get("languages"), get("keyboard_db"), get("ime_catalog")]);
    langData.set({ rows, kbdb, ime });
    if (isMock && params.has("lang")) {
      // mock: ?lang=ka_GE.UTF-8 pre-picks a language the way the screen would
      const r = rows.find((x) => x.locale === params.get("lang"));
      if (r) {
        const e = enginesFor(r.lang, ime);
        $choices.langCode = r.lang; $choices.locale = r.locale; $choices.formats = r.locale;
        $choices.dict = r.dict && r.dict.name !== "en_US" ? r.dict : null;
        $choices.ime = e.length ? [e[0].id] : [];
        $choices.layouts = suggestLayouts(r, kbdb, $choices.ime.length > 0);
      }
    }
    if (isMock && params.has("apps")) {
      const all = curatedCategories.flatMap((c) => c.apps);
      $choices.apps = params.get("apps").split(",").map((p) => all.find((a) => a.pkg === p)).filter(Boolean)
        .map((a) => ({ pkg: a.pkg, name: a.name, source: a.source }));
    }
  }

  // The chosen keyboards, live in this session from the moment they are
  // chosen: the try-it field tests them, and the password on "Your login" is
  // typed the way the new computer's login screen will read it.
  let appliedLayouts = "";
  $: {
    const [l, v] = layoutStrings($choices.layouts);
    const key = `${l}|${v}`;
    if (l && key !== appliedLayouts && inTauri) {
      appliedLayouts = key;
      call("try_layouts", { layouts: l, variants: v }).catch(() => {});
    }
  }

  // every step's gate: can the user go past it?
  $: c = $choices;
  $: gate = {
    language: true,      // a language is always picked (English to start with)
    keyboard: c.layouts.length > 0,
    network: c.online,   // the install downloads everything — no network, no erase
    timeplace: c.timezone !== "" && (c.tzConfident || c.tzConfirmed),
    disk: c.disk !== null,
    // the helper's own rules, checked here: a name it refuses used to stop
    // the install after the disk was already erased
    user: !usernameProblem(c.username) && !passwordProblem(c.password, c.password2) && !hostnameProblem(c.hostname),
    cloud: !c.signingIn,  // signed in or skipped — both are fine; not while the browser step waits
    addons: true,        // nothing picked is a fine answer
    apps: true,          // the same
    summary: true,
    install: false,      // Install is terminal
  };
  $: steps = $visibleSteps;
  $: current = steps[$step] || steps[0];
  $: canNext = gate[current.key];
  $: installing = current.key === "install";
  $: busy = installing && ($run.status === "running" || $run.status === "done");
  $: if ($step > $reached) reached.set($step);

  // a step on the rail can be opened when it was reached before and every
  // step in front of it still holds (back to Network after a lost connection,
  // then straight on to the Summary again)
  function open(i) {
    return !busy && i !== $step && steps[i].key !== "install" && i <= $reached
      && steps.slice(0, i).every((s) => gate[s.key]);
  }
  function go(i) {
    if (open(i)) step.set(i);
  }
  function next() {
    if (canNext) step.update((n) => n + 1);
  }
  const back = () => step.update((n) => Math.max(0, n - 1));

  // One scrolling pane for every step: a new step starts at its top (the
  // Apps screen opened halfway down after the Plugins list had been
  // scrolled — 0.19 QEMU pass)
  let scroller;
  let shownKey = "";
  $: if (scroller && current.key !== shownKey) {
    shownKey = current.key;
    scroller.scrollTop = 0;
  }
  const diskName = (d) => d?.path || "the disk";
</script>

<div class="shell">
  <!-- rail — ewe Settings' side navigation: the mark, Lucide glyphs, the
       accent's subtle fill on the current step, a check on an answered one -->
  <nav class="ewe-sidenav" aria-label="Steps">
    <div class="ewe-sidenav__brand">
      <span class="ewe-sidenav__logo ewe-icon ewe-icon--xl" aria-hidden="true">{@html mark}</span>
      <span class="ewe-sidenav__name">Install ewe</span>
    </div>
    <div class="ewe-sidenav__group">
      {#each steps as s, i (s.key)}
        {@const done = i < $reached || (i < $step) || (installing && $run.status === "done" && i <= $step)}
        <button class="ewe-navitem {i === $step ? 'is-selected' : ''} {done && i !== $step ? 'is-done' : ''} {!open(i) && i !== $step ? 'is-disabled' : ''}"
                aria-current={i === $step ? "step" : undefined} disabled={!open(i) && i !== $step}
                title={s.label} onclick={() => go(i)}>
          <Icon cp={done && i !== $step ? G.check : s.icon} />
          <span class="ewe-navitem__label">{s.label}</span>
        </button>
      {/each}
    </div>
    <div class="ewe-sidenav__foot">
      {#if !installing}
        <button class="ewe-navitem" title="Quit the installer" onclick={quit}>
          <Icon cp={G.close} />
          <span class="ewe-navitem__label">Quit</span>
        </button>
      {/if}
      <p class="note">Beta. Every choice is shown again before anything touches a disk.</p>
    </div>
  </nav>

  <!-- the step, on one raised pane; the footer is the way forward -->
  <main class="pane">
    <div class="pane__scroll" bind:this={scroller}>
      <svelte:component this={COMPONENTS[current.key]} />
    </div>
    <div class="foot">
      <div class="foot__row">
        {#if !installing}
          <button class="ewe-btn ewe-btn--secondary ewe-btn--lg" disabled={$step === 0} onclick={back}>Back</button>
          {#if current.key === "summary"}
            <span class="foot__hint">Nothing has been changed yet.</span>
            <!-- the one destructive button: danger, and it names the disk -->
            <button class="ewe-btn ewe-btn--danger ewe-btn--lg" onclick={next}>Erase {diskName(c.disk)} and install ewe</button>
          {:else}
            <span class="foot__hint">{steps[$step + 1] ? `Next: ${steps[$step + 1].label}` : ""}</span>
            <button class="ewe-btn ewe-btn--primary ewe-btn--lg" disabled={!canNext} onclick={next}>Next</button>
          {/if}
        {:else if $run.status === "running"}
          <span class="foot__hint">Keep the computer on and plugged in. This takes about ten minutes.</span>
        {:else if $run.status === "done"}
          <span class="foot__hint">Remove the USB stick when the screen goes dark.</span>
          <button class="ewe-btn ewe-btn--primary ewe-btn--lg" onclick={() => $run.reboot?.()}>Restart now</button>
        {:else if $run.status === "failed"}
          <button class="ewe-btn ewe-btn--secondary ewe-btn--lg"
                  onclick={() => step.set(indexOf(steps, $run.offline ? "network" : "summary"))}>
            {$run.offline ? "Back to Network" : "Back to the summary"}
          </button>
          <span class="foot__hint">{$run.touched ? `Trying again starts over: ${diskName(c.disk)} is erased again.` : "Nothing was erased."}</span>
          <button class="ewe-btn ewe-btn--primary ewe-btn--lg" onclick={() => $run.retry?.()}>Try again</button>
        {/if}
      </div>
    </div>
  </main>
</div>
