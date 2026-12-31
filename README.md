# Network Cards

An Omarchy shell plugin for laptops or desktops with **two Wi-Fi cards**. It replaces the stock Network bar widget and adds a card selector so each radio can connect to its own network and be powered off independently.

![Network Cards panel](preview.png)

## Features

- **Card selector**: one tab per detected Wi-Fi interface, showing each interface's name with a connected dot (`●`) or an `(off)` marker.
- **Independent connections**: the network list, password prompts, and `omarchy-network-wifi connect --interface <if>` all target the selected card, so each card can stay on a different SSID.
- **Per-card power**: the switch in the panel header turns only the selected card on or off (`nmcli device set <if> managed yes|no`). No second power button.
- **Honest status**: the header names the selected card when it is disconnected or turned off, and hides default-route stats when they do not describe the selected card.
- **No global radio toggle**: the switch is scoped to the selected card; Proton VPN and Tailscale are not modified.
- **Close resets the bar icon**: closing the panel drops the temporary card selection so the bar describes the live link again.

## Requirements

- Omarchy 4.5 / 4.6+ with Quickshell and NetworkManager.
- The built-in `omarchy-network-wifi`, `omarchy-network-status`, and `omarchy-network-band` helpers that ship with Omarchy.
- Two or more Wi-Fi interfaces, discovered automatically at runtime. No interface names are hardcoded: each card is labeled with its interface name.
- No extra packages, no root access, and no configuration files are written by the plugin.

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

Restore the stock widget if it was replaced:

```bash
omarchy plugin enable omarchy.network
```

## Usage

- **Switch card**: click the interface tab at the top of the panel. The panel reloads the network list for that interface.
- **Connect**: pick a network in the selected card's list. Passwords and enterprise credentials are entered in the panel and sent over stdin.
- **Power off / on**: use the switch in the header. Turning a card off marks it unmanaged in NetworkManager and hides its network list; turning it back on restores management.
- **Disconnect / forget**: use the row action or keyboard navigation in the selected card's list.
- **Keyboard**: `r` rescans, `w` toggles the selected card's power, `Esc` closes.

## Limitations

- The statistics grid (ping, IP, gateway, throughput) still comes from `omarchy-network-status --verbose`, which reports the system default route. With a VPN active, those numbers can describe the VPN interface rather than the selected Wi-Fi card. Per-card statistics are a planned improvement.
- Cards are labeled with their kernel interface names. Friendly aliases or automatic hardware labels are a planned improvement.
- Turning a card off uses NetworkManager's `managed` flag. Profiles stay saved and are picked up when the card is managed again.

## Credits and License

Based on the built-in Omarchy Network plugin (`omarchy.network`), cloned and extended for multi-card setups. Distributed under the MIT license; see [LICENSE](LICENSE).
