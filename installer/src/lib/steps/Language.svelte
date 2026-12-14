<script>
  // Language first (ewe-os 0.17) — the installer's first screen. A searchable
  // list of languages in their own words ("ქართული — Georgian"); picking one
  // fills in everything that follows from it: the region (the locale), the
  // keyboard (next screen), the formats (Time & place), a spelling
  // dictionary when Arch has one, and for Chinese, Japanese, Korean,
  // Vietnamese and the Indic languages an input method. All changeable.
  import { onMount, tick } from "svelte";
  import { choices, langData } from "../state.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";
  import {
    groupLanguages, searchLanguages, regionLabel, regionNative, suggestLayouts, enginesFor,
  } from "../lang.js";

  let query = "";
  let listEl;

  $: groups = groupLanguages($langData.rows || []);
  $: hits = searchLanguages(groups, query);
  $: current = groups.find((g) => g.lang === $choices.langCode) || null;
  $: row = current?.rows.find((r) => r.locale === $choices.locale) || current?.def || null;
  $: engines = row ? enginesFor(row.lang, $langData.ime) : [];
  $: typing = $choices.ime.length > 0;

  // picking a language (or one of its regions) re-suggests everything below
  function pickLocale(r) {
    const newLang = $choices.langCode !== r.lang;
    $choices.langCode = r.lang;
    $choices.locale = r.locale;
    $choices.formats = r.locale;
    $choices.dict = r.dict && r.dict.name !== "en_US" ? r.dict : null;
    if (newLang) {
      const e = enginesFor(r.lang, $langData.ime);
      $choices.ime = e.length ? [e[0].id] : [];
      $choices.layoutsTouched = false;
    }
    if (!$choices.layoutsTouched) $choices.layouts = suggestLayouts(r, $langData.kbdb, $choices.ime.length > 0);
  }

  function pick(h) {
    pickLocale(h.row || h.g.def);
  }

  function setTyping(on, id = engines[0]?.id) {
    $choices.ime = on && id ? [id] : [];
    if (row && !$choices.layoutsTouched) $choices.layouts = suggestLayouts(row, $langData.kbdb, on);
  }

  function onKey(e) {
    if (e.key === "Enter" && hits.length) { pick(hits[0]); query = ""; }
  }

  // the picked language in view (the list arriving, a return to this screen,
  // a pick made elsewhere) — only scrolled when it is out of sight
  async function reveal() {
    await tick();
    const el = listEl?.querySelector("[aria-selected='true']");
    if (!el || !listEl) return;
    const top = el.offsetTop, bottom = top + el.offsetHeight;
    if (top < listEl.scrollTop || bottom > listEl.scrollTop + listEl.clientHeight)
      listEl.scrollTop = top - listEl.clientHeight / 2 + el.offsetHeight / 2;
  }
  onMount(reveal);
  $: if ($langData.rows && $choices.langCode && !query) reveal();
</script>

<div class="page">
  <header class="page__head">
    <h1 class="page__title">Welcome to ewe</h1>
    <p class="page__desc">Choose your language. The keyboard, the formats and the rest follow from it, and you can change each one.</p>
  </header>

  <div class="group">
    <label class="ewe-input ewe-input--lg">
      <Icon cp={G.search} />
      <input placeholder="Search: English, Deutsch, 日本語, ქართული…" bind:value={query} onkeydown={onKey}
             aria-label="Search languages" />
    </label>

    <div class="ewe-list langlist" role="listbox" aria-label="Languages" bind:this={listEl}>
      {#if $langData.rows === null}
        <div class="ewe-row"><span class="ewe-row__text"><span class="ewe-row__title text-dim">Reading the languages…</span></span></div>
      {:else if hits.length === 0}
        <div class="ewe-row"><span class="ewe-row__text"><span class="ewe-row__title text-dim">No language matches “{query}”.</span></span></div>
      {/if}
      {#each hits as h (h.g.lang)}
        {@const sel = h.g.lang === $choices.langCode}
        <button class="ewe-row ewe-row--interactive {sel ? 'is-selected' : ''}" role="option" aria-selected={sel} onclick={() => pick(h)}>
          <span class="ewe-row__text">
            <span class="ewe-row__title"><span class="native" lang={h.g.lang}>{h.g.native}</span>{#if h.g.native !== h.g.english}<span class="text-dim">{` — ${h.g.english}`}</span>{/if}</span>
          </span>
          <span class="ewe-row__trail">
            {#if h.row}<span>{regionLabel(h.row)}</span>{/if}
            {#if sel}<Icon cp={G.check} cls="text-accent-text" />{/if}
          </span>
        </button>
      {/each}
    </div>
  </div>

  {#if current && row}
    <dl class="ewe-kv ewe-list settings">
      <dt>Region</dt>
      <dd>
        {#if current.rows.length > 1}
          <span class="select-wrap grow">
            <select class="ewe-input" value={row.locale} aria-label="Region"
                    onchange={(e) => pickLocale(current.rows.find((r) => r.locale === e.currentTarget.value))}>
              {#each current.rows as r (r.locale)}
                {@const nat = regionNative(r)}
                <option value={r.locale}>{regionLabel(r) || r.locale}{nat && nat !== regionLabel(r) ? ` (${nat})` : ""}</option>
              {/each}
            </select>
            <Icon cp={G.chevronDown} />
          </span>
        {:else}
          {regionLabel(row) || row.locale}
        {/if}
      </dd>

      <dt>Spell checking</dt>
      <dd>
        {#if row.dict && row.dict.name !== "en_US"}
          <button class="ewe-check {$choices.dict !== null ? 'is-checked' : ''}" role="checkbox" aria-checked={$choices.dict !== null}
                  onclick={() => ($choices.dict = $choices.dict ? null : row.dict)}>
            <span class="ewe-check__box">{#if $choices.dict !== null}<Icon cp={G.check} size="xs" />{/if}</span>
            <span class="ewe-check__label">Check spelling in {current.native}, and in English</span>
          </button>
        {:else if row.lang === "en"}
          <span>English spell checking comes with ewe.</span>
        {:else if row.dict_aur}
          <span class="stack"><span>Arch has no {current.english} dictionary of its own, so ewe checks English.</span>
          <span class="note">You can add the {current.english} one later in ewe Settings → Language.</span></span>
        {:else}
          <span>There is no {current.english} dictionary for Arch, so ewe checks English.</span>
        {/if}
      </dd>

      {#if engines.length}
        <dt>Typing</dt>
        <dd>
          <span class="stack">
            <button class="ewe-check {typing ? 'is-checked' : ''}" role="checkbox" aria-checked={typing}
                    onclick={() => setTyping(!typing)}>
              <span class="ewe-check__box">{#if typing}<Icon cp={G.check} size="xs" />{/if}</span>
              <span class="ewe-check__label">Type in <span lang={row.lang}>{engines[0].native || current.native}</span></span>
            </button>
            {#if typing && engines.length > 1}
              <span class="select-wrap">
                <select class="ewe-input" value={$choices.ime[0]} aria-label="How to type"
                        onchange={(e) => setTyping(true, e.currentTarget.value)}>
                  {#each engines as en (en.id)}<option value={en.id}>{en.method}</option>{/each}
                </select>
                <Icon cp={G.chevronDown} />
              </span>
            {/if}
            <span class="note">
              {#if typing}
                {engines.find((x) => x.id === $choices.ime[0])?.method || ""} — Ctrl+Space turns it on and off.
              {:else}
                Only what the keyboard shows. ewe Settings → Keyboard and mouse can turn it on later.
              {/if}
            </span>
          </span>
        </dd>
      {/if}
    </dl>
    <p class="note">The keyboard and the formats come next, already filled in. ewe's own screens are in English for now; apps and the system use your language.</p>
  {/if}
</div>

<style>
  /* the list grows with the window: five rows in the smallest one, up to a
     dozen on a big screen (it was five rows at any size, under empty space) */
  .langlist {
    position: relative; /* the rows' offsetTop, which reveal() scrolls by, is measured from here */
    max-height: max(calc(5 * var(--control-lg) + 6 * var(--space-xs)), min(42vh, calc(12 * var(--control-lg))));
    overflow-y: auto;
  }
  .native {
    color: var(--text-primary);
  }
  .settings {
    align-items: center;
  }
  .settings > dt,
  .settings > dd {
    min-height: var(--control-lg);
    box-sizing: border-box;
  }
  .settings > dt {
    display: flex;
    align-items: center;
    align-self: stretch;
  }
  .grow {
    flex: 1;
  }
  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-xs);
    min-width: 0;
    flex: 1;
  }
</style>
