<script>
  // Keyboard — filled in from the language (Language screen), changeable.
  // The list is ordered: the first keyboard is the one the new computer
  // starts with, at the login screen too; Super+Space switches. The choice
  // is applied to this live session at once (App.svelte), so the field below
  // tests the real thing and the password is typed the way the login screen
  // will read it. Layouts and variants come from the live system's xkb
  // registry — the list ewe Settings offers.
  import { choices, langData } from "../state.js";
  import { NON_LATIN } from "../lang.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";

  let query = "";

  $: list = $choices.layouts;
  $: db = $langData.kbdb || [];
  $: matches = query.trim()
    ? db.filter((k) => !list.some((l) => l.c === k.c && l.v === k.v)
                 && `${k.n} ${k.c} ${k.v}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8)
    : [];
  $: latinFirst = list.length > 0 && !NON_LATIN.has(list[0].c);

  function set(l) {
    $choices.layouts = l;
    $choices.layoutsTouched = true;
  }
  const add = (k) => { set([...list, { c: k.c, v: k.v, n: k.n }].slice(0, 4)); query = ""; };
  const remove = (i) => { if (list.length > 1) set(list.filter((_, j) => j !== i)); };
  function up(i) {
    if (i <= 0) return;
    const l = list.slice();
    [l[i - 1], l[i]] = [l[i], l[i - 1]];
    set(l);
  }
</script>

<div class="page">
  <header class="page__head">
    <h1 class="page__title">Keyboard</h1>
    <p class="page__desc">
      {list.length > 1
        ? "The first keyboard is the one this computer starts with, at the login screen too. Super+Space switches between them."
        : "The keyboard this computer starts with, at the login screen too. Add another if you type in more than one."}
    </p>
  </header>

  <div class="group">
    <div class="ewe-list">
      {#each list as k, i (`${k.c}:${k.v}`)}
        <div class="ewe-row">
          <span class="ewe-row__lead ewe-row__lead--tile num">{i + 1}</span>
          <span class="ewe-row__text">
            <span class="ewe-row__title">{k.n}</span>
            <span class="ewe-row__desc">{i === 0 ? "Starts with this one" : `Super+Space switches to it`}</span>
          </span>
          <span class="ewe-row__trail">
            <span class="code">{k.c}{k.v ? `(${k.v})` : ""}</span>
            {#if list.length > 1}
              <button class="ewe-iconbtn ewe-iconbtn--ghost" disabled={i === 0} title="Make this the first one" aria-label="Move {k.n} up"
                      onclick={() => up(i)}><Icon cp={G.arrowUp} /></button>
              <button class="ewe-iconbtn ewe-iconbtn--ghost" title="Remove" aria-label="Remove {k.n}"
                      onclick={() => remove(i)}><Icon cp={G.close} /></button>
            {/if}
          </span>
        </div>
      {/each}
    </div>

    {#if list.length < 4}
      <div class="add">
        <label class="ewe-input ewe-input--lg">
          <Icon cp={G.plus} />
          <input placeholder="Add a keyboard: Georgian, German (no dead keys), Dvorak…" bind:value={query}
                 aria-label="Add a keyboard" />
        </label>
        {#if matches.length}
          <div class="ewe-list matches" role="listbox" aria-label="Keyboards">
            {#each matches as k (`${k.c}:${k.v}`)}
              <button class="ewe-row ewe-row--interactive" role="option" aria-selected="false" onclick={() => add(k)}>
                <span class="ewe-row__text"><span class="ewe-row__title">{k.n}</span></span>
                <span class="ewe-row__trail"><span class="code">{k.c}{k.v ? `(${k.v})` : ""}</span><Icon cp={G.plus} /></span>
              </button>
            {/each}
          </div>
        {:else if query.trim()}
          <p class="note">No keyboard matches “{query.trim()}”.</p>
        {/if}
      </div>
    {:else}
      <p class="note">Four keyboards is the most ewe switches between. Remove one to add another.</p>
    {/if}
  </div>

  <div class="ewe-field">
    <label class="ewe-field__label" for="try">Try it</label>
    <input id="try" class="ewe-input ewe-input--lg" placeholder="Type here to try your keyboard" />
    {#if !latinFirst}
      <span class="ewe-field__helper">{list[0]?.n} comes first, so your username (letters a to z) needs Super+Space on the next screens.</span>
    {/if}
  </div>
</div>

<style>
  .num {
    font-family: var(--font-mono);
    font-size: var(--font-size-s);
    color: var(--text-secondary);
  }
  .code {
    font-family: var(--font-mono);
    font-size: var(--font-size-s);
    color: var(--text-muted);
  }
  .add {
    display: flex;
    flex-direction: column;
    gap: var(--space-xs);
  }
</style>
