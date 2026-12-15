import { strict as assert } from "node:assert";
import { test } from "node:test";
import { getLunarYearCanChi, getVietnamClock, getVietnamTetInfo } from "./vietnam-clock";

test("Vietnam time crosses midnight independently of browser time zone", () => {
  assert.deepEqual(getVietnamClock(new Date("2026-02-16T17:00:00Z")), {
    time: "00:00:00",
    solar: "17/02/2026",
    lunar: "1/1/2026",
  });
});

test("Vietnam lunar leap month is shown", () => {
  assert.equal(getVietnamClock(new Date("2025-07-25T05:00:00Z")).lunar, "1/6/2025 (nhuận)");
});

test("Lunar Can Chi year names are computed accurately", () => {
  assert.equal(getLunarYearCanChi(2024), "Giáp Thìn");
  assert.equal(getLunarYearCanChi(2025), "Ất Tỵ");
  assert.equal(getLunarYearCanChi(2026), "Bính Ngọ");
  assert.equal(getLunarYearCanChi(2027), "Đinh Mùi");
});

test("Tet info reports Mùng 1 Tết and countdown to next Giao Thừa accurately", () => {
  // 2026-02-17 00:00:00 GMT+7 = Mùng 1 Tết Bính Ngọ 2026
  const mung1 = getVietnamTetInfo(new Date("2026-02-16T17:00:00Z"));
  assert.equal(mung1.yearCanChi, "Bính Ngọ");
  assert.equal(mung1.isTetHoliday, true);
  assert.equal(mung1.tetDayNumber, 1);
  assert.equal(mung1.countdownLabel, "Mùng 1 Tết Bính Ngọ");

  // 2027-02-05 21:30:00 GMT+7 = 2h 30m before Giao Thừa Đinh Mùi (2027-02-06 00:00 GMT+7)
  const eve = getVietnamTetInfo(new Date("2027-02-05T14:30:00Z"));
  assert.equal(eve.isTetHoliday, false);
  assert.equal(eve.daysUntilTet, 0);
  assert.equal(eve.hoursUntilTet, 2);
  assert.equal(eve.minutesUntilTet, 30);
  assert.equal(eve.countdownLabel, "Còn 2g 30p Giao Thừa");

  // 2026-12-15 12:00:00 GMT+7 -> 52 days before 2027-02-06 00:00 GMT+7
  const dec = getVietnamTetInfo(new Date("2026-12-15T05:00:00Z"));
  assert.equal(dec.yearCanChi, "Bính Ngọ");
  assert.equal(dec.nextTetCanChi, "Đinh Mùi");
  assert.equal(dec.daysUntilTet, 52);
  assert.equal(dec.countdownLabel, "Còn 52 ngày đến Tết Đinh Mùi");
});
