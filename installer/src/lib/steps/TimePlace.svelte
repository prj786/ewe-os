<script>
  // Auto-detected, never silently trusted: the suggestion is SHOWN and the
  // user confirms or corrects it (a roaming hotspot once moved a machine to
  // London — the desktop dispatcher and this screen share the same rule).
  import { onMount } from "svelte";
  import { call } from "../backend.js";
  import { choices, langData } from "../state.js";
  import { localeLabel, formatExample } from "../lang.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";

  let zones = [], note = "", loading = true;
  // Formats (dates, times, numbers, money, measurement, paper) — LC_TIME &
  // co. in /etc/locale.conf, filled in from the language and changeable, the
  // same choice as ewe Settings → Time and place → Formats
  $: formatRows = ($langData.rows || [])
    .map((r) => ({ locale: r.locale, label: localeLabel(r) || r.locale }))
    .sort((a, b) => a.label.localeCompare(b.label, "en"));
  $: example = formatExample($choices.formats);
  // a zone the list does not hold (a suggestion by an older name) still shows
  $: zoneRows = $choices.timezone && !zones.includes($choices.timezone) ? [$choices.timezone, ...zones] : zones;

  onMount(async () => {
    try { zones = (await call("timezones")) || []; } catch { zones = []; }
    if (!$choices.timezone && !$choices.online) {
      note = "You are offline, so pick your time zone from the list.";
    } else if (!$choices.timezone) {
      try {
        const s = await call("suggest_timezone");
        if (s?.zone) {
          $choices.timezone = s.zone;
          $choices.tzConfident = !!s.confident;
          $choices.tzConfirmed = false;
          note = s.confident ? "Found from your network. Change it if it is wrong."
                             : "A best guess: the two location services disagreed. Check it, then use it or pick another.";
        } else {
          note = "Your time zone could not be found from the network. Pick it from the list.";
        }
      } catch {
        note = "Your time zone could not be found from the network. Pick it from the list.";
      }
    }
    loading = false;
  });
</script>

<div class="page">
  <header class="page__head">
    <h1 class="page__title">Time & place</h1>
    <p class="page__desc">Your time zone, and how dates, times and numbers look.</p>
  </header>

  <div class="ewe-field">
    <label class="ewe-field__label" for="tz">Time zone</label>
    <div class="row">
      <span class="select-wrap grow">
        <select id="tz" class="ewe-input ewe-input--lg" bind:value={$choices.timezone} onchange={() => ($choices.tzConfirmed = true)}>
          <option value="" disabled>{loading ? "Looking it up…" : "Choose…"}</option>
          {#each zoneRows as z (z)}<option value={z}>{z.replaceAll("_", " ")}</option>{/each}
        </select>
        <Icon cp={G.chevronDown} />
      </span>
      {#if $choices.timezone && !$choices.tzConfident && !$choices.tzConfirmed}
        <!-- the guess is usually right, but a disagreeing guess is never accepted silently -->
        <button class="ewe-btn ewe-btn--primary ewe-btn--lg" onclick={() => ($choices.tzConfirmed = true)}>Use this zone</button>
      {/if}
    </div>
    {#if note}<span class="ewe-field__helper">{note}</span>{/if}
  </div>

  <div class="ewe-field">
    <label class="ewe-field__label" for="fmt">Formats</label>
    <span class="select-wrap">
      <select id="fmt" class="ewe-input ewe-input--lg" bind:value={$choices.formats}>
        {#if !formatRows.some((r) => r.locale === $choices.formats)}<option value={$choices.formats}>{$choices.formats}</option>{/if}
        {#each formatRows as r (r.locale)}<option value={r.locale}>{r.label}</option>{/each}
      </select>
      <Icon cp={G.chevronDown} />
    </span>
    <span class="ewe-field__helper">
      {example ? `For example ${example}. ` : ""}Dates, times, numbers, money and measurements. The language itself is on the first screen.
    </span>
  </div>
</div>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: var(--space-s);
  }
  .grow {
    flex: 1;
  }
</style>
