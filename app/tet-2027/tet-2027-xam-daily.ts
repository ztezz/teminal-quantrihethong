import { getVietnamClock } from "@/lib/vietnam-clock";
import {
  TET_2027_XAM_STICKS,
  type Tet2027XamStick,
  type XamCategory,
  type XamRank,
} from "./tet-2027-xam-data";

const DAILY_HISTORY_STORAGE_KEY = "tet2027_xin_xam_daily_history_v2";
const LEGACY_FIRST_DRAW_KEY = "tet2027_xin_xam_first_draw_v1";
const ZODIAC_PROFILE_STORAGE_KEY = "tet2027_xin_xam_zodiac_v1";
const MAX_HISTORY_DAYS = 180;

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

export type KeoResult = "ung" | "cuoi" | "am";
export type DailyReflection = "very" | "somewhat" | "not_yet";

export interface DailyXamRecord {
  dateKey: string; // YYYY-MM-DD (Asia/Ho_Chi_Minh)
  stickId: number;
  drawnAt: number;
  solarLabel: string;
  lunarLabel: string;
  wishTopic?: XamCategory;
  wishNote?: string;
  keoResult?: KeoResult | null;
  keoRedrawn?: boolean;
  reflection?: DailyReflection | null;
  journalNote?: string;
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

export interface ZodiacProfile {
  birthYear: number;
}

export interface ZodiacMeta {
  branchIndex: number; // 0 = Tý ... 11 = Hợi
  branchName: string;
  canChi: string;
  element: "Kim" | "Mộc" | "Thủy" | "Hỏa" | "Thổ";
  emoji: string;
}

export interface DailyZodiacInsight {
  userZodiac: ZodiacMeta;
  dayCanChi: string;
  relationLabel: string;
  relationTone: "great" | "good" | "steady" | "caution";
  luckyDirection: string;
  luckyColor: string;
  luckyNumbers: string;
  advice: string;
}

export interface MonthCalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  record: DailyXamRecord | null;
  stick: Tet2027XamStick | null;
}

export interface CollectionStats {
  totalSticks: number;
  collectedIds: number[];
  totalDraws: number;
  rankCounts: Record<XamRank, number>;
}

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

export const EARTHLY_BRANCHES = [
  { index: 0, name: "Tý", emoji: "🐭", sampleYear: 1996 },
  { index: 1, name: "Sửu", emoji: "🐮", sampleYear: 1997 },
  { index: 2, name: "Dần", emoji: "🐯", sampleYear: 1998 },
  { index: 3, name: "Mão", emoji: "🐱", sampleYear: 1999 },
  { index: 4, name: "Thìn", emoji: "🐲", sampleYear: 2000 },
  { index: 5, name: "Tỵ", emoji: "🐍", sampleYear: 2001 },
  { index: 6, name: "Ngọ", emoji: "🐴", sampleYear: 1990 },
  { index: 7, name: "Mùi", emoji: "🐐", sampleYear: 1991 },
  { index: 8, name: "Thân", emoji: "🐵", sampleYear: 1992 },
  { index: 9, name: "Dậu", emoji: "🐔", sampleYear: 1993 },
  { index: 10, name: "Tuất", emoji: "🐶", sampleYear: 1994 },
  { index: 11, name: "Hợi", emoji: "🐷", sampleYear: 1995 },
] as const;

const ELEMENTS_BY_NAP_AM_MOD: ReadonlyArray<ZodiacMeta["element"]> = [
  "Kim",
  "Thủy",
  "Hỏa",
  "Thổ",
  "Mộc",
];

// Lục Hợp pairs (index -> partner)
const LUC_HOP_MAP: Record<number, number> = {
  0: 1,
  1: 0,
  2: 11,
  11: 2,
  3: 10,
  10: 3,
  4: 9,
  9: 4,
  5: 8,
  8: 5,
  6: 7,
  7: 6,
};

// Tương Hại pairs
const TUONG_HAI_MAP: Record<number, number> = {
  0: 7,
  7: 0,
  1: 6,
  6: 1,
  2: 5,
  5: 2,
  3: 4,
  4: 3,
  8: 11,
  11: 8,
  9: 10,
  10: 9,
};

const ELEMENT_COLORS: Record<ZodiacMeta["element"], string> = {
  Kim: "Trắng ánh kim · Vàng nhạt",
  Mộc: "Xanh ngọc · Xanh lục bảo",
  Thủy: "Xanh lam · Đen huyền",
  Hỏa: "Đỏ son · Cam hổ phách",
  Thổ: "Vàng đất · Nâu trầm",
};

const ELEMENT_DIRECTIONS: Record<ZodiacMeta["element"], readonly string[]> = {
  Kim: ["Tây Bắc", "Chính Tây", "Đông Bắc"],
  Mộc: ["Chính Đông", "Đông Nam", "Chính Bắc"],
  Thủy: ["Chính Bắc", "Tây Bắc", "Chính Đông"],
  Hỏa: ["Chính Nam", "Đông Nam", "Chính Đông"],
  Thổ: ["Tây Nam", "Đông Bắc", "Chính Nam"],
};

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

function persistHistory(records: DailyXamRecord[]): DailyXamRecord[] {
  const next = [...records]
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
          solarLabel:
            info.dateKey === legacy.dateKey ? info.solar : formatShortDayMonth(legacy.dateKey),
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
  if (!map.has(record.dateKey)) {
    map.set(record.dateKey, record);
  }
  return persistHistory(Array.from(map.values()));
}

export function updateDailyXamRecord(
  dateKey: string,
  patch: Partial<DailyXamRecord>,
): DailyXamRecord[] {
  const existing = readDailyXamHistory();
  const next = existing.map((item) =>
    item.dateKey === dateKey ? { ...item, ...patch, dateKey } : item,
  );
  return persistHistory(next);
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

export function buildWishFocusNote(
  topic: XamCategory | undefined,
  stick: Tet2027XamStick,
): { label: string; text: string } | null {
  if (!topic || topic === "all") return null;
  switch (topic) {
    case "career":
      return { label: "Trọng tâm Công danh hôm nay", text: stick.career };
    case "wealth":
      return { label: "Trọng tâm Tài lộc hôm nay", text: stick.wealth };
    case "family":
      return { label: "Trọng tâm Gia đạo hôm nay", text: stick.familyLove };
    case "love":
      return { label: "Trọng tâm Tình duyên hôm nay", text: stick.familyLove };
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// 12 Con Giáp & Ngũ Hành Bản Mệnh
// ---------------------------------------------------------------------------

export function readZodiacProfile(): ZodiacProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ZODIAC_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { birthYear?: unknown };
    if (
      typeof parsed.birthYear === "number" &&
      Number.isInteger(parsed.birthYear) &&
      parsed.birthYear >= 1930 &&
      parsed.birthYear <= 2026
    ) {
      return { birthYear: parsed.birthYear };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function saveZodiacProfile(profile: ZodiacProfile | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!profile) {
      window.localStorage.removeItem(ZODIAC_PROFILE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(ZODIAC_PROFILE_STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // Ignore storage write errors
  }
}

export function getZodiacMetaForYear(birthYear: number): ZodiacMeta {
  const stemIdx = (((birthYear - 4) % 10) + 10) % 10;
  const branchIdx = (((birthYear - 4) % 12) + 12) % 12;
  const stemVal = Math.floor(stemIdx / 2) + 1;
  const branchPair = Math.floor(branchIdx / 2);
  const branchVal = branchPair % 3; // 0, 1, 2
  const elementIdx = (stemVal + branchVal - 1) % 5;
  const branch = EARTHLY_BRANCHES[branchIdx] ?? EARTHLY_BRANCHES[0];

  return {
    branchIndex: branchIdx,
    branchName: branch.name,
    canChi: `${HEAVENLY_STEMS[stemIdx]} ${branch.name}`,
    element: ELEMENTS_BY_NAP_AM_MOD[elementIdx] ?? "Kim",
    emoji: branch.emoji,
  };
}

function getDayCanChiIndices(dateKey: string): { stemIdx: number; branchIdx: number } {
  const [y, m, d] = dateKey.split("-").map((v) => Number.parseInt(v, 10));
  if (!y || !m || !d) return { stemIdx: 0, branchIdx: 0 };
  // Anchor: 2000-01-01 is Mậu Ngọ (stemIdx = 4, branchIdx = 6)
  const anchorMs = Date.UTC(2000, 0, 1);
  const targetMs = Date.UTC(y, m - 1, d);
  const diffDays = Math.round((targetMs - anchorMs) / 86_400_000);
  const stemIdx = (((4 + diffDays) % 10) + 10) % 10;
  const branchIdx = (((6 + diffDays) % 12) + 12) % 12;
  return { stemIdx, branchIdx };
}

export function buildDailyZodiacInsight(
  dateKey: string,
  birthYear: number,
): DailyZodiacInsight {
  const userZodiac = getZodiacMetaForYear(birthYear);
  const day = getDayCanChiIndices(dateKey);
  const dayBranch = EARTHLY_BRANCHES[day.branchIdx] ?? EARTHLY_BRANCHES[0];
  const dayCanChi = `${HEAVENLY_STEMS[day.stemIdx]} ${dayBranch.name}`;

  const u = userZodiac.branchIndex;
  const d = day.branchIdx;
  const diff = Math.abs(u - d);

  let relationLabel = "Bình Hòa · Vững Vàng";
  let relationTone: DailyZodiacInsight["relationTone"] = "steady";
  let advice = `Ngày ${dayCanChi} hài hòa với tuổi ${userZodiac.canChi} — thuận lợi xử lý việc thường nhật và tích lũy bền bỉ.`;

  if (u === d) {
    relationLabel = "Trực Nhật · Chủ Động";
    relationTone = "good";
    advice = `Ngày trùng chi ${userZodiac.branchName}: năng lượng tự chủ mạnh, hợp chốt việc cá nhân nhưng nên giữ tâm bình tĩnh.`;
  } else if (diff === 4 || diff === 8) {
    relationLabel = "Tam Hợp · Rất Vượng";
    relationTone = "great";
    advice = `Tuổi ${userZodiac.canChi} gặp ngày ${dayCanChi} Tam Hợp — cát khí nâng đỡ, dễ gặp quý nhân và thuận đường ký kết, xuất hành.`;
  } else if (LUC_HOP_MAP[u] === d) {
    relationLabel = "Lục Hợp · Quý Nhân";
    relationTone = "great";
    advice = `Tuổi ${userZodiac.canChi} Lục Hợp với ngày ${dayCanChi} — nhân duyên tốt đẹp, việc khó dễ có người hỗ trợ đúng lúc.`;
  } else if (diff === 6) {
    relationLabel = "Lục Xung · Nên Thận Trọng";
    relationTone = "caution";
    advice = `Ngày ${dayCanChi} tương xung tuổi ${userZodiac.branchName}: tránh quyết định nóng vội, giữ lời ăn tiếng nói ôn hòa thì mọi sự hóa lành.`;
  } else if (TUONG_HAI_MAP[u] === d) {
    relationLabel = "Tương Hại · Chậm Mà Chắc";
    relationTone = "caution";
    advice = `Ngày ${dayCanChi} hơi khắc nhẹ tuổi ${userZodiac.branchName} — rà kỹ chi tiết công việc và ưu tiên sự an toàn, tĩnh tại.`;
  }

  const h = hashSeed(`${dateKey}:zodiac:${birthYear}`);
  const dirs = ELEMENT_DIRECTIONS[userZodiac.element];
  const luckyDirection = dirs[h % dirs.length] ?? "Đông Nam";
  const luckyColor = ELEMENT_COLORS[userZodiac.element];
  const n1 = String((h % 9) + 1).padStart(2, "0");
  const n2 = String(((h >> 4) % 80) + 10);
  const n3 = String(((h >> 8) % 80) + 18);

  return {
    userZodiac,
    dayCanChi,
    relationLabel,
    relationTone,
    luckyDirection,
    luckyColor,
    luckyNumbers: `${n1} · ${n2} · ${n3}`,
    advice,
  };
}

// ---------------------------------------------------------------------------
// Monthly Calendar & Collection Album
// ---------------------------------------------------------------------------

export function buildMonthCalendarGrid(
  year: number,
  monthZeroBased: number,
  history: readonly DailyXamRecord[],
  todayKey: string,
): MonthCalendarCell[] {
  const byDate = new Map<string, DailyXamRecord>();
  for (const rec of history) {
    byDate.set(rec.dateKey, rec);
  }

  const firstDay = new Date(Date.UTC(year, monthZeroBased, 1));
  const daysInMonth = new Date(Date.UTC(year, monthZeroBased + 1, 0)).getUTCDate();
  // Monday-first weekday index (0 = Mon ... 6 = Sun)
  const startOffset = (firstDay.getUTCDay() + 6) % 7;

  const cells: MonthCalendarCell[] = [];
  const totalSlots = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  for (let i = 0; i < totalSlots; i += 1) {
    const dt = new Date(Date.UTC(year, monthZeroBased, 1 - startOffset + i));
    const cy = dt.getUTCFullYear();
    const cm = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const cd = String(dt.getUTCDate()).padStart(2, "0");
    const dateKey = `${cy}-${cm}-${cd}`;
    const record = byDate.get(dateKey) ?? null;

    cells.push({
      dateKey,
      dayNumber: dt.getUTCDate(),
      inCurrentMonth: dt.getUTCMonth() === monthZeroBased,
      isToday: dateKey === todayKey,
      record,
      stick: record ? findStickById(record.stickId) : null,
    });
  }

  return cells;
}

export function computeCollectionStats(
  history: readonly DailyXamRecord[],
): CollectionStats {
  const uniqueIds = new Set<number>();
  const rankCounts: Record<XamRank, number> = {
    "THƯỢNG THƯỢNG": 0,
    "THƯỢNG CÁT": 0,
    "TRUNG CÁT": 0,
    "TRUNG BÌNH": 0,
  };

  for (const rec of history) {
    uniqueIds.add(rec.stickId);
    const stick = findStickById(rec.stickId);
    if (stick) {
      rankCounts[stick.rank] += 1;
    }
  }

  return {
    totalSticks: TET_2027_XAM_STICKS.length,
    collectedIds: Array.from(uniqueIds).sort((a, b) => a - b),
    totalDraws: history.length,
    rankCounts,
  };
}
