<script>
  import { onMount } from "svelte";
  import { choices } from "../state.js";
  import { deriveUsername, cleanUsername, cleanHostname, usernameProblem, hostnameProblem, passwordProblem } from "../validate.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";

  // username auto-derives from the name (REPLACING the field) only until the
  // user types in it. Once typed in it is THEIRS: clearing it used to hand it
  // back to derivation, so the suggestion refilled on every deletion and a
  // "gscubba" could never become "scubbarm" (2026-09-11). Emptying the name
  // field again is the way to get the suggestion back. The mark lives with
  // the choices: a component-local one was forgotten on Back, and coming
  // back to this screen re-derived the username over the one typed.
  //
  // A field says what is wrong as soon as there is something in it, an
  // empty one once it has been left, the second password once it is as
  // long as the first: Next waits, and never without saying why.
  let seen = { username: false, password: false, hostname: false };
  let show = false;   // the passwords in plain text
  let first;

  // Only the name BECOMING empty hands the username back to the suggestion:
  // "the name is empty" as a standing rule (0.18 had it too) re-ran on every
  // keystroke anywhere on the screen, so with no name — the name is optional
  // — a typed username was wiped as soon as the password was typed (0.19
  // QEMU pass).
  let lastName = $choices.realName;
  $: if ($choices.realName !== lastName) {
    if ($choices.realName === "") $choices.usernameTouched = false;
    lastName = $choices.realName;
  }
  $: if (!$choices.usernameTouched) $choices.username = deriveUsername($choices.realName);
  function onUsernameInput(e) {
    $choices.usernameTouched = true;
    $choices.username = cleanUsername(e.currentTarget.value);
    e.currentTarget.value = $choices.username;
  }
  function onHostnameInput(e) {
    $choices.hostname = cleanHostname(e.currentTarget.value);
    e.currentTarget.value = $choices.hostname;
  }
  onMount(() => first?.focus());

  $: userErr = usernameProblem($choices.username);
  $: pwErr = passwordProblem($choices.password, $choices.password2);
  $: hostErr = hostnameProblem($choices.hostname);
  $: showUser = !!userErr && (seen.username || $choices.username !== "");
  $: showPw = !!pwErr && (seen.password || ($choices.password2 !== "" && $choices.password2.length >= $choices.password.length));
  $: showHost = !!hostErr && (seen.hostname || $choices.hostname !== "");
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
      <input id="un" class="ewe-input ewe-input--lg {showUser ? 'is-error' : ''}" value={$choices.username}
             oninput={onUsernameInput} onblur={() => (seen.username = true)} placeholder="e.g. dolly"
             autocapitalize="off" spellcheck="false" autocomplete="username" />
      {#if showUser}
        <span class="ewe-field__helper ewe-field__helper--error"><Icon cp={G.alert} size="xs" />{userErr}</span>
      {:else}
        <span class="ewe-field__helper">Lowercase, no spaces. Your home folder is /home/{$choices.username || "…"}.</span>
      {/if}
    </div>

    <div class="ewe-field">
      <label class="ewe-field__label" for="pw">Password</label>
      <div class="ewe-input ewe-input--lg {showPw ? 'is-error' : ''}">
        <input id="pw" type={show ? "text" : "password"} bind:value={$choices.password} autocomplete="new-password"
               onblur={() => { if ($choices.password2) seen.password = true; }} />
        <button class="ewe-iconbtn ewe-iconbtn--ghost ewe-iconbtn--sm" type="button" title={show ? "Hide the password" : "Show the password"}
                aria-label={show ? "Hide the password" : "Show the password"} onclick={() => (show = !show)}><Icon cp={show ? G.eyeOff : G.eye} /></button>
      </div>
    </div>
    <div class="ewe-field">
      <label class="ewe-field__label" for="pw2">Password again</label>
      <input id="pw2" class="ewe-input ewe-input--lg {showPw ? 'is-error' : ''}" type={show ? "text" : "password"}
             bind:value={$choices.password2} autocomplete="new-password" onblur={() => (seen.password = true)} />
      {#if showPw}
        <span class="ewe-field__helper ewe-field__helper--error"><Icon cp={G.alert} size="xs" />{pwErr}</span>
      {:else}
        <span class="ewe-field__helper">At least 4 characters. Typed with the keyboard you chose: {$choices.layouts[0]?.n || "English (US)"}.</span>
      {/if}
    </div>

    <div class="ewe-field">
      <label class="ewe-field__label" for="hn">Computer name</label>
      <input id="hn" class="ewe-input ewe-input--lg {showHost ? 'is-error' : ''}" value={$choices.hostname}
             oninput={onHostnameInput} onblur={() => (seen.hostname = true)} autocapitalize="off" spellcheck="false" />
      {#if showHost}
        <span class="ewe-field__helper ewe-field__helper--error"><Icon cp={G.alert} size="xs" />{hostErr}</span>
      {:else}
        <span class="ewe-field__helper">How this computer appears on your network. Lowercase letters, digits and dashes.</span>
      {/if}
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
