const test = require("node:test");
const assert = require("node:assert/strict");
const Model = require("../Model.js");

test("parseCardAliases reads comma-separated iface=label pairs", () => {
  assert.deepEqual(Model.parseCardAliases("wlan0=Internal, wlan1=USB"), {
    wlan0: "Internal",
    wlan1: "USB"
  });
});

test("parseCardAliases ignores empty or malformed pairs", () => {
  assert.deepEqual(Model.parseCardAliases(""), {});
  assert.deepEqual(Model.parseCardAliases("=x, y=, junk, a=Build "), { a: "Build" });
  assert.deepEqual(Model.parseCardAliases("  wlan0 = Internal  "), { wlan0: "Internal" });
});

test("parseCardAliases keeps the last label for a repeated interface", () => {
  assert.deepEqual(Model.parseCardAliases("wlan0=Old, wlan0=New"), { wlan0: "New" });
});

test("formatCardAliases skips empty labels and round-trips", () => {
  const raw = Model.formatCardAliases({ wlan0: "Internal", wlan1: "USB", wlan2: "  " });
  assert.equal(raw, "wlan0=Internal, wlan1=USB");
  assert.deepEqual(Model.parseCardAliases(raw), { wlan0: "Internal", wlan1: "USB" });
  assert.equal(Model.formatCardAliases(null), "");
});

test("cardLabel prefers an alias and falls back to the interface name", () => {
  assert.equal(Model.cardLabel("wlan0", "wlan0=Internal, wlan1=USB"), "Internal");
  assert.equal(Model.cardLabel("wlan1", { wlan1: "USB" }), "USB");
  assert.equal(Model.cardLabel("wlan2", "wlan0=Internal, wlan1=USB"), "wlan2");
  assert.equal(Model.cardLabel("wlan0", "wlan0=  "), "wlan0");
  assert.equal(Model.cardLabel("", "wlan0=Internal"), "");
});

function clampCardIndex(index, count) {
  if (count < 1) return 0;
  return Math.max(0, Math.min(count - 1, index));
}

test("keyboard card index stays within available cards", () => {
  assert.equal(clampCardIndex(-1, 2), 0);
  assert.equal(clampCardIndex(1, 2), 1);
  assert.equal(clampCardIndex(8, 2), 1);
  assert.equal(clampCardIndex(0, 0), 0);
});

test("selected-interface guard rejects VPN and other Wi-Fi cards", () => {
  assert.equal(Model.matchesSelectedInterface({ iface: "wlp0s29u1u3" }, "wlp0s29u1u3"), true);
  assert.equal(Model.matchesSelectedInterface({ iface: "tailscale0" }, "wlp0s29u1u3"), false);
  assert.equal(Model.matchesSelectedInterface({ iface: "wlp6s0" }, "wlp0s29u1u3"), false);
  assert.equal(Model.matchesSelectedInterface({}, "wlp0s29u1u3"), false);
  assert.equal(Model.matchesSelectedInterface({ iface: "wlp0s29u1u3" }, ""), false);
});

const routeFixture = [
  "dev\twlp0s29u1u3\twifi\tconnected\tWIFI_HOME",
  "dev\tproton0\twireguard\tconnected\tProtonVPN US-FREE#113",
  "dev\ttailscale0\ttun\tconnected (externally)\ttailscale0",
  "dev\twlp6s0\twifi\tdisconnected\t",
  "addr\twlp0s29u1u3\t192.168.1.105",
  "addr\tproton0\t10.2.0.2",
  "addr\ttailscale0\t100.104.134.97",
  "route\tmain\tdefault\twlp0s29u1u3\t192.168.1.1\t600",
  "effective\tproton0"
].join("\n");

test("buildRouteSummary maps VPNs to their physical underlay and IP", () => {
  const summary = Model.buildRouteSummary(routeFixture);
  assert.equal(summary.available, true);
  assert.equal(summary.defaultDev, "wlp0s29u1u3");
  assert.equal(summary.defaultGw, "192.168.1.1");
  assert.equal(summary.effectiveDev, "proton0");
  assert.deepEqual(summary.vpns.map(v => [v.name, v.ip, v.underlay]), [
    ["proton0", "10.2.0.2", "wlp0s29u1u3"],
    ["tailscale0", "100.104.134.97", "wlp0s29u1u3"]
  ]);
});

test("buildRouteSummary without VPNs keeps plain Wi-Fi defaults", () => {
  const summary = Model.buildRouteSummary([
    "dev\twlan0\twifi\tconnected\tHOME",
    "addr\twlan0\t192.168.0.2",
    "route\tmain\tdefault\twlan0\t192.168.0.1\t600",
    "effective\twlan0"
  ].join("\n"));
  assert.equal(summary.defaultDev, "wlan0");
  assert.deepEqual(summary.vpns, []);
});

test("buildRouteSummary ignores disconnected tunnels", () => {
  const summary = Model.buildRouteSummary([
    "dev\twlan0\twifi\tconnected\tHOME",
    "dev\tproton0\twireguard\tdisconnected\tProton",
    "route\tmain\tdefault\twlan0\t192.168.0.1\t600"
  ].join("\n"));
  assert.deepEqual(summary.vpns, []);
});

test("filterRouteSummary keeps only routes leaving through the selected interface", () => {
  const summary = Model.buildRouteSummary(routeFixture);
  const usb = Model.filterRouteSummary(summary, "wlp0s29u1u3");
  assert.equal(usb.available, true);
  assert.equal(usb.active, true);
  assert.equal(usb.effectiveDev, "proton0");
  assert.deepEqual(usb.vpns.map(v => v.name), ["proton0", "tailscale0"]);
  const internal = Model.filterRouteSummary(summary, "wlp6s0");
  assert.equal(internal.available, false);
  assert.equal(internal.active, false);
  assert.equal(internal.effectiveDev, "");
  assert.deepEqual(internal.vpns, []);
});

test("filterRouteSummary without VPNs marks the active Wi-Fi card", () => {
  const summary = Model.buildRouteSummary([
    "dev\twlan0\twifi\tconnected\tHOME",
    "dev\twlan1\twifi\tconnected\tOFFICE",
    "route\tmain\tdefault\twlan0\t192.168.0.1\t600",
    "effective\twlan0"
  ].join("\n"));
  const wlan0 = Model.filterRouteSummary(summary, "wlan0");
  assert.equal(wlan0.available, true);
  assert.equal(wlan0.active, true);
  assert.equal(wlan0.effectiveDev, "wlan0");
  const wlan1 = Model.filterRouteSummary(summary, "wlan1");
  assert.equal(wlan1.available, false);
  assert.equal(wlan1.active, false);
});
