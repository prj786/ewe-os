<script>
  // Apps for day one (optional) — Komble's curated list (src/lib/curated.js,
  // a verbatim copy: scripts/sync-curated.sh). Apps from the Arch
  // repositories install with the system, in the same run. Apps from the AUR
  // and AppImages are never built or fetched here: they wait in Komble after
  // the first sign-in ("Apps you picked while installing ewe"), and every AUR
  // one still goes through Komble's PKGBUILD review. Apps ewe already ships
  // are left out. Nothing picked is a fine answer.
  // ewe's own apps are not picks (0.19): every install has all of them, and
  // the screen says so in one line (lib/firstparty.js).
  import { choices } from "../state.js";
  import { curatedCategories } from "../curated.js";
  import { includedNames, INCLUDED_PACKAGES } from "../firstparty.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";

  // ewe ships these already (curated marks them "Ships with ewe"), and ewe's
  // own apps never appear twice
  const shipped = (a) => /ships with ewe/i.test(a.note || "") || INCLUDED_PACKAGES.includes(a.pkg);
  const cats = curatedCategories
    .map((c) => ({ ...c, apps: c.apps.filter((a) => !shipped(a)) }))
    .filter((c) => c.apps.length);

  let filter = "all";
  $: shown = filter === "all" ? cats : cats.filter((c) => c.id === filter);
  $: picked = new Set($choices.apps.map((a) => a.pkg));
  $: later = $choices.apps.filter((a) => a.source !== "repo");

  function toggle(a) {
    if (picked.has(a.pkg)) $choices.apps = $choices.apps.filter((x) => x.pkg !== a.pkg);
    else $choices.apps = [...$choices.apps, { pkg: a.pkg, name: a.name, source: a.source }];
  }
  const initial = (n) => Array.from(n)[0].toUpperCase();
</script>

<div class="page page--wide">
  <header class="page__head">
    <h1 class="page__title">Apps</h1>
    <p class="page__desc">
      Pick a few more apps to have from the first day, or none. The ones from Arch install with the system; the ones
      marked <span class="ewe-badge">Komble</span> wait in Komble when you first sign in, one click each.
    </p>
  </header>

  <p class="included"><Icon cp={G.check} /><span>Every install comes with ewe's own apps: {includedNames()}.</span></p>

  <div class="chips" role="tablist" aria-label="Categories">
    <button class="ewe-tag {filter === 'all' ? 'is-selected' : ''}" role="tab" aria-selected={filter === "all"} onclick={() => (filter = "all")}>All</button>
    {#each cats as c (c.id)}
      <button class="ewe-tag {filter === c.id ? 'is-selected' : ''}" role="tab" aria-selected={filter === c.id} onclick={() => (filter = c.id)}>{c.title}</button>
    {/each}
  </div>

  {#each shown as c (c.id)}
    <div class="group">
      <h2 class="ewe-section__title ewe-section__title--overline">{c.title}</h2>
      <div class="grid">
        {#each c.apps as a (a.pkg)}
          {@const on = picked.has(a.pkg)}
          <button class="ewe-choice tile {on ? 'is-selected' : ''}" role="checkbox" aria-checked={on} onclick={() => toggle(a)}>
            <span class="ewe-appicon" aria-hidden="true">{initial(a.name)}</span>
            <span class="ewe-choice__text">
              <span class="ewe-choice__title">{a.name}{#if a.source !== "repo"} <span class="ewe-badge">Komble</span>{/if}</span>
              <span class="ewe-choice__desc">{a.desc}</span>
            </span>
            <span class="ewe-check {on ? 'is-checked' : ''}" aria-hidden="true">
              <span class="ewe-check__box">{#if on}<Icon cp={G.check} size="xs" />{/if}</span>
            </span>
          </button>
        {/each}
      </div>
    </div>
  {/each}

  <p class="note">
    {$choices.apps.length === 0 ? "Nothing picked." : `${$choices.apps.length} picked${later.length ? `, ${later.length} of them in Komble after sign-in` : ""}.`}
    Komble has these and many more any time.
  </p>
</div>

<style>
  .included {
    display: flex;
    align-items: flex-start;
    gap: var(--space-s);
    margin: 0;
    color: var(--text-secondary);
  }
  .included > :global(.ewe-icon) {
    margin-top: var(--space-xxs);
    color: var(--accent-text);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-xs);
  }
  /* tiles as wide as their words need: two or three across, never a name cut
     to "Visual S…" (0.18 squeezed three into 672px) */
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(calc(6 * var(--control-lg) + var(--space-md)), 1fr));
    gap: var(--space-s);
  }
  .tile {
    align-items: flex-start;
    height: 100%;
    box-sizing: border-box;
  }
  .tile .ewe-appicon {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
  }
  .tile .ewe-check {
    margin-top: var(--space-xxs);
  }
  .ewe-choice__title .ewe-badge {
    vertical-align: middle;
    margin-left: var(--space-xxs);
  }
</style>
