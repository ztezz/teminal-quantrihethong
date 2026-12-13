import { strict as assert } from "node:assert";
import { test } from "node:test";
import { getVietnamClock } from "./vietnam-clock";

test("Vietnam time crosses midnight independently of browser time zone", () => {
  assert.deepEqual(getVietnamClock(new Date("2026-02-16T17:00:00Z")), {
    time: "00:00:00", solar: "17/02/2026", lunar: "1/1/2026",
  });
});

test("Vietnam lunar leap month is shown", () => {
  assert.equal(getVietnamClock(new Date("2025-07-25T05:00:00Z")).lunar, "1/6/2025 (nhuận)");
});
