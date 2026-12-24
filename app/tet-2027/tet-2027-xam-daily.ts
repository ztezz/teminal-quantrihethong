import { getVietnamClock } from "@/lib/vietnam-clock";
import { TET_2027_XAM_STICKS, type Tet2027XamStick, type XamRank } from "./tet-2027-xam-data";

const DAILY_HISTORY_STORAGE_KEY = "tet2027_xin_xam_daily_history_v2";
const LEGACY_FIRST_DRAW_KEY = "tet2027_xin_xam_first_draw_v1";
const MAX_HISTORY_DAYS = 30;

const VN_DATE_KEY_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const VN_WEEKDAY_FMT = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  weekday: "long",
});

const VN_HM_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export interface DailyXamRecord {
  dateKey: string; // YYYY-MM-DD (Asia/Ho_Chi_Minh)
  stickId: number;
  drawnAt: number;
  solarLabel: string;
  lunarLabel: string;
}

export interface DailyFortuneInsight {
  overallScore: number;
  moodLabel: string;
  workScore: number;
  wealthScore: number;
  loveScore: number;
  healthScore: number;
  goldenHours: string;
  doToday: string;
  avoidToday: string;
}

const GOLDEN_HOUR_PAIRS: ReadonlyArray<string> = [
  "07:00 – 09:00 (Giờ Thìn) · 15:00 – 17:00 (Giờ Thân)",
  "09:00 – 11:00 (Giờ Tỵ) · 17:00 – 19:00 (Giờ Dậu)",
  "05:00 – 07:00 (Giờ Mão) · 11:00 – 13:00 (Giờ Ngọ)",
  "09:00 – 11:00 (Giờ Tỵ) · 19:00 – 21:00 (Giờ Tuất)",
  "07:00 – 09:00 (Giờ Thìn) · 13:00 – 15:00 (Giờ Mùi)",
  "11:00 – 13:00 (Giờ Ngọ) · 15:00 – 17:00 (Giờ Thân)",
];

const DO_TODAY_TIPS: ReadonlyArray<string> = [
  "Chủ động xử lý việc quan trọng nhất trong buổi sáng để đón luồng khí hanh thông.",
  "Gửi một lời hỏi thăm ấm áp đến người thân, đối tác hoặc đồng nghiệp cũ — dễ gặp tin vui bất ngờ.",
  "Rà soát kế hoạch tài chính, sắp xếp lại bàn làm việc gọn gàng để kích hoạt năng lượng tích cực.",
  "Mạnh dạn đề xuất ý tưởng mới hoặc chốt lịch hẹn quan trọng trong khung giờ hoàng đạo.",
  "Dành 15 phút tĩnh tâm, đi bộ nhẹ hoặc thưởng trà giúp đầu óc sáng suốt khi ra quyết định.",
  "Giữ chữ tín trong từng việc nhỏ hôm nay — quý nhân sẽ để ý và nâng đỡ khi cần.",
  "Ưu tiên hoàn thiện dứt điểm việc còn dang dở trước khi mở thêm đầu việc mới.",
];

const AVOID_TODAY_TIPS: ReadonlyArray<string> = [
  "Tránh tranh luận nóng nảy hay phản hồi vội vàng khi chưa đủ thông tin.",
  "Hạn chế chi tiêu theo cảm hứng; nên cân nhắc kỹ trước các khoản mua sắm lớn.",
  "Không nên ôm đồm quá nhiều việc cùng lúc kẻo phân tán năng lượng vào cuối ngày.",
  "Tránh thức quá khuya hoặc bỏ bữa — giữ nhịp sinh học ổn định giúp vận khí bền hơn.",
  "Kiểm tra kỹ con số, giấy tờ và lịch hẹn trước khi xác nhận để tránh sai sót nhỏ.",
  "Đừng để lời nhận xét thoáng qua làm lung lay kế hoạch bạn đã chuẩn bị kỹ.",
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getVietnamDateKey(now: Date = new Date()): string {
  return VN_DATE_KEY_FMT.format(now);
}

export function formatVietnamTodayHeader(now: Date = new Date()): {
  dateKey: string;
  weekday: string;
  solar: string;
  lunar: string;
} {
  const clock = getVietnamClock(now);
  const rawWeekday = VN_WEEKDAY_FMT.format(now);
  const weekday = rawWeekday.charAt(0).toUpperCase() + rawWeekday.slice(1);
  return {
    dateKey: getVietnamDateKey(now),
    weekday,
    solar: clock.solar,
    lunar: clock.lunar,
  };
}

export function formatShortDayMonth(dateKey: string): string {
  const parts = dateKey.split("-");
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

export function getTimeUntilVietnamMidnight(now: Date = new Date()): string {
  const hm = VN_HM_FMT.format(now).split(":");
  const hours = Number.parseInt(hm[0] ?? "0", 10);
  const mins = Number.parseInt(hm[1] ?? "0", 10);
  const totalRemainingMins = Math.max(1, 24 * 60 - (hours * 60 + mins));
  const remH = Math.floor(totalRemainingMins / 60);
  const remM = totalRemainingMins % 60;
  if (remH <= 0) return `Còn ${remM} phút nữa mở quẻ ngày mai`;
  return `Còn ${remH} giờ ${remM} phút nữa mở quẻ ngày mai`;
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map((v) => Number.parseInt(v, 10));
  if (!y || !m || !d) return "";
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  const py = dt.getUTCFullYear();
  const pm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const pd = String(dt.getUTCDate()).padStart(2, "0");
  return `${py}-${pm}-${pd}`;
}

export function computeDailyStreak(
  history: readonly DailyXamRecord[],
  todayKey: string,
): number {
  if (history.length === 0) return 0;
  const keySet = new Set(history.map((item) => item.dateKey));
  let cursor = keySet.has(todayKey) ? todayKey : getPreviousDateKey(todayKey);
  let streak = 0;
  while (cursor && keySet.has(cursor)) {
    streak += 1;
    cursor = getPreviousDateKey(cursor);
  }
  return streak;
}

export function readDailyXamHistory(): DailyXamRecord[] {
  if (typeof window === "undefined") return [];
  const byDate = new Map<string, DailyXamRecord>();

  try {
    const raw = window.localStorage.getItem(DAILY_HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (
            item &&
            typeof item === "object" &&
            typeof (item as DailyXamRecord).dateKey === "string" &&
            typeof (item as DailyXamRecord).stickId === "number"
          ) {
            const rec = item as DailyXamRecord;
            if (TET_2027_XAM_STICKS.some((s) => s.id === rec.stickId)) {
              byDate.set(rec.dateKey, rec);
            }
          }
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }

  // Migrate legacy first-draw-today record if present and not yet in v2 history
  try {
    const legacyRaw = window.localStorage.getItem(LEGACY_FIRST_DRAW_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as { dateKey?: string; stickId?: number };
      if (
        typeof legacy.dateKey === "string" &&
        typeof legacy.stickId === "number" &&
        !byDate.has(legacy.dateKey) &&
        TET_2027_XAM_STICKS.some((s) => s.id === legacy.stickId)
      ) {
        const info = formatVietnamTodayHeader();
        byDate.set(legacy.dateKey, {
          dateKey: legacy.dateKey,
          stickId: legacy.stickId,
          drawnAt: Date.now(),
          solarLabel: info.dateKey === legacy.dateKey ? info.solar : formatShortDayMonth(legacy.dateKey),
          lunarLabel: info.dateKey === legacy.dateKey ? info.lunar : "",
        });
      }
    }
  } catch {
    // Ignore legacy migration errors
  }

  return Array.from(byDate.values())
    .sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1))
    .slice(0, MAX_HISTORY_DAYS);
}

export function saveDailyXamRecord(record: DailyXamRecord): DailyXamRecord[] {
  const existing = readDailyXamHistory();
  const map = new Map<string, DailyXamRecord>();
  for (const item of existing) {
    map.set(item.dateKey, item);
  }
  // Keep the first official draw for that dateKey
  if (!map.has(record.dateKey)) {
    map.set(record.dateKey, record);
  }
  const next = Array.from(map.values())
    .sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1))
    .slice(0, MAX_HISTORY_DAYS);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DAILY_HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  }
  return next;
}

export function findStickById(stickId: number): Tet2027XamStick | null {
  return TET_2027_XAM_STICKS.find((item) => item.id === stickId) ?? null;
}

function getBaseScoreForRank(rank: XamRank): { min: number; span: number; mood: string } {
  switch (rank) {
    case "THƯỢNG THƯỢNG":
      return { min: 91, span: 8, mood: "Đại Cát · Vượng Khí" };
    case "THƯỢNG CÁT":
      return { min: 82, span: 10, mood: "Hanh Thông · Khởi Sắc" };
    case "TRUNG CÁT":
      return { min: 74, span: 10, mood: "Bình An · Vững Vàng" };
    default:
      return { min: 66, span: 10, mood: "Tĩnh Tâm · Chậm Mà Chắc" };
  }
}

export function buildDailyFortuneInsight(
  dateKey: string,
  stick: Tet2027XamStick,
): DailyFortuneInsight {
  const h1 = hashSeed(`${dateKey}:${stick.id}:overall`);
  const h2 = hashSeed(`${dateKey}:${stick.id}:work`);
  const h3 = hashSeed(`${dateKey}:${stick.id}:wealth`);
  const h4 = hashSeed(`${dateKey}:${stick.id}:love`);
  const h5 = hashSeed(`${dateKey}:${stick.id}:health`);

  const base = getBaseScoreForRank(stick.rank);
  const overallScore = Math.min(99, base.min + (h1 % base.span));

  const clampMetric = (val: number) => Math.max(58, Math.min(99, val));
  const workBoost = stick.category === "career" ? 6 : 0;
  const wealthBoost = stick.category === "wealth" ? 6 : 0;
  const loveBoost = stick.category === "love" || stick.category === "family" ? 6 : 0;

  return {
    overallScore,
    moodLabel: base.mood,
    workScore: clampMetric(overallScore - 6 + (h2 % 13) + workBoost),
    wealthScore: clampMetric(overallScore - 7 + (h3 % 14) + wealthBoost),
    loveScore: clampMetric(overallScore - 6 + (h4 % 13) + loveBoost),
    healthScore: clampMetric(overallScore - 4 + (h5 % 11)),
    goldenHours: GOLDEN_HOUR_PAIRS[h1 % GOLDEN_HOUR_PAIRS.length],
    doToday: DO_TODAY_TIPS[h2 % DO_TODAY_TIPS.length],
    avoidToday: AVOID_TODAY_TIPS[h3 % AVOID_TODAY_TIPS.length],
  };
}
