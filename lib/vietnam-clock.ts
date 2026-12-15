import { LunarCalendar } from "@dqcai/vn-lunar";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const HEAVENLY_STEMS = [
  "Giáp",
  "Ất",
  "Bính",
  "Đinh",
  "Mậu",
  "Kỷ",
  "Canh",
  "Tân",
  "Nhâm",
  "Quý",
] as const;

const EARTHLY_BRANCHES = [
  "Tý",
  "Sửu",
  "Dần",
  "Mão",
  "Thìn",
  "Tỵ",
  "Ngọ",
  "Mùi",
  "Thân",
  "Dậu",
  "Tuất",
  "Hợi",
] as const;

const VIETNAM_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export function getLunarYearCanChi(lunarYear: number): string {
  const stemIndex = (((lunarYear + 6) % 10) + 10) % 10;
  const branchIndex = (((lunarYear + 8) % 12) + 12) % 12;
  return `${HEAVENLY_STEMS[stemIndex]} ${EARTHLY_BRANCHES[branchIndex]}`;
}

function getVietnamCalendar(now: Date) {
  const parts = dateFormatter.formatToParts(now);
  const number = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  const day = number("day");
  const month = number("month");
  const year = number("year");
  return LunarCalendar.fromSolar(day, month, year);
}

export function getVietnamClock(now: Date) {
  const calendar = getVietnamCalendar(now);
  return {
    time: timeFormatter.format(now),
    solar: dateFormatter.format(now),
    lunar: calendar.formatLunar(),
  };
}

export interface VietnamTetInfo {
  lunarYear: number;
  yearCanChi: string;
  nextTetYear: number;
  nextTetCanChi: string;
  isTetHoliday: boolean;
  tetDayNumber: number | null;
  daysUntilTet: number;
  hoursUntilTet: number;
  minutesUntilTet: number;
  countdownLabel: string;
}

export function getVietnamTetInfo(now: Date): VietnamTetInfo {
  const calendar = getVietnamCalendar(now);
  const { day: lunarDay, month: lunarMonth, year: lunarYear, leap } = calendar.lunarDate;
  const yearCanChi = getLunarYearCanChi(lunarYear);
  const isTetHoliday = !leap && lunarMonth === 1 && lunarDay >= 1 && lunarDay <= 3;
  const tetDayNumber = isTetHoliday ? lunarDay : null;

  const nextTetYear = lunarYear + 1;
  const nextTetCanChi = getLunarYearCanChi(nextTetYear);
  const nextTetSolar = LunarCalendar.fromLunar(1, 1, nextTetYear).solarDate;
  const nextTetUtcMs =
    Date.UTC(nextTetSolar.year, nextTetSolar.month - 1, nextTetSolar.day, 0, 0, 0) -
    VIETNAM_UTC_OFFSET_MS;

  const diffMs = Math.max(0, nextTetUtcMs - now.getTime());
  const daysUntilTet = Math.floor(diffMs / DAY_MS);
  const hoursUntilTet = Math.floor((diffMs % DAY_MS) / HOUR_MS);
  const minutesUntilTet = Math.floor((diffMs % HOUR_MS) / MINUTE_MS);

  let countdownLabel: string;
  if (isTetHoliday && tetDayNumber !== null) {
    countdownLabel = `Mùng ${tetDayNumber} Tết ${yearCanChi}`;
  } else if (daysUntilTet === 0) {
    countdownLabel = `Còn ${hoursUntilTet}g ${String(minutesUntilTet).padStart(2, "0")}p Giao Thừa`;
  } else {
    countdownLabel = `Còn ${daysUntilTet} ngày đến Tết ${nextTetCanChi}`;
  }

  return {
    lunarYear,
    yearCanChi,
    nextTetYear,
    nextTetCanChi,
    isTetHoliday,
    tetDayNumber,
    daysUntilTet,
    hoursUntilTet,
    minutesUntilTet,
    countdownLabel,
  };
}
