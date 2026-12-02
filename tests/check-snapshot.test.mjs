import assert from "node:assert/strict";
import { test } from "node:test";
import existing from "../checks.json" with { type: "json" };
import { parseCheckSnapshot } from "../lib/check-snapshot.ts";

const siteIds = Object.keys(existing.results);
const firstId = siteIds[0];
const secondId = siteIds[1];

test("reads the records in a saved snapshot", () => {
  const snapshot = parseCheckSnapshot(existing, siteIds);
  assert.equal(snapshot.generatedAt, existing.generatedAt);
  assert.equal(snapshot.missingCount, 0);
  assert.deepEqual(Object.keys(snapshot.results), siteIds);
});

test("retains valid records when a catalog entry is missing or malformed", () => {
  const results = {
    [firstId]: existing.results[firstId],
    [secondId]: { ...existing.results[secondId], finalUrl: {} },
    retired: { ...existing.results[secondId], id: "retired" },
  };
  const snapshot = parseCheckSnapshot({ ...existing, results }, siteIds);
  assert.deepEqual(Object.keys(snapshot.results), [firstId]);
  assert.equal(snapshot.missingCount, siteIds.length - 1);
});

test("rejects unusable snapshots so the page can retain its previous result", () => {
  assert.throws(() => parseCheckSnapshot({ ...existing, generatedAt: 20261201 }, siteIds), /格式异常/);
  assert.throws(() => parseCheckSnapshot({ ...existing, results: [] }, siteIds), /格式异常/);
  assert.throws(() => parseCheckSnapshot({ ...existing, results: {} }, siteIds), /没有可用记录/);
});
