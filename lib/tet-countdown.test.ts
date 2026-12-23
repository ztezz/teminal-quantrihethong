import assert from "node:assert/strict";
import test from "node:test";
import {
  NEW_YEAR_2027_TARGET_MS,
  TET_2027_TARGET_MS,
  calculateTetCountdown,
  createDemoTet2027Preset,
  formatVietnamFullDate,
  getSolarNewYear2027Preset,
  getTet2027Preset,
  padTwo,
} from "./tet-countdown";

test("calculateTetCountdown returns exact breakdown before Tet 2027", () => {
  // 2 days, 3 hours, 4 minutes, 5 seconds before 2027-02-06T00:00:00+07:00
  const offsetMs = ((2 * 24 + 3) * 60 + 4) * 60 * 1000 + 5 * 1000;
  const snapshot = calculateTetCountdown(TET_2027_TARGET_MS - offsetMs);

  assert.equal(snapshot.isArrived, false);
  assert.equal(snapshot.days, 2);
  assert.equal(snapshot.hours, 3);
  assert.equal(snapshot.minutes, 4);
  assert.equal(snapshot.seconds, 5);
  assert.equal(snapshot.totalMs, offsetMs);
});

test("calculateTetCountdown stops at zero when Tet 2027 arrives or passes", () => {
  const exact = calculateTetCountdown(TET_2027_TARGET_MS);
  assert.deepEqual(exact, {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalMs: 0,
    isArrived: true,
  });

  const after = calculateTetCountdown(TET_2027_TARGET_MS + 60_000);
  assert.deepEqual(after, {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalMs: 0,
    isArrived: true,
  });
});

test("getTet2027Preset and getSolarNewYear2027Preset use Dinh Mui 2027 metadata", () => {
  const lunarPreset = getTet2027Preset();
  assert.equal(lunarPreset.year, 2027);
  assert.equal(lunarPreset.canChi, "Đinh Mùi");
  assert.equal(lunarPreset.targetMs, TET_2027_TARGET_MS);

  const solarPreset = getSolarNewYear2027Preset();
  assert.equal(solarPreset.year, 2027);
  assert.equal(solarPreset.targetMs, NEW_YEAR_2027_TARGET_MS);
});

test("createDemoTet2027Preset sets target 10 seconds ahead", () => {
  const base = Date.parse("2026-12-23T08:00:00+07:00");
  const demo = createDemoTet2027Preset(base, 10);
  const snap = calculateTetCountdown(base, demo.targetMs);
  assert.equal(snap.isArrived, false);
  assert.equal(snap.seconds, 10);
});

test("formatVietnamFullDate and padTwo format Vietnamese date and digits", () => {
  const formatted = formatVietnamFullDate(new Date("2027-02-06T00:00:00+07:00"));
  assert.match(formatted, /06\/02\/2027/);
  assert.equal(padTwo(7), "07");
  assert.equal(padTwo(24), "24");
});
