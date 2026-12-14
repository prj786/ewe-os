<script>
  // Plugins — every first-party plugin the ewe payload carries, NONE of them
  // pre-checked (ewe 0.25: they are opt-in; the same list and words as the
  // desktop's Welcome screen; the code keeps the old "addons" names). The
  // catalogue comes from the live ISO's own payload (App.svelte → `addons`);
  // picking here only records ids — they are installed for the new account
  // at the end of the run, each one best-effort, so a failing plugin can
  // never fail the OS install.
  import { choices, addonsCatalog } from "../state.js";
  import { glyphFor, groupAddons, DOCK_ID, DOCK_HINT } from "../addons.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";

  $: groups = groupAddons($addonsCatalog || []);
  $: picked = new Set($choices.addons);

  function toggle(id) {
    const s = new Set($choices.addons);
    if (s.has(id)) s.delete(id); else s.add(id);
    // keep the catalogue's order, so the Summary reads the same way as this list
    $choices.addons = ($addonsCatalog || []).map((a) => a.id).filter((x) => s.has(x));
  }
</script>

<div class="page">
  <header class="page__head">
    <h1 class="page__title">Plugins</h1>
    <p class="page__desc">
      {#if $choices.fromAccount.length}
        The plugins you had on “{$choices.account?.backup?.machine || "your other computer"}” are already picked. Turn on any
        others you want, or turn one off; the rest is one click away in Komble → Plugins.
      {:else}
        Extras that ship with ewe: the dock, music, Places, your phone, mail, Cast to TV and more. None is turned on until
        you pick it. Choose what you want now; the rest is one click away in Komble → Plugins.
      {/if}
    </p>
  </header>

  {#each groups as g (g.category)}
    <div class="group">
      <h2 class="ewe-section__title ewe-section__title--overline">{g.category}</h2>
      {#each g.items as a (a.id)}
        {@const on = picked.has(a.id)}
        <button class="ewe-choice {on ? 'is-selected' : ''}" role="checkbox" aria-checked={on} onclick={() => toggle(a.id)}>
          <span class="ewe-choice__icon"><span class="ewe-icon ewe-glyph" aria-hidden="true"><i>{glyphFor(a.icon)}</i></span></span>
          <span class="ewe-choice__text">
            <span class="ewe-choice__title">{a.name || a.id}</span>
            <span class="ewe-choice__desc">{a.description || ""}</span>
            {#if $choices.fromAccount.includes(a.id)}
              <span class="hint">From your account</span>
            {:else if a.id === DOCK_ID}
              <span class="hint">{DOCK_HINT}</span>
            {/if}
          </span>
          <span class="ewe-check {on ? 'is-checked' : ''}" aria-hidden="true">
            <span class="ewe-check__box">{#if on}<Icon cp={G.check} size="xs" />{/if}</span>
          </span>
        </button>
      {/each}
    </div>
  {/each}

  <p class="note">
    {$choices.addons.length === 0 ? "Nothing picked." : `${$choices.addons.length} picked.`}
    You can add or remove these any time in Komble → Plugins.
  </p>
</div>

<style>
  .hint {
    font-size: var(--font-size-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--font-weight-medium);
    color: var(--accent-text);
  }
</style>
