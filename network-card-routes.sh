#!/usr/bin/bash
set -e

# Read-only snapshot of devices, IPv4 addresses, main default route and the
# effective route. Nothing here changes routing or VPN state.

LC_ALL=C nmcli -t -f DEVICE,TYPE,STATE,CONNECTION device status 2>/dev/null |
  while IFS=: read -r dev type state conn; do
    [[ -n "$dev" ]] && printf 'dev\t%s\t%s\t%s\t%s\n' "$dev" "$type" "$state" "$conn"
  done

if command -v ip >/dev/null 2>&1 && command -v jq >/dev/null 2>&1; then
  ip -j -4 addr show 2>/dev/null |
    jq -r '.[]? | . as $d | (.addr_info // [])[]? | select(.family == "inet") | ["addr", $d.ifname, (.local // "")] | @tsv' |
    while IFS=$'\t' read -r tag dev addr; do
      [[ -n "$dev" && -n "$addr" ]] && printf 'addr\t%s\t%s\n' "$dev" "$addr"
    done

  ip -j -4 route show table main 2>/dev/null |
    jq -r '.[]? | select(.dst == "default") | ["route", "main", "default", (.dev // ""), (.gateway // ""), ((.metric // "") | tostring)] | @tsv' |
    while IFS=$'\t' read -r tag table dst dev gateway metric; do
      printf 'route\t%s\t%s\t%s\t%s\t%s\n' "$table" "$dst" "$dev" "$gateway" "$metric"
    done

  ip -j -4 route get 1.1.1.1 2>/dev/null |
    jq -r '.[0]? | ["effective", (.dev // "")] | @tsv' |
    while IFS=$'\t' read -r tag dev; do
      printf 'effective\t%s\n' "$dev"
    done
fi
