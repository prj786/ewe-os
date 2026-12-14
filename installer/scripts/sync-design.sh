#!/usr/bin/env bash
# The installer wears ewe's design system (version 3): the token layer and
# the component classes, both authored in the ewe repo (design/tokens.css,
# design/components.css) and copied verbatim — the same two files Komble's,
# ewe Settings' and ewe Sync's Tauri apps carried. Run this after they change
# in ewe; `--check` only says whether the copies are current (exit 1 when
# they are not), for the release checklist.
#
#   scripts/sync-design.sh [--check] [path/to/ewe]
set -euo pipefail
cd "$(dirname "$0")/.."
check=0
[ "${1:-}" = "--check" ] && { check=1; shift; }
ewe="${1:-../../ewe}"
[ -r "$ewe/design/tokens.css" ] || { echo "no ewe checkout at $ewe — pass its path" >&2; exit 2; }
rc=0
for f in tokens.css components.css; do
    if [ "$check" = 1 ]; then
        if cmp -s "$ewe/design/$f" "src/$f"; then echo "$f is current"; else echo "$f differs from $ewe/design/$f — run scripts/sync-design.sh" >&2; rc=1; fi
    else
        install -m644 "$ewe/design/$f" "src/$f"
        echo "copied $ewe/design/$f → src/$f"
    fi
done
exit "$rc"
