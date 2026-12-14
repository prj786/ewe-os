<script>
  // Every choice in plain words, before anything is touched. The Install
  // button is the footer's (App.svelte): always in sight, in the danger
  // colour, naming the disk — it used to sit below this page's fold, under
  // a footer that offered only Back.
  import { choices, addonsCatalog, langData } from "../state.js";
  import { groupLanguages, regionLabel, localeLabel, enginesFor } from "../lang.js";
  import { includedNames, extraRepoApps } from "../firstparty.js";
  import { diskSize, diskTitle } from "../disks.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";

  $: c = $choices;
  $: rows = $langData.rows || [];
  $: lang = groupLanguages(rows.filter((r) => r.lang === c.langCode))[0] || null;
  $: locRow = rows.find((r) => r.locale === c.locale) || null;
  $: fmtRow = rows.find((r) => r.locale === c.formats) || null;
  $: engine = (($langData.ime || []).find((e) => e.id === c.ime[0])) || null;
  $: hasEngines = enginesFor(c.langCode, $langData.ime).length > 0;
  $: repoApps = extraRepoApps(c.apps).map((a) => a.name);
  $: laterApps = c.apps.filter((a) => a.source !== "repo").map((a) => a.name);
  // the picked plugins by name, in the catalogue's order (ids only if the
  // catalogue vanished — it cannot, but the Summary must never show nothing)
  $: addonNames = c.addons.map((id) => ($addonsCatalog || []).find((a) => a.id === id)?.name || id);
</script>

<div class="page">
  <header class="page__head">
    <h1 class="page__title">Summary</h1>
    <p class="page__desc">Read it once. This is the moment before anything is touched.</p>
  </header>

  <div class="ewe-alert ewe-alert--danger" role="note">
    <Icon cp={G.warning} />
    <div class="ewe-alert__body">
      <span class="ewe-alert__title">{c.disk ? `${diskTitle(c.disk)} (${c.disk.path}, ${diskSize(c.disk.size)}) will be erased` : "No disk is chosen"}</span>
      <span class="ewe-alert__desc">Everything on it is replaced by ewe.</span>
    </div>
  </div>

  <dl class="ewe-kv ewe-list sum">
    <dt>Language</dt>
    <dd>{#if lang}<span lang={lang.lang}>{lang.native}</span>{lang.native !== lang.english ? ` — ${lang.english}` : ""}{locRow && regionLabel(locRow) ? ` (${regionLabel(locRow)})` : ""}{:else}{c.locale}{/if}</dd>

    <dt>Keyboard</dt>
    <dd>{c.layouts.map((k) => k.n).join(", ")}{c.layouts.length > 1 ? " — Super+Space switches" : ""}</dd>

    <dt>Time & place</dt>
    <dd>{(c.timezone || "").replaceAll("_", " ")} · formats: {fmtRow ? localeLabel(fmtRow) : c.formats}</dd>

    <dt>Spell checking</dt>
    <dd>{c.dict && locRow ? `${localeLabel(rows.find((r) => r.locale.startsWith(c.dict.name + ".")) || locRow)}, and English` : "English"}</dd>

    {#if hasEngines}
      <dt>Typing</dt>
      <dd>{engine ? `${engine.native || engine.language} — ${engine.method}, Ctrl+Space turns it on` : "only what the keyboard shows"}</dd>
    {/if}

    <dt>Your login</dt>
    <dd>{c.realName ? `${c.realName} (${c.username})` : c.username} on “{c.hostname}”</dd>

    <dt>ewe account</dt>
    <dd>
      {#if c.account}
        {c.account.name || c.account.login} on {String(c.account.server).replace(/^https?:\/\//, "")}{c.account.backup?.exists && c.account.restore ? ` — brings back everything from “${c.account.backup.machine || "your other computer"}”` : " — signed in"}
      {:else}
        not signed in — sign in from the desktop any time
      {/if}
    </dd>

    <dt>ewe's apps</dt>
    <dd>{includedNames()}</dd>

    {#if $addonsCatalog !== null && $addonsCatalog.length > 0}
      <dt>Plugins</dt>
      <dd>{addonNames.length ? addonNames.join(", ") : "none — add them later in Komble → Plugins"}</dd>
    {/if}

    <dt>More apps</dt>
    <dd>
      {#if repoApps.length === 0 && laterApps.length === 0}none — Komble has them any time{:else}
        {repoApps.join(", ")}{repoApps.length && laterApps.length ? "; " : ""}{laterApps.length ? `${laterApps.join(", ")} waiting in Komble after sign-in` : ""}
      {/if}
    </dd>
  </dl>

  <div class="group">
    <h2 class="ewe-section__title ewe-section__title--overline">Decided by ewe</h2>
    <dl class="ewe-kv ewe-list sum quiet">
      <dt>Filesystem</dt><dd>btrfs, compressed, ready for snapshots</dd>
      <dt>Boot loader</dt><dd>systemd-boot</dd>
      <dt>Hibernation</dt><dd>{c.hibernate ? "on (this computer has a battery)" : "off (no battery)"}</dd>
      <dt>Drivers</dt><dd>matched to this hardware</dd>
      <dt>Updates</dt><dd>one command, signed, everything included</dd>
    </dl>
  </div>
</div>

<style>
  .quiet {
    background: transparent;
  }
  .quiet > dd {
    color: var(--text-secondary);
  }
</style>
