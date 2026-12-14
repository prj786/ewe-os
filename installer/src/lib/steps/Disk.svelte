<script>
  import { onMount } from "svelte";
  import { call } from "../backend.js";
  import { choices } from "../state.js";
  import { diskSize, diskTitle, diskDetail } from "../disks.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";

  let disks = null, failed = false;
  onMount(async () => {
    try {
      const p = await call("probe");
      disks = p?.disks || [];
      if ($choices.hibernate === null) $choices.hibernate = !!p?.battery;
    } catch {
      disks = [];
      failed = true;
    }
    if (disks.length === 1 && !$choices.disk)
      $choices.disk = { path: disks[0].path, size: disks[0].size, model: disks[0].model, tran: disks[0].tran };
  });
</script>

<div class="page">
  <header class="page__head">
    <h1 class="page__title">Disk</h1>
    <p class="page__desc">ewe takes the whole disk you choose.</p>
  </header>

  <div class="ewe-alert ewe-alert--danger" role="note">
    <Icon cp={G.warning} />
    <div class="ewe-alert__body">
      <span class="ewe-alert__title">Everything on the chosen disk will be erased</span>
      <span class="ewe-alert__desc">The summary asks once more before anything happens.</span>
    </div>
  </div>

  <div class="group" role="radiogroup" aria-label="Disks">
    {#each disks || [] as d (d.path)}
      {@const sel = $choices.disk?.path === d.path}
      <button class="ewe-choice {sel ? 'is-selected' : ''}" role="radio" aria-checked={sel}
              onclick={() => ($choices.disk = { path: d.path, size: d.size, model: d.model, tran: d.tran })}>
        <span class="ewe-choice__icon"><Icon cp={G.drive} /></span>
        <span class="ewe-choice__text">
          <span class="ewe-choice__title">{diskTitle(d)}</span>
          <span class="ewe-choice__desc">{diskDetail(d)}</span>
        </span>
        <span class="size">{diskSize(d.size)}</span>
        <span class="ewe-check ewe-check--radio {sel ? 'is-checked' : ''}" aria-hidden="true">
          <span class="ewe-check__box">{#if sel}<span class="ewe-check__dot"></span>{/if}</span>
        </span>
      </button>
    {/each}
    {#if disks === null}
      <p class="note">Looking for disks…</p>
    {:else if disks.length === 0}
      <div class="ewe-empty ewe-empty--compact">
        <span class="ewe-empty__icon"><Icon cp={G.drive} /></span>
        <span class="ewe-empty__title">{failed ? "The disks could not be read" : "No disk to install on"}</span>
        <span class="ewe-empty__desc">ewe needs an internal disk of at least 20 GB. The USB stick you started from is not offered.</span>
      </div>
    {/if}
  </div>
</div>

<style>
  .size {
    font-family: var(--font-mono);
    font-size: var(--font-size-s);
    color: var(--text-secondary);
    flex: none;
  }
</style>
