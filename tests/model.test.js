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
