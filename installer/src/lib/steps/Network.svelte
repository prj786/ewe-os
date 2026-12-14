<script>
  // The install downloads the whole system, so the network is a step, not
  // an assumption: nothing past this screen is reachable until
  // NetworkManager reports full connectivity. Wired just works; Wi-Fi is
  // joined right here (nmcli, unprivileged — an active session may).
  import { onMount, onDestroy } from "svelte";
  import { call } from "../backend.js";
  import { choices } from "../state.js";
  import Icon from "../Icon.svelte";
  import { G } from "../glyphs.js";

  let status = { connectivity: "unknown", wired: false, wifi_device: true, ssid: "" };
  let nets = [];
  let picked = "";          // SSID whose password field is open
  let password = "";
  let joining = "";
  let error = "";
  let scanning = false;
  let timer;

  async function refreshStatus() {
    try {
      status = await call("net_status");
      $choices.online = status.connectivity === "full";
    } catch {
      status = { ...status, connectivity: "unknown" };
      $choices.online = false;
    }
  }
  async function refreshList(rescan = false) {
    if (scanning) return;
    scanning = true;
    try { nets = (await call("wifi_list", { rescan })) || []; }
    catch { nets = []; }
    scanning = false;
  }
  // nmcli's own words are for the log, not for a person
  function plain(e) {
    const s = String(e?.message || e || "");
    if (/secrets were required|802-1x|psk|password|auth/i.test(s)) return "The password was not accepted. Check it and try again.";
    if (/no network with ssid|not found/i.test(s)) return "That network is out of reach now. Refresh the list and try again.";
    return "Could not join that network. Try again, or plug in a cable.";
  }
  async function join(n) {
    if (n.secured && picked !== n.ssid) { picked = n.ssid; password = ""; error = ""; return; }
    joining = n.ssid; error = "";
    try {
      await call("wifi_connect", { ssid: n.ssid, password: n.secured ? password : null });
      picked = ""; password = "";
      await refreshStatus();
      await refreshList();
    } catch (e) {
      error = plain(e);
    }
    joining = "";
  }

  onMount(async () => {
    await refreshStatus();
    await refreshList(true);
    let tick = 0;
    timer = setInterval(async () => {
      await refreshStatus();
      if (++tick % 3 === 0) await refreshList();   // list every 15 s, status every 5
    }, 5000);
  });
  onDestroy(() => clearInterval(timer));

  $: online = status.connectivity === "full";
  $: headline = online
    ? (status.wired ? "Connected with a cable" : `Connected to ${status.ssid || "Wi-Fi"}`)
    : status.connectivity === "portal" ? "This network wants a sign-in page"
    : status.connectivity === "limited" ? "Connected, but no internet"
    : "Not connected";
  $: sub = online ? "You can continue."
    : status.connectivity === "portal" ? "Open ewe Web from the dock, sign in there, then come back."
    : "Waiting for a connection…";
  const strength = (s) => (s > 66 ? G.wifi : s > 33 ? G.wifiMed : G.wifiLow);
</script>

<div class="page">
  <header class="page__head">
    <h1 class="page__title">Network</h1>
    <p class="page__desc">ewe downloads itself while it installs, so it needs the internet before any disk is touched. Plug in a cable or join a Wi-Fi network.</p>
  </header>

  <div class="ewe-alert {online ? 'ewe-alert--success' : status.connectivity === 'portal' || status.connectivity === 'limited' ? 'ewe-alert--warning' : ''}" role="status">
    <Icon cp={online ? (status.wired ? G.ethernet : G.wifi) : status.connectivity === "portal" || status.connectivity === "limited" ? G.warning : G.wifiOff} />
    <div class="ewe-alert__body">
      <span class="ewe-alert__title">{headline}</span>
      <span class="ewe-alert__desc">{sub}</span>
    </div>
  </div>

  {#if status.wifi_device}
    <div class="group">
      <div class="ewe-section">
        <div class="ewe-section__text"><h2 class="ewe-section__title ewe-section__title--overline">Wi-Fi networks</h2></div>
        <button class="ewe-btn ewe-btn--ghost ewe-btn--sm" disabled={scanning} onclick={() => refreshList(true)}>
          <Icon cp={G.refresh} size="sm" />{scanning ? "Looking…" : "Refresh"}
        </button>
      </div>
      <div class="ewe-wifi__box">
        {#each nets as n (n.ssid)}
          {#if picked === n.ssid && !n.in_use}
            <form class="ewe-net__join" onsubmit={(e) => { e.preventDefault(); join(n); }}>
              <Icon cp={G.lock} size="sm" />
              <span class="ewe-net__name">{n.ssid}</span>
              <!-- svelte-ignore a11y_autofocus -->
              <input class="ewe-input" type="password" placeholder="Password" aria-label="Password for {n.ssid}" bind:value={password} autofocus />
              <button class="ewe-btn ewe-btn--ghost ewe-btn--sm" type="button" onclick={() => { picked = ""; error = ""; }}>Cancel</button>
              <button class="ewe-btn ewe-btn--primary ewe-btn--sm" type="submit" disabled={password.length < 8 || joining !== ""}>{joining === n.ssid ? "Joining…" : "Join"}</button>
            </form>
          {:else}
            <button class="ewe-net {n.in_use ? 'is-active' : ''}" disabled={joining !== ""} onclick={() => join(n)}>
              <Icon cp={strength(n.signal)} />
              <span class="ewe-net__name">{n.ssid}</span>
              {#if n.secured}<span class="ewe-net__lock ewe-icon ewe-glyph" aria-label="secured"><i>{String.fromCodePoint(G.lock)}</i></span>{/if}
              <span class="meta">{n.in_use ? "Connected" : joining === n.ssid ? "Joining…" : ""}</span>
            </button>
          {/if}
        {/each}
        {#if nets.length === 0}
          <div class="ewe-wifi__scan">{scanning ? "Looking for networks…" : "No Wi-Fi networks in reach yet."}</div>
        {/if}
      </div>
      {#if error}
        <div class="ewe-wifi__error"><Icon cp={G.alert} size="sm" /><span>{error}</span></div>
      {/if}
    </div>
  {:else}
    <p class="note">This computer has no Wi-Fi adapter. Connect an ethernet cable; the status above updates by itself.</p>
  {/if}
</div>

<style>
  .ewe-net {
    border: 0;
    background: transparent;
    font: inherit;
    color: inherit;
    text-align: left;
    width: 100%;
  }
  .ewe-net__join .ewe-input {
    height: var(--control-sm);
  }
  .meta {
    font-size: var(--font-size-s);
    line-height: var(--line-height-s);
    color: var(--text-muted);
  }
</style>
