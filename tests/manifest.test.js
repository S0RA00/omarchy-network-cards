const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const repo = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(repo, "manifest.json"), "utf8"));

test("manifest has the marketplace-required files and entry point", () => {
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.id, "io.github.s0ra00.network-cards");
  assert.equal(manifest.license, "MIT");
  assert.ok(manifest.kinds.includes("bar-widget"));
  assert.ok(fs.existsSync(path.join(repo, "LICENSE")));
  assert.ok(fs.existsSync(path.join(repo, "README.md")));
  assert.ok(fs.existsSync(path.join(repo, "preview.png")));
  assert.ok(fs.existsSync(path.join(repo, manifest.entryPoints.barWidget)));
});

test("bar widget schema exposes cardAliases", () => {
  const keys = manifest.barWidget.schema.map((entry) => entry.key);
  assert.ok(keys.includes("cardAliases"));
});
