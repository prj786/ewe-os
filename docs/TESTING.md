# Release checklist

Every ISO passes ALL of this before it ships. Run it after `./build.sh`
(remember `sudo ./build.sh clean` first after profile edits — mkarchiso
silently reuses a stale work dir).

## Boot matrix

| | how | pass = |
|---|---|---|
| UEFI | `./run-iso.sh` (OVMF) | boot menu → live desktop |
| BIOS | `./run-iso.sh --bios` | same |

`run-iso.sh` is `scripts/vm.sh up --gui` (a window, sound, a blank target
disk). A window needs QEMU's GTK module and the display device's, which Arch
ships apart from `qemu-system-x86`: `vm.sh` names the packages when they are
missing. Without them `EWE_VM_VGA=VGA scripts/vm.sh up [--vnc]` runs on what
every QEMU has built in. The VM an install is recorded in (`--video`,
1920x1080, `save` / `restore` for retakes): [RECORDING.md](RECORDING.md).

Headless (no window, screenshots over QMP): `scripts/vm.sh` — boots the
newest `testing/*.iso`/`out/*.iso` with a QMP socket, a qemu-guest-agent
channel (root shell into the live system: `vm.sh ga <cmd…>`), and a
persistent 40G blank target disk. `vm.sh shot` screendumps to PNG,
`vm.sh key`/`type` synthesise input, `vm.sh reboot-disk` boots the
installed disk for the post-install verification pass. It uses
`-device virtio-vga`, **not** `virtio-gpu-pci` — gpu-pci's screendump
reads solid black even while the guest renders. `EWE_VM_DIR` moves its
work folder (sockets, screenshots, the 40G disk) off a tmpfs `/tmp` — an
install there fills RAM; `EWE_VM_GA_TIMEOUT` lengthens `ga` for slow
commands (pacman). `EWE_VM_MEM`, `EWE_VM_SMP`, `EWE_VM_DISK_SIZE` and
`EWE_VM_RES` (e.g. `1920x1080`) size the machine; `EWE_VM_DRYRUN=1` prints
the QEMU command and starts nothing.

## Without a VM

What the repository can check by itself — run all of it before a test build:

```sh
# the helper's pure parts and the base package set
installer/tests/helper-test.sh
# the Install log follows its last line
node installer/tests/follow-test.mjs
# every plugin of a payload has the DE's glyph
node installer/tests/glyphs-test.mjs <ewe>/plugins
# ewe's own apps: all eleven on every install, none twice, no ewe Browser
# (.PKGINFO: tar -xOf ewe-*.pkg.tar.zst .PKGINFO > /tmp/ewe.PKGINFO)
node installer/tests/firstparty-test.mjs <ewe>/plugins [<ewe .PKGINFO>]
# Your login's checks, a disk's words, the Install screen's step names
node installer/tests/ui-test.mjs
# the login screen ewe-install lays down, per payload
installer/tests/greeter-test.sh <ewe package or tree> …
# the installer builds; Komble's curated list and ewe's design system
# (tokens.css, components.css) are the current ones
( cd installer && npm ci && npm run build \
    && scripts/sync-curated.sh --check [path/to/komble-arch] \
    && scripts/sync-design.sh --check [path/to/ewe] )
( cd installer/src-tauri && cargo test )
```

**Looking at every screen without an ISO** (0.19): `cd installer && npm run
dev`, then open `http://localhost:5175/?mock&step=<key>` — `language`,
`keyboard`, `network`, `timeplace`, `disk`, `user`, `cloud`, `addons`,
`apps`, `summary`, `install`. `lib/mock.js` answers every command; its knobs:
`&lang=ka_GE.UTF-8`, `&pick=ewe.dock,ewe.media`, `&apps=steam,spotify`,
`&user` (a filled-in login), `&signed` / `&backup=none` / `&login=wrong`
(the account), `&net=off|wifi|portal`, `&disks=none|one`, `&tz=unsure|none`,
`&battery`, and `&install=done|fail` (the Install screen runs through in a
few seconds and ends that way; without it, it stays on its first step). The
screens render in WebKitGTK exactly as in a plain browser; a shot without a
window: GTK + WebKit2 4.1's `get_snapshot` in `WLR_BACKENDS=headless cage`.

`greeter-test.sh` runs `setup_greeter` in an offline Arch container (podman)
against each payload you give it — the package `[ewe]` serves and the next
one, since the ISO and an ewe release can land in either order — and then
runs the installed wrapper with a fake `cage`.

`vm.sh up` starts every ISO boot with fresh UEFI variables (after an
install the old BootOrder sent OVMF to PXE instead of the CD). `click`
right after typing into a field is sometimes taken as the field's blur:
take a `shot` and click again when nothing happened.

**On a slow or flaky link** a 2+ GB install can die on a stalled download
("Operation too slow") and Retry starts from scratch. Serve the packages
from the host instead: put the `.pkg.tar.zst` files and their `.sig`s in one
folder, serve it on 127.0.0.1 (the guest reaches it as `10.0.2.2`), and in
the LIVE system put `CacheServer = http://10.0.2.2:<port>/$repo/os/$arch`
first in `/etc/pacman.d/mirrorlist` (pacstrap copies it into the target)
and into `REPO_STANZA` of `/usr/local/bin/ewe-install` for `[ewe]`. pacman
falls back to the real mirrors for anything the folder lacks. The list of
files: `pacman -Sp --print-format %l` against an empty root with the
target's sync databases (`--root /tmp/r --dbpath /tmp/r/db --gpgdir
/mnt/ewe-install/etc/pacman.d/gnupg`). Test instrumentation only — say so in
the report.

**A test ISO without a release:** `gh workflow run release-iso.yml --ref
<branch> -f test=true` builds the image from that branch in CI and keeps it
as the run's artifact (`gh run download <run> -n ewe-test-iso -D testing/`)
— nothing is uploaded to the Archive and no release is touched.

## Live session

- [ ] boot reaches the desktop with no interaction (autologin, first-boot
      deploy runs; a short plymouth-covered pause is OK, black screen is not)
- [ ] the desktop has ewe's wallpaper, not a flat grey (needs an ewe after
      0.50.1; the Overview's backdrop shows it too)
- [ ] the live system has room and keeps it (0.18): `df -h
      /run/archiso/cowspace` says 2.0G; `systemctl is-enabled
      eep-driver.timer` says `masked`; 15 minutes after boot `df` still shows
      it nearly empty and `ls /nix/store | wc -l` has not grown
- [ ] bar, dock, launcher (Super+D), Quick Settings all open — the dock is
      the `ewe.dock` plugin, installed for the live user by
      `ewe-live-deploy` (a fresh account has none since ewe 0.25); "Install
      ewe" sits first in it and the installer opened by itself
- [ ] folder/app icons render in the scheme's colours (Papirus, painted by
      `ewe-icons`) — pink/black tiles = theme missing
- [ ] every script has a font (0.21): the installer's language list shows no
      boxes; `vm.sh ga fc-list :lang=ka family` names Noto (the build stops
      without one)
- [ ] Super+C opens Calendar (0.21); an event made with no account shows in
      Quick settings' Calendar page too
- [ ] network up (NetworkManager); Komble opens and loads the AM catalog
- [ ] `sudo pacman -Syu` resolves against `[ewe]` without errors
- [ ] leave idle 12+ min: session must NOT lock
- [ ] tty3 root rescue console reachable (Ctrl+Alt+F3; tty1 stays blank —
      it belongs to the plymouth→greeter handoff)

## Language, keyboard, apps (0.17)

- [ ] the installer opens on **Language**: languages by their own name and
      the English one; every native name draws (no boxes: Georgian,
      Japanese, Arabic joined, Hindi); search finds "georg", "日本",
      "brasil" (→ Portuguese, Brazil)
- [ ] Georgian: Region Georgia; Spell checking says plainly that Arch has
      no Georgian dictionary; no Typing row. Keyboard screen: English (US)
      first, Georgian second; *Try it* types Latin, Super+Space Georgian
- [ ] Japanese: Typing ticked (Mozc); Keyboard screen: Japanese (`jp`)
- [ ] German (Austria): Spell checking ticked (hunspell-de); keyboard
      German (Austria)
- [ ] Time & place shows Formats = the language's region, with an example
- [ ] Apps: tiles by category; "Komble" marks AUR/AppImage ones; the
      Summary lists language, keyboards, formats, spelling, typing, apps
- [ ] plain English + US keyboard: the install log has no `language` step

## 0.19 — every ewe app, Web, the installer's UI

- [ ] the installer wears ewe's design system: Ewe Dark surfaces, the
      ewellow accent (no blue anywhere), Geist; the ewe mark beside
      *Install ewe* at the top of the rail; every tile's glyph centred in
      its box; the installer's window has ewe's logo in the dock, not a gear
- [ ] the rail: a check on every answered step; after Back, the later
      steps keep their check and a click opens them (not past a step that
      no longer holds — offline, Network stops it); *Quit* closes the
      window before the install and is gone during it
- [ ] Language: the list fills the window's height (more than five rows
      at 1920x1080), the picked language is in view
- [ ] Time & place: no alias zones (no Asia/Ulan_Bator next to
      Asia/Ulaanbaatar, no Asia/Thimbu); a sentence under the field says
      where the zone came from
- [ ] Disk: a virtual disk reads "Virtual disk", /dev/vda once, "40 GB";
      the stick the ISO booted from is not offered
- [ ] Your login: "2pac", "root", "git" and "My PC" are refused with a
      sentence and Next waits (the computer name field turns "My PC" into
      my-pc as it is typed); the password is asked twice; a username typed
      by hand survives Back and Next
- [ ] Plugins: every description is whole (no "…")
- [ ] Apps: no *From ewe* tiles; one line names Web, Files,
      Player, Viewer, Mail, Calendar, Safe, Mobile, Sync,
      Settings and Komble; no app name is cut short
- [ ] Summary: the *ewe's apps* row names the same eleven; *Erase /dev/… and
      install ewe* is in the footer, in sight at 900x640 without scrolling
- [ ] Install: a progress bar with the step in words and "n of N"; no
      `{"log":"",…}` lines in the log; Done says *ewe is installed* with
      *Restart now* in the footer; pulled cable before the start: *No
      internet connection*, *Nothing was erased*, *Back to Network*
- [ ] on the installed disk: `pacman -Q ewe-safe ewe-mobile ewe-web
      ewe-apps ewe-mail ewe-calendar ewe-settings ewe-sync komble-arch` all answer;
      `pacman -Q ewe-browser` does not; `pacman -Qi ewe-safe` says
      *Explicitly installed*; no `gnu-free-fonts` (noto-fonts claims
      Web's `ttf-font`) and no `chipass` (gnome-keyring claims
      `org.freedesktop.secrets`) — on the live session too
- [ ] as the user: `xdg-settings get default-web-browser` says
      `ewe-web.desktop`; the launcher lists Safe and Mobile with the
      other apps
- [ ] the live session: `pacman -Q ewe-browser` does not answer; the
      dock's browser is Web

## Install path

- [ ] QEMU with a blank virtio disk: run "Install ewe" (or `ewe-install`),
      minimal archinstall config, one user account
- [ ] the Plugins step lists the payload's 17 plugins, nothing pre-checked,
      each with its own glyph (Window switcher: a window, not the puzzle
      piece; Clipboard & emoji: a clipboard, not scissors);
      pick 2–3 (say the dock, clipboard, music); the Summary names them
- [ ] Apps names ewe's own apps in one line, nothing to tick (0.19; until
      0.18 Mobile was an unchecked *From ewe* tile); the Summary's
      *ewe's apps* row repeats them
- [ ] the Install screen's log follows its last line; scrolled up, it stays
      put; scrolled back to the end, it follows again
- [ ] the install log has no `error:` line and no "errors were encountered
      during the build" (0.18: `fsck.btrfs` is there for mkinitcpio), and no
      "vconsole.conf not found" warning
- [ ] installer completes; target has `[ewe]` in pacman.conf, greetd enabled,
      wayland session entry, user's home deployed (`~/.local/share/ewe`)
- [ ] on the installed disk: `ewe-plugin list` shows exactly the picked
      plugins (installed, enabled, source bundled), nothing else;
      `~/.local/state/ewe/addons-migrated` names all 17 as considered
      (nothing migrated); the dock is there only if it was picked
- [ ] `ewe-install --help` prints the plugin options; `ewe-install --addons
      ewe.dock` from tty3 works the same way (rescue path)
- [ ] for the checks below, give the installed system a guest agent
      BEFORE pressing Reboot (the target is still mounted):
      `vm.sh ga sh -c 'arch-chroot /mnt/ewe-install pacman -S --noconfirm
      qemu-guest-agent && sync && umount -R /mnt/ewe-install'`, then
      `vm.sh down && vm.sh reboot-disk` (without the sync + umount, `down`
      may cut the live system off before btrfs commits the package)
- [ ] reboot from disk: greeter lists "Ewe", login lands in the desktop
- [ ] the login screen is ewe's (0.18): Ewe Dark with the accent, Geist — not
      black and white in a fallback face — and no text on tty1 before it or
      between it and the desktop. On disk: `/etc/xdg/quickshell/ewe-greeter/
      theme-tokens.json`, five files in `/usr/share/fonts/ewe`,
      `/etc/fonts/conf.d/60-ewe-geist.conf`, and `/usr/local/bin/ewe-greeter`
      names `XKB_DEFAULT_LAYOUT` and `greeter.log`
- [ ] `pacman -Q btrfs-progs dosfstools`; `sudo mkinitcpio -P` ends without
      "errors were encountered"
- [ ] the first desktop has ewe's wallpaper (an ewe after 0.50.1):
      `~/.config/hypr/generated/wallpapers.conf` names
      `/usr/share/ewe/system/branding/wallpapers/ewe-dark.png`
- [ ] `sudo -v` works for the first user (sudo comes with pacstrap since 0.17)
- [ ] the login screen starts on the first keyboard (the password typed in
      the installer works); with two, Super+Space switches
- [ ] `localectl`: System Locale LANG + LC_TIME… = the formats; X11 Layout =
      the keyboards; VC Keymap = the first Latin one. `/etc/locale.conf`
      says the same; `locale -a` has the locale, the formats' and en_US
- [ ] with an input method: `pacman -Q fcitx5 fcitx5-<engine>`; as the
      user `ewe-conf get desktop.ime` = `{"enabled": true, "engines": […]}`;
      fcitx5 runs after sign-in, Ctrl+Space types the language (the bar's
      layout indicator shows its mark)
- [ ] with a dictionary: `pacman -Q hunspell-<x>`; `ewe-conf get
      desktop.language.spellcheck` = `["<x>", "en_US"]`
- [ ] the desktop's keyboard (`ewe-conf get desktop.input.kb_layout`) =
      the Keyboard screen's list
- [ ] apps: repo picks `pacman -Q`'d; AUR/AppImage picks in
      `~/.local/state/ewe/install-picks.json`, and Komble opens on For you
      → *Apps you picked while installing ewe* with Review…/Install
- [ ] on the installed system: `sudo pacman -Syu` works; lock screen unlocks
      with the user's password
- [ ] target is fully updated: `pacman -Qu` is empty at first boot
- [ ] first login: `journalctl -b | grep gkr-pam` shows the keyring
      unlocked/created, no "invalid"; `~/.local/share/keyrings/login.keyring`
      exists
- [ ] Welcome → Sign in to Nextcloud completes against the test mock
      (`tests/mock-nextcloud.py` in the ewe repo, `EWE_CLOUD_SERVER_INSECURE=1`)
      or a real account: the app password lands in the keyring with no
      keyring prompt, `ewe-cloud status` says signed in, `ewe-conf push`
      lands `ewe/ewe.conf` in the account
- [ ] Settings → Account: the Google card shows **Not configured** (no
      client file) — the package must ship none

## Updates

- [ ] on the previous release's installed system, `pacman -Syu` alone brings
      in the new ewe payload and the session self-refreshes at next login
