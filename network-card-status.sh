#!/usr/bin/bash
set -e

iface=${1:-}
[[ -n "$iface" && -d "/sys/class/net/$iface" ]] || exit 0

nm=$(LC_ALL=C nmcli -t -f GENERAL.STATE,GENERAL.CONNECTION,IP4.ADDRESS,IP4.GATEWAY device show "$iface" 2>/dev/null || true)
state=$(awk -F: '/^GENERAL.STATE:/ { sub(/^GENERAL.STATE:/, ""); print; exit }' <<<"$nm")
if [[ "$state" != 100* ]]; then exit 0; fi

ssid=$(awk -F: '/^GENERAL.CONNECTION:/ { sub(/^GENERAL.CONNECTION:/, ""); print; exit }' <<<"$nm")
ip=$(awk -F: '/^IP4.ADDRESS/ { sub(/^.*:/, ""); sub(/\/.*$/, ""); print; exit }' <<<"$nm")
gateway=$(awk -F: '/^IP4.GATEWAY:/ { sub(/^IP4.GATEWAY:/, ""); print; exit }' <<<"$nm")

printf 'iface\t%s\n' "$iface"
printf 'type\twifi\n'
printf 'ssid\t%s\n' "${ssid:-$iface}"
[[ -n "$ip" ]] && printf 'ip\t%s\n' "$ip"
[[ -n "$gateway" ]] && printf 'gateway\t%s\n' "$gateway"

prefix=$(LC_ALL=C ip -j -4 addr show dev "$iface" 2>/dev/null | jq -r '.[0].addr_info[]? | select(.family == "inet") | .prefixlen // ""' 2>/dev/null | head -n1)
[[ -n "$prefix" ]] && printf 'prefix\t%s\n' "$prefix"

ipv6=$(LC_ALL=C ip -j -6 addr show dev "$iface" 2>/dev/null | jq -r '.[0].addr_info[]? | select(.family == "inet6" and .scope == "global") | .local // ""' 2>/dev/null | head -n1)
[[ -n "$ipv6" ]] && printf 'ipv6\t%s\n' "$ipv6"

[[ -r "/sys/class/net/$iface/statistics/rx_bytes" ]] && printf 'rx_bytes\t%s\n' "$(cat "/sys/class/net/$iface/statistics/rx_bytes")"
[[ -r "/sys/class/net/$iface/statistics/tx_bytes" ]] && printf 'tx_bytes\t%s\n' "$(cat "/sys/class/net/$iface/statistics/tx_bytes")"

if command -v iw >/dev/null 2>&1; then
  link=$(iw dev "$iface" link 2>/dev/null || true)
  if [[ -n "$link" ]]; then
    freq=$(awk '/freq:/ { print $2; exit }' <<<"$link")
    signal=$(awk '/signal:/ { print $2; exit }' <<<"$link")
    bitrate=$(awk '/tx bitrate:/ { print $3, $4; exit }' <<<"$link")
    [[ -n "$freq" ]] && printf 'freq\t%s\n' "$freq"
    [[ -n "$signal" ]] && printf 'signal_dbm\t%s\n' "$signal"
    [[ -n "$bitrate" ]] && printf 'bitrate\t%s\n' "$bitrate"
  fi
fi

ping_ms() {
  command -v ping >/dev/null 2>&1 || return
  LC_ALL=C ping -n -I "$iface" -c 1 -W 1 "$1" 2>/dev/null |
    awk -F'time[=<]' '/time[=<]/ { split($2, p, " "); print p[1]; exit }'
}

if [[ -n "$gateway" ]]; then
  printf 'router_ping_ms\t%s\n' "$(ping_ms "$gateway")"
fi
printf 'internet_ping_ms\t%s\n' "$(ping_ms 1.1.1.1)"
