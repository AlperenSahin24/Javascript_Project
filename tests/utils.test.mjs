import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { calculateDistanceKm, filterSpaces, validateSpace } from "../js/utils.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const spacesPath = path.resolve(__dirname, "../data/spaces.json");
const spaces = JSON.parse(fs.readFileSync(spacesPath, "utf-8"));

test("data/spaces.json contains valid study space entries with unique IDs", () => {
  assert.ok(Array.isArray(spaces), "spaces.json must be an array");
  assert.ok(spaces.length > 0, "spaces.json must not be empty");

  const ids = new Set();
  for (const space of spaces) {
    const errors = validateSpace(space);
    assert.deepEqual(errors, [], `Validation failed for ${space.id}: ${errors.join(", ")}`);
    assert.equal(ids.has(space.id), false, `Duplicate id found: ${space.id}`);
    ids.add(space.id);
    assert.equal(space.freeEntry, true, `All listed spaces must have freeEntry: true (${space.id})`);
  }
});

test("calculateDistanceKm computes accurate Haversine distance", () => {
  // Approximate distance between Taksim (41.0369, 28.9850) and Kadikoy (40.9909, 29.0293) is ~6.3 km
  const dist = calculateDistanceKm(41.0369, 28.985, 40.9909, 29.0293);
  assert.ok(dist > 5.5 && dist < 7.5, `Expected ~6.3 km, got ${dist}`);
  assert.equal(calculateDistanceKm(41.0, 29.0, 41.0, 29.0), 0);
});

test("filterSpaces filters by district, query, and amenities", () => {
  const open24 = filterSpaces(spaces, { open24h: true });
  assert.ok(open24.length >= 1);
  assert.ok(open24.every((s) => s.open24h));

  const beyoglu = filterSpaces(spaces, { district: "Beyoğlu" });
  assert.ok(beyoglu.length >= 1);
  assert.ok(beyoglu.every((s) => s.district === "Beyoğlu"));

  const queryMatch = filterSpaces(spaces, { query: "rami" });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, "rami-kutuphanesi");
});
