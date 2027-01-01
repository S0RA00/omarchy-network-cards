#!/usr/bin/bash
set -e

# Read-only snapshot of devices, IPv4 policy rules, routes and the effective
# route. Nothing here changes routing or VPN state.

LC_ALL=C nmcli -t -f DEVICE,TYPE,STATE,CONNECTION device status 2>/dev/null |
  while IFS=: read -r dev type state conn; do
    [[ -n "$dev" ]] && printf 'dev\t%s\t%s\t%s\t%s\n' "$dev" "$type" "$state" "$conn"
  done

if command -v ip >/dev/null 2>&1 && command -v jq >/dev/null 2>&1; then
  ip -j -4 rule show 2>/dev/null |
    jq -r '.[]? | ["rule", (.priority // ""), (.table // ""), (.action // ""), (.fwmark // "")] | @tsv' |
    while IFS=$'\t' read -r tag prio table action fwmark; do
      printf 'rule\t%s\t%s\t%s\t%s\n' "$prio" "$table" "$action" "$fwmark"
    done

  ip -j -4 route show table all 2>/dev/null |
    jq -r '.[]? | ["route", (.table // "main"), (.dst // "default"), (.dev // ""), (.gateway // ""), ((.metric // "") | tostring)] | @tsv' |
    while IFS=$'\t' read -r tag table dst dev gateway metric; do
      printf 'route\t%s\t%s\t%s\t%s\t%s\n' "$table" "$dst" "$dev" "$gateway" "$metric"
    done

  ip -j -4 route get 1.1.1.1 2>/dev/null |
    jq -r '.[0]? | ["effective", (.dev // ""), ((.table // "main") | tostring)] | @tsv' |
    while IFS=$'\t' read -r tag dev table; do
      printf 'effective\t%s\t%s\n' "$dev" "$table"
    done
fi
