<script>
  import { onMount } from "svelte";
  import { choices } from "../state.js";
  // username auto-derives from the name (REPLACING the field) only until the
  // user types in it. Once typed in it is THEIRS: clearing it used to hand it
  // back to derivation, so the suggestion refilled on every deletion and a
  // "gscubba" could never become "scubbarm" (2026-09-11). Emptying the name
  // field again is the way to get the suggestion back.
  let touched = false;
  let first;
  const derive = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 16);
  $: if (!touched) $choices.username = $choices.realName ? derive($choices.realName) : "";
  $: if ($choices.realName === "") touched = false;
  function onUsernameInput() {
    touched = true;
    $choices.username = derive($choices.username);
  }
  onMount(() => first?.focus());
</script>

<div class="page">
  <header class="page__head">
    <h1 class="page__title">Your login</h1>
    <p class="page__desc">How you sign in to this computer. You are its administrator: your password also unlocks system changes.</p>
  </header>

  <div class="form">
    <div class="ewe-field">
      <label class="ewe-field__label" for="rn">Your name <span class="ewe-field__optional">optional</span></label>
      <input id="rn" class="ewe-input ewe-input--lg" bind:this={first} bind:value={$choices.realName} placeholder="e.g. Dolly Sheep" autocomplete="name" />
    </div>
    <div class="ewe-field">
      <label class="ewe-field__label" for="un">Username</label>
      <input id="un" class="ewe-input ewe-input--lg" bind:value={$choices.username} oninput={onUsernameInput} placeholder="e.g. dolly"
             autocapitalize="off" spellcheck="false" autocomplete="username" />
    </div>
    <div class="ewe-field">
      <label class="ewe-field__label" for="pw">Password</label>
      <input id="pw" type="password" class="ewe-input ewe-input--lg" bind:value={$choices.password} autocomplete="new-password" />
      <span class="ewe-field__helper">At least 4 characters.</span>
    </div>
    <div class="ewe-field">
      <label class="ewe-field__label" for="hn">Computer name</label>
      <input id="hn" class="ewe-input ewe-input--lg" bind:value={$choices.hostname} autocapitalize="off" spellcheck="false" />
    </div>
  </div>
</div>

<style>
  .form {
    display: flex;
    flex-direction: column;
    gap: var(--space-md);
    max-width: calc(var(--panel-md) + var(--space-lg));
  }
</style>
