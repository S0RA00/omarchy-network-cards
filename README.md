# Network Cards

An Omarchy shell plugin for laptops or desktops with **two or more Wi-Fi cards**. It replaces the stock Network bar widget and adds a card selector so each radio can connect to its own network and be powered off independently.

![Network Cards panel](preview.png)

## Features

- **Card selector**: one tab per detected Wi-Fi interface, showing each interface's name (or your custom name) with a connected dot (`●`) or an `(off)` marker.
- **Custom card names**: click the pencil button beside the tabs to rename the selected card (for example `Internal` or `USB`). The real interface name stays in the tooltip and in the editor hint.
- **Independent connections**: the network list, password prompts, and `omarchy-network-wifi connect --interface <if>` all target the selected card, so each card can stay on a different SSID.
- **Per-card power**: the switch in the panel header turns only the selected card on or off (`nmcli device set <if> managed yes|no`). No second power button.
- **Per-card band**: the band selector reads and pins the band of the selected card's active profile (`network-card-band.sh <iface> [auto|2.4|5|6]`), never another card's link.
- **Per-card statistics**: ping, packet loss, throughput, traffic counters, IP and gateway come from the selected Wi-Fi card itself (`network-card-status.sh <iface>`), never from the default route, Proton VPN or Tailscale.
- **Routes and VPN inspection (read-only)**: scoped to the selected interface. For the active card it shows the default route, the public IP with its city and country, and each VPN tunnel leaving through that card with its interface IP. Other cards hide the section. Nothing here changes VPN, tunnel or routing state.
- **No global radio toggle**: the switch is scoped to the selected card; Proton VPN and Tailscale are not modified.
- **Close resets the bar icon**: closing the panel drops the temporary card selection so the bar describes the live link again.

## Requirements

- Omarchy with the Quickshell shell and NetworkManager (tested on Omarchy `4.0.0.alpha`).
- The built-in `omarchy-network-wifi` helper that ships with Omarchy, plus standard `ip`, `nmcli`, `iw`, `jq`, `curl` and `ping`. Band selection uses the plugin's own `network-card-band.sh`.
- One or more Wi-Fi interfaces, discovered automatically at runtime. No interface names are hardcoded: each card is labeled with its interface name or your custom name.
- No extra packages and no sudo. The plugin keeps no config file of its own; card names are saved in Omarchy's `~/.config/omarchy/shell.json` when you set them.

## Install

```bash
omarchy plugin add https://github.com/S0RA00/omarchy-network-cards --enable
```

Or use **Setup → Plugins → Add** in the Omarchy menu. Then click the Wi-Fi icon in the bar and use the tabs to switch cards.

> Plugins run as unsandboxed code inside `omarchy-shell`. Read `Panel.qml`, `Model.js`, and `manifest.json` before enabling a third-party plugin.

## Update

```bash
omarchy plugin update io.github.s0ra00.network-cards
```

## Remove

```bash
omarchy plugin remove io.github.s0ra00.network-cards
```

`omarchy plugin remove` disables the plugin and restores the stock Network widget (`omarchy.network`) in its place, because the manifest declares `clonedFrom`.

## Usage

- **Switch card**: click the interface tab at the top of the panel. The panel reloads the network list for that interface.
- **Name your cards**: click the pencil button next to the tabs, type a friendly name for the selected card and press Enter (or click the check button). Leave it empty to show the interface name again.
- **Connect**: pick a network in the selected card's list. Passwords and enterprise credentials are entered in the panel and sent over stdin.
- **Power off / on**: use the switch in the header. Turning a card off marks it unmanaged in NetworkManager and hides its network list; turning it back on restores management.
- **Disconnect / forget**: use the row action or keyboard navigation in the selected card's list.
- **Keyboard**: `h`/`l` or arrows move between cards, `Enter` activates the selected card, `N` renames it, `r` rescans, `w` toggles its power, `Esc` closes.

## Card names

Cards are detected at runtime, so no interface names are built in. To see which interface is which on your machine:

```bash
nmcli device status
```

Rows with type `wifi` are your cards (for example `wlan0` or `wlan1`). The fastest way to name them is the pencil button in the panel: select a card tab, click the pencil, type a name such as `Internal`, `USB`, or `Wi-Fi 6`, and press Enter. Names are stored per interface in `~/.config/omarchy/shell.json` under the widget entry (`cardAliases`), so they survive updates and do not touch system files.

You can also set them from a terminal:

```bash
omarchy bar set io.github.s0ra00.network-cards cardAliases "wlan0=Internal, wlan1=USB"
```

Check the stored value with:

```bash
omarchy bar get io.github.s0ra00.network-cards cardAliases
```

The tooltip on each tab always shows the real interface name. Cards without a custom name show their interface name.

## Limitations

- Per-card statistics read `ip`, `nmcli`, `iw`, `/sys/class/net/<iface>/statistics` and `ping -I <iface>` for the selected card. The routes section is an inspection view only (`network-card-routes.sh`): it reports kernel state and never assigns, enables or disables a VPN, kill switch or policy rule. The public IP, city and country are queried from `https://ipwho.is` every 30 seconds while the panel is open on the active card.
- Turning a card off uses NetworkManager's `managed` flag. Profiles stay saved and are picked up when the card is managed again.

## Credits and License

Based on the built-in Omarchy Network plugin (`omarchy.network`), cloned and extended for multi-card setups. Distributed under the MIT license; see [LICENSE](LICENSE).
