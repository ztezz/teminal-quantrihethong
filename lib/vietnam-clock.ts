import { LunarCalendar } from "@dqcai/vn-lunar";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric",
});
const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

export function getVietnamClock(now: Date) {
  const parts = dateFormatter.formatToParts(now);
  const number = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  const day = number("day"), month = number("month"), year = number("year");
  const calendar = LunarCalendar.fromSolar(day, month, year);
  return {
    time: timeFormatter.format(now),
    solar: dateFormatter.format(now),
    lunar: calendar.formatLunar(),
  };
}
