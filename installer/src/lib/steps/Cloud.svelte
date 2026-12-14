<script>
  // Your ewe account (2026-10-31) — sign in or skip. Signing in takes the
  // server, a name and the password right here (no Nextcloud page; ewe-cloud
  // trades the password once for this computer's own app password and keeps
  // only that), or the server's own page in the browser for two-step
  // verification and single sign-on; the installer then reads what the account holds and, if it
  // has a backup, this computer starts with all of it: settings and look,
  // the folders that sync, the apps Komble offers, the plugins you had
  // (pre-picked on the next screen; you can still change them). Skipping is
  // a fine answer: the desktop signs in any time.
  import { onMount, onDestroy } from "svelte";
  import { call, listen, params, isMock as mock } from "../backend.js";
  import { choices, addonsCatalog } from "../state.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";

  let server = $choices.account?.server || "";
  let user = "";
  let password = "";
  let viaBrowser = false; // the browser flow is the one running
  let browserHint = false; // the server wants the browser (2FA, SSO, a redirect)
  let url = "";
  let error = "";
  let reading = false;
  let unlisten = null;

  onMount(async () => {
    if (!mock) unlisten = await listen("cloud-login-url", (e) => (url = String(e.payload || "")));
    if (mock && params.has("signed")) {
      $choices.account = { server: "https://cloud.example.org", login: "dolly", name: "Dolly Sheep", email: "", backup: null, restore: true };
      await readBackup();
    }
  });
  onDestroy(() => unlisten && unlisten());

  // browser = false: name + password here; true: the server's own page
  async function signIn(browser = false) {
    let s = server.trim();
    if (!s) { error = "Enter your server’s address, then sign in."; return; }
    if (!browser && !user.trim()) { error = "Enter your username or email."; return; }
    if (!browser && !password) { error = "Enter your password."; return; }
    error = ""; url = ""; browserHint = false;
    viaBrowser = browser;
    $choices.signingIn = true;
    try {
      const r = await call("cloud_login", browser ? { server: s } : { server: s, user: user.trim(), password });
      if (r?.ok) {
        password = "";
        $choices.account = {
          server: r.server, login: r.login_name || r.user, name: r.display_name || r.user,
          email: r.email || "", backup: null, restore: true
        };
        await readBackup();
      } else if (r && r.error !== "cancelled") {
        error = r.message || r.error || "Couldn’t sign in. Check the address and try again.";
        browserHint = !browser && !!r.browser;
      }
    } catch (e) {
      error = String(e);
    } finally {
      $choices.signingIn = false;
      viaBrowser = false;
      url = "";
    }
  }

  async function readBackup() {
    reading = true;
    try {
      const b = await call("cloud_backup");
      $choices.account = { ...$choices.account, backup: b };
      pickFromAccount(b);
    } catch (e) {
      $choices.account = { ...$choices.account, backup: { exists: false, error: String(e) } };
    } finally {
      reading = false;
    }
  }

  // the plugins that computer had, pre-picked on the Plugins screen (only
  // first-party ones this ISO carries; the user can still turn any off)
  function pickFromAccount(b) {
    if (!b?.exists) return;
    const catalog = ($addonsCatalog || []).map((a) => a.id);
    const want = (b.plugins || []).filter((id) => catalog.includes(id));
    $choices.fromAccount = want;
    $choices.addons = catalog.filter((id) => want.includes(id) || $choices.addons.includes(id));
  }

  async function signOut() {
    try { await call("cloud_signout"); } catch {}
    const drop = new Set($choices.fromAccount);
    $choices.addons = $choices.addons.filter((id) => !drop.has(id));
    $choices.fromAccount = [];
    $choices.account = null;
  }

  $: acct = $choices.account;
  $: b = acct?.backup;
  $: when = b?.modified ? new Date(b.modified).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  $: host = String(acct?.server || "").replace(/^https?:\/\//, "");
  $: fromNames = $choices.fromAccount.map((id) => ($addonsCatalog || []).find((a) => a.id === id)?.name || id);
</script>

<div class="page">
  <header class="page__head">
    <h1 class="page__title">Your ewe account</h1>
    <p class="page__desc">
      Sign in to your own Nextcloud and this computer starts with everything from your account: your settings and look,
      your folders, your browser and the plugins you use. Or press Next to skip; you can sign in from the desktop any time.
    </p>
  </header>

  {#if !acct}
    <form class="form" onsubmit={(e) => { e.preventDefault(); if (!$choices.signingIn) signIn(false); }}>
      <div class="ewe-field">
        <label class="ewe-field__label" for="srv">Your Nextcloud</label>
        <input id="srv" class="ewe-input ewe-input--lg" bind:value={server} placeholder="cloud.example.org" autocomplete="url"
               autocapitalize="off" spellcheck="false" disabled={$choices.signingIn} />
      </div>
      <div class="ewe-field">
        <label class="ewe-field__label" for="cu">Username or email</label>
        <input id="cu" class="ewe-input ewe-input--lg" bind:value={user} autocomplete="username" autocapitalize="off" spellcheck="false"
               disabled={$choices.signingIn} />
      </div>
      <div class="ewe-field">
        <label class="ewe-field__label" for="cp">Password</label>
        <input id="cp" class="ewe-input ewe-input--lg" type="password" bind:value={password} autocomplete="current-password"
               disabled={$choices.signingIn} />
      </div>
      <div class="actions">
        {#if $choices.signingIn && !viaBrowser}
          <button class="ewe-btn ewe-btn--primary ewe-btn--lg" type="button" disabled><span class="ewe-spinner ewe-spinner--sm ewe-spinner--neutral"></span>Signing in…</button>
        {:else if $choices.signingIn}
          <button class="ewe-btn ewe-btn--secondary ewe-btn--lg" type="button" onclick={() => call("cloud_cancel")}>Cancel</button>
        {:else}
          <button class="ewe-btn ewe-btn--primary ewe-btn--lg" type="submit">Sign in</button>
          <button class="ewe-link" class:strong={browserHint} type="button" onclick={() => signIn(true)}
                  title="For accounts with two-step verification or single sign-on">Sign in with the browser instead</button>
        {/if}
      </div>
      {#if $choices.signingIn && viaBrowser}
        <div class="ewe-alert ewe-alert--info" role="status">
          <span class="ewe-spinner ewe-spinner--sm"></span>
          <div class="ewe-alert__body">
            <span class="ewe-alert__title">Waiting for the browser</span>
            <span class="ewe-alert__desc">Finish signing in on your server's page, then come back here.</span>
            {#if url}
              <div class="ewe-alert__actions"><button class="ewe-link" type="button" onclick={() => navigator.clipboard.writeText(url)}>Copy the sign-in link</button></div>
            {/if}
          </div>
        </div>
      {/if}
      {#if error}
        <div class="ewe-alert ewe-alert--danger" role="alert">
          <Icon cp={G.alert} />
          <div class="ewe-alert__body"><span class="ewe-alert__desc">{error}</span></div>
        </div>
      {/if}
      <p class="note">
        Your password goes to your server once; the server gives this computer its own app password, which you can
        revoke in Nextcloud → Settings → Security. The password itself is never kept.
      </p>
    </form>
  {:else}
    <div class="ewe-list">
      <div class="ewe-row ewe-row--tall">
        <span class="ewe-avatar">{(acct.name || acct.login || "?").slice(0, 1).toUpperCase()}</span>
        <span class="ewe-row__text">
          <span class="ewe-row__title">{acct.name || acct.login}</span>
          <span class="ewe-row__desc">{acct.login} on {host}</span>
        </span>
        <span class="ewe-row__trail">
          <button class="ewe-btn ewe-btn--secondary ewe-btn--sm" onclick={signOut}>Use another account</button>
        </span>
      </div>
    </div>

    {#if reading}
      <p class="ewe-row__desc reading"><span class="ewe-spinner ewe-spinner--sm"></span>Reading what your account holds…</p>
    {:else if b?.exists}
      <div class="group">
        <h2 class="ewe-section__title ewe-section__title--overline">
          From “{b.machine || "your other computer"}”{when ? `, saved ${when}` : ""}
        </h2>
        <dl class="ewe-kv ewe-list backup">
          <dt>Settings and look</dt><dd>theme, bar, displays, keyboard, shortcuts</dd>
          {#if b.folders?.length}
            <dt>{b.folders.length} folder{b.folders.length === 1 ? "" : "s"}</dt><dd>{b.folders.join(", ")} — they come down after the first start</dd>
          {/if}
          {#if b.apps}
            <dt>{b.apps} app{b.apps === 1 ? "" : "s"}</dt><dd>waiting in Komble; nothing installs by itself</dd>
          {/if}
          {#if fromNames.length}
            <dt>{fromNames.length} plugin{fromNames.length === 1 ? "" : "s"}</dt><dd>{fromNames.join(", ")} — picked on the next screen</dd>
          {/if}
          <dt>Your browser</dt><dd>bookmarks, history and open tabs, as soon as ewe Web starts</dd>
        </dl>
        <button class="ewe-check {acct.restore ? 'is-checked' : ''}" role="checkbox" aria-checked={acct.restore}
                onclick={() => ($choices.account = { ...acct, restore: !acct.restore })}>
          <span class="ewe-check__box">{#if acct.restore}<Icon cp={G.check} size="xs" />{/if}</span>
          <span class="ewe-check__text">
            <span class="ewe-check__label">Bring all of it to this computer</span>
            {#if !acct.restore}<span class="ewe-check__desc">This computer starts fresh but signed in; the desktop can still restore later.</span>{/if}
          </span>
        </button>
      </div>
    {:else}
      <div class="ewe-alert {b?.error ? 'ewe-alert--warning' : ''}" role="status">
        <Icon cp={b?.error ? G.warning : G.info} />
        <div class="ewe-alert__body">
          <span class="ewe-alert__desc">
            {b?.error ? `Couldn’t read your account (${b.error}). ` : "Your account has no backup yet. "}This computer
            starts signed in, and its settings become your backup.
          </span>
        </div>
      </div>
    {/if}
  {/if}
</div>

<style>
  .form {
    display: flex;
    flex-direction: column;
    gap: var(--space-md);
    max-width: calc(var(--panel-md) + var(--space-lg));
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-md);
  }
  .strong {
    text-decoration: underline;
  }
  .reading {
    display: flex;
    align-items: center;
    gap: var(--space-s);
    white-space: normal;
  }
</style>
