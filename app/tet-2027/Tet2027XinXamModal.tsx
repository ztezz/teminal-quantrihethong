"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Compass,
  Copy,
  Download,
  Flame,
  HeartHandshake,
  Palette,
  RotateCcw,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Sun,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { Tet2027Theme } from "./Tet2027SceneBackdrop";
import {
  drawRandomXam,
  XAM_CATEGORIES,
  type Tet2027XamStick,
  type XamCategory,
  type XamRank,
} from "./tet-2027-xam-data";
import {
  buildDailyFortuneInsight,
  buildDailyZodiacInsight,
  buildWishFocusNote,
  computeDailyStreak,
  EARTHLY_BRANCHES,
  findStickById,
  formatShortDayMonth,
  formatVietnamTodayHeader,
  getTimeUntilVietnamMidnight,
  getZodiacMetaForYear,
  readDailyXamHistory,
  readZodiacProfile,
  saveDailyXamRecord,
  saveZodiacProfile,
  updateDailyXamRecord,
  type DailyReflection,
  type DailyXamRecord,
  type KeoResult,
  type ZodiacProfile,
} from "./tet-2027-xam-daily";
import {
  playBambooShakeSfx,
  playTempleBellSfx,
  readXamSoundEnabled,
  saveXamSoundEnabled,
} from "./tet-2027-xam-audio";
import { downloadXamCardPng } from "./tet-2027-xam-card-export";
import { Tet2027XamKeoSection } from "./Tet2027XamKeoSection";
import { Tet2027XamJournalPanel } from "./Tet2027XamJournalPanel";
import styles from "./tet-2027.module.css";

type XamMode = "daily" | "journal" | "free";

const REFLECTION_OPTIONS: ReadonlyArray<{ id: DailyReflection; label: string }> = [
  { id: "very", label: "Rất ứng ✨" },
  { id: "somewhat", label: "Khá đúng 👍" },
  { id: "not_yet", label: "Chưa thấy 🌿" },
];

function getRankToneClass(rank: XamRank): string {
  switch (rank) {
    case "THƯỢNG THƯỢNG":
      return styles.xamRankSupreme;
    case "THƯỢNG CÁT":
      return styles.xamRankHigh;
    case "TRUNG CÁT":
      return styles.xamRankMid;
    default:
      return styles.xamRankSteady;
  }
}

function getZodiacToneClass(tone: "great" | "good" | "steady" | "caution"): string {
  switch (tone) {
    case "great":
      return styles.xamZodiacToneGreat;
    case "good":
      return styles.xamZodiacToneGood;
    case "caution":
      return styles.xamZodiacToneCaution;
    default:
      return styles.xamZodiacToneSteady;
  }
}

export interface Tet2027XinXamModalProps {
  open: boolean;
  theme: Tet2027Theme;
  onClose: () => void;
  onCelebrate?: (rockets: number) => void;
}

export function Tet2027XinXamModal(props: Tet2027XinXamModalProps) {
  if (!props.open) return null;
  return <Tet2027XinXamModalContent {...props} />;
}

function Tet2027XinXamModalContent({
  theme,
  onClose,
  onCelebrate,
}: Tet2027XinXamModalProps) {
  const todayInfo = useMemo(() => formatVietnamTodayHeader(), []);
  const [mode, setMode] = useState<XamMode>("daily");
  const [category, setCategory] = useState<XamCategory>("all");
  const [isShaking, setIsShaking] = useState(false);

  // Sound preference
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    readXamSoundEnabled(),
  );

  // Pre-draw daily prayer / intention
  const [dailyWishTopic, setDailyWishTopic] = useState<XamCategory>("all");
  const [dailyWishNote, setDailyWishNote] = useState<string>("");

  // Zodiac profile
  const [zodiacProfile, setZodiacProfile] = useState<ZodiacProfile | null>(() =>
    readZodiacProfile(),
  );
  const [showZodiacPicker, setShowZodiacPicker] = useState(false);
  const [birthYearInput, setBirthYearInput] = useState<string>(() => {
    const saved = readZodiacProfile();
    return saved ? String(saved.birthYear) : "1995";
  });

  // Daily mode state
  const [dailyHistory, setDailyHistory] = useState<DailyXamRecord[]>(() =>
    readDailyXamHistory(),
  );
  const [selectedDailyDateKey, setSelectedDailyDateKey] = useState<string>(
    () => todayInfo.dateKey,
  );

  // Free draw mode state
  const [freeStick, setFreeStick] = useState<Tet2027XamStick | null>(null);

  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const shakeTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const downloadTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
    };
  }, []);

  const todayRecord = useMemo(
    () => dailyHistory.find((item) => item.dateKey === todayInfo.dateKey) ?? null,
    [dailyHistory, todayInfo.dateKey],
  );

  const selectedDailyRecord = useMemo(
    () => dailyHistory.find((item) => item.dateKey === selectedDailyDateKey) ?? null,
    [dailyHistory, selectedDailyDateKey],
  );

  const dailyStick = useMemo(
    () => (selectedDailyRecord ? findStickById(selectedDailyRecord.stickId) : null),
    [selectedDailyRecord],
  );

  const dailyInsight = useMemo(() => {
    if (!selectedDailyRecord || !dailyStick) return null;
    return buildDailyFortuneInsight(selectedDailyRecord.dateKey, dailyStick);
  }, [selectedDailyRecord, dailyStick]);

  const zodiacInsight = useMemo(() => {
    if (!zodiacProfile) return null;
    const targetDate = selectedDailyRecord?.dateKey ?? todayInfo.dateKey;
    return buildDailyZodiacInsight(targetDate, zodiacProfile.birthYear);
  }, [zodiacProfile, selectedDailyRecord, todayInfo.dateKey]);

  const wishFocusNote = useMemo(() => {
    if (!selectedDailyRecord || !dailyStick) return null;
    return buildWishFocusNote(selectedDailyRecord.wishTopic, dailyStick);
  }, [selectedDailyRecord, dailyStick]);

  const dailyStreak = useMemo(
    () => computeDailyStreak(dailyHistory, todayInfo.dateKey),
    [dailyHistory, todayInfo.dateKey],
  );

  const recentHistory = useMemo(() => dailyHistory.slice(0, 7), [dailyHistory]);
  const midnightCountdown = useMemo(() => getTimeUntilVietnamMidnight(), []);

  const displayedStick = mode === "daily" ? dailyStick : mode === "free" ? freeStick : null;
  const isViewingToday = selectedDailyDateKey === todayInfo.dateKey;

  const userZodiacMeta = useMemo(
    () => (zodiacProfile ? getZodiacMetaForYear(zodiacProfile.birthYear) : null),
    [zodiacProfile],
  );

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    saveXamSoundEnabled(next);
  };

  const handleSaveBirthYear = (year: number) => {
    if (!Number.isInteger(year) || year < 1930 || year > 2026) return;
    const next = { birthYear: year };
    setZodiacProfile(next);
    setBirthYearInput(String(year));
    saveZodiacProfile(next);
    setShowZodiacPicker(false);
  };

  const handleClearZodiac = () => {
    setZodiacProfile(null);
    saveZodiacProfile(null);
    setShowZodiacPicker(false);
  };

  const handleShakeDaily = () => {
    if (isShaking || todayRecord) return;
    setCopied(false);
    setIsShaking(true);
    playBambooShakeSfx(soundEnabled);

    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }

    shakeTimerRef.current = window.setTimeout(() => {
      const yesterdayStickId = dailyHistory[0]?.stickId ?? null;
      const drawn = drawRandomXam(dailyWishTopic, yesterdayStickId);
      const trimmedNote = dailyWishNote.trim().slice(0, 120);
      const nextHistory = saveDailyXamRecord({
        dateKey: todayInfo.dateKey,
        stickId: drawn.id,
        drawnAt: Date.now(),
        solarLabel: todayInfo.solar,
        lunarLabel: todayInfo.lunar,
        wishTopic: dailyWishTopic,
        wishNote: trimmedNote || undefined,
        keoResult: null,
        keoRedrawn: false,
      });
      setDailyHistory(nextHistory);
      setSelectedDailyDateKey(todayInfo.dateKey);
      setIsShaking(false);
      playTempleBellSfx(soundEnabled, drawn.rank === "THƯỢNG THƯỢNG");
      if (drawn.rank === "THƯỢNG THƯỢNG" && onCelebrate) {
        onCelebrate(4);
      } else if (onCelebrate) {
        onCelebrate(2);
      }
    }, 1250);
  };

  const handleKeoResult = (result: KeoResult) => {
    if (!todayRecord) return;
    const next = updateDailyXamRecord(todayRecord.dateKey, { keoResult: result });
    setDailyHistory(next);
  };

  const handleRedrawOnceAfterKeo = () => {
    if (isShaking || !todayRecord || todayRecord.keoRedrawn) return;
    setCopied(false);
    setIsShaking(true);
    playBambooShakeSfx(soundEnabled);

    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }

    shakeTimerRef.current = window.setTimeout(() => {
      const drawn = drawRandomXam(
        todayRecord.wishTopic ?? "all",
        todayRecord.stickId,
      );
      const next = updateDailyXamRecord(todayRecord.dateKey, {
        stickId: drawn.id,
        drawnAt: Date.now(),
        keoResult: null,
        keoRedrawn: true,
      });
      setDailyHistory(next);
      setSelectedDailyDateKey(todayRecord.dateKey);
      setIsShaking(false);
      playTempleBellSfx(soundEnabled, drawn.rank === "THƯỢNG THƯỢNG");
      if (drawn.rank === "THƯỢNG THƯỢNG" && onCelebrate) {
        onCelebrate(4);
      }
    }, 1200);
  };

  const handleUpdateReflection = (reflection: DailyReflection) => {
    if (!selectedDailyRecord) return;
    const next = updateDailyXamRecord(selectedDailyRecord.dateKey, { reflection });
    setDailyHistory(next);
  };

  const handleUpdateJournalNote = (note: string) => {
    if (!selectedDailyRecord) return;
    const next = updateDailyXamRecord(selectedDailyRecord.dateKey, {
      journalNote: note.slice(0, 140),
    });
    setDailyHistory(next);
  };

  const handleShakeFree = () => {
    if (isShaking) return;
    setCopied(false);
    setIsShaking(true);
    setFreeStick(null);
    playBambooShakeSfx(soundEnabled);

    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }

    shakeTimerRef.current = window.setTimeout(() => {
      const drawn = drawRandomXam(category, freeStick?.id ?? null);
      setFreeStick(drawn);
      setIsShaking(false);
      playTempleBellSfx(soundEnabled, drawn.rank === "THƯỢNG THƯỢNG");
      if (drawn.rank === "THƯỢNG THƯỢNG" && onCelebrate) {
        onCelebrate(4);
      }
    }, 1250);
  };

  const handleDownloadCard = () => {
    if (!displayedStick) return;
    const ok = downloadXamCardPng({
      stick: displayedStick,
      theme,
      record: mode === "daily" ? selectedDailyRecord : null,
      dailyInsight: mode === "daily" ? dailyInsight : null,
      zodiacInsight: mode === "daily" ? zodiacInsight : null,
    });
    if (ok) {
      setDownloaded(true);
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
      downloadTimerRef.current = window.setTimeout(() => setDownloaded(false), 2200);
    }
  };

  const handleCopyStick = async () => {
    if (!displayedStick) return;
    const lines =
      mode === "daily" && selectedDailyRecord && dailyInsight
        ? [
            `📅 XIN XĂM HÔM NAY (${selectedDailyRecord.solarLabel}${
              selectedDailyRecord.lunarLabel
                ? ` · ÂL ${selectedDailyRecord.lunarLabel}`
                : ""
            })`,
            `Quẻ số ${displayedStick.code} — ${displayedStick.title} (${displayedStick.rank})${
              selectedDailyRecord.keoResult === "ung" ? " [ĐÃ ỨNG KEO]" : ""
            }`,
            `Vận khí trong ngày: ${dailyInsight.overallScore}/100 (${dailyInsight.moodLabel})`,
            ...(zodiacInsight
              ? [
                  `Tuổi ${zodiacInsight.userZodiac.canChi} (Mệnh ${zodiacInsight.userZodiac.element}): ${zodiacInsight.relationLabel}`,
                ]
              : []),
            `Giờ hoàng đạo: ${dailyInsight.goldenHours}`,
            "",
            ...displayedStick.poem,
            "",
            `• Luận giải: ${displayedStick.summary}`,
            `• Nên làm hôm nay: ${dailyInsight.doToday}`,
            `• Lưu ý: ${dailyInsight.avoidToday}`,
            `• Số may mắn: ${
              zodiacInsight ? zodiacInsight.luckyNumbers : displayedStick.luckyNumbers
            } | Màu hợp: ${
              zodiacInsight ? zodiacInsight.luckyColor : displayedStick.luckyColor
            } | Hướng tốt: ${
              zodiacInsight ? zodiacInsight.luckyDirection : displayedStick.luckyDirection
            }`,
          ]
        : [
            `🎋 XIN XĂM ĐẦU NĂM TẾT ĐINH MÙI 2027`,
            `Quẻ số ${displayedStick.code} — ${displayedStick.title} (${displayedStick.rank})`,
            "",
            ...displayedStick.poem,
            "",
            `• Luận giải: ${displayedStick.summary}`,
            `• Công danh: ${displayedStick.career}`,
            `• Tài lộc: ${displayedStick.wealth}`,
            `• Gia đạo & Tình duyên: ${displayedStick.familyLove}`,
            `• Lời khuyên: ${displayedStick.advice}`,
            `• Số may mắn: ${displayedStick.luckyNumbers} | Màu hợp: ${displayedStick.luckyColor} | Hướng tốt: ${displayedStick.luckyDirection}`,
          ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failures on insecure contexts
    }
  };

  return (
    <div
      className={styles.xamBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tet-xam-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`${styles.xamDialog} ${
          theme === "blue" ? styles.xamDialogBlue : styles.xamDialogRed
        }`}
      >
        <div className={styles.xamHeader}>
          <div className={styles.xamTitleGroup}>
            <span className={styles.xamTitleIcon} aria-hidden="true">
              <ScrollText className="h-4 w-4" />
            </span>
            <div>
              <h2 id="tet-xam-title" className={styles.xamTitle}>
                Xin Xăm Theo Ngày · Đinh Mùi 2027
              </h2>
              <p className={styles.xamSubtitle}>
                {mode === "daily"
                  ? "Niệm tâm · Gieo quẻ · Xin keo Âm Dương & xem hợp xung tuổi mỗi ngày"
                  : mode === "journal"
                    ? "Theo dõi lịch quẻ theo tháng & bộ sưu tập thẻ xăm đã mở khóa"
                    : "Tĩnh tâm khấn nguyện điều mong cầu rồi lắc ống xăm gieo quẻ tự do"}
              </p>
            </div>
          </div>

          <div className={styles.xamHeaderActions}>
            <button
              type="button"
              onClick={handleToggleSound}
              className={styles.xamIconBtn}
              title={
                soundEnabled
                  ? "Tắt tiếng lắc ống xăm & chuông chùa"
                  : "Bật tiếng lắc ống xăm & chuông chùa"
              }
              aria-label={soundEnabled ? "Tắt âm thanh xin xăm" : "Bật âm thanh xin xăm"}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 opacity-60" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className={styles.xamCloseBtn}
              aria-label="Đóng cửa sổ Xin Xăm"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3-Tab Mode Switcher: Daily | Journal & Album | Free Draw */}
        <div
          className={`${styles.xamModeTabs} ${styles.xamModeTabsThree}`}
          role="tablist"
          aria-label="Chế độ xin xăm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "daily"}
            disabled={isShaking}
            onClick={() => {
              setMode("daily");
              setCopied(false);
            }}
            className={`${styles.xamModeTab} ${
              mode === "daily" ? styles.xamModeTabActive : ""
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Xăm Hôm Nay</span>
            {todayRecord && (
              <span className={styles.xamModeBadge}>
                #{findStickById(todayRecord.stickId)?.code}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "journal"}
            disabled={isShaking}
            onClick={() => {
              setMode("journal");
              setCopied(false);
            }}
            className={`${styles.xamModeTab} ${
              mode === "journal" ? styles.xamModeTabActive : ""
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sổ &amp; Bộ Sưu Tập</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "free"}
            disabled={isShaking}
            onClick={() => {
              setMode("free");
              setCopied(false);
            }}
            className={`${styles.xamModeTab} ${
              mode === "free" ? styles.xamModeTabActive : ""
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Gieo Tự Do</span>
          </button>
        </div>

        {/* Daily Date + Streak + Zodiac Profile Bar */}
        {mode === "daily" && (
          <>
            <div className={styles.xamDailyDateBar}>
              <div className={styles.xamDailyDateInfo}>
                <Sun
                  className="h-3.5 w-3.5 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>
                  <strong>{todayInfo.weekday}</strong>, {todayInfo.solar}
                  <span className={styles.xamDailyLunar}> · ÂL {todayInfo.lunar}</span>
                </span>
              </div>

              <div className={styles.xamDateBarRight}>
                <button
                  type="button"
                  onClick={() => setShowZodiacPicker((v) => !v)}
                  className={styles.xamZodiacTrigger}
                >
                  <UserRound className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {userZodiacMeta
                      ? `${userZodiacMeta.emoji} ${userZodiacMeta.canChi} · ${userZodiacMeta.element}`
                      : "Chọn tuổi hợp xung"}
                  </span>
                </button>

                {dailyStreak > 0 && (
                  <span
                    className={styles.xamStreakBadge}
                    title="Số ngày liên tiếp bạn đã xem xăm"
                  >
                    <Flame className="h-3 w-3" aria-hidden="true" />
                    <span>{dailyStreak} ngày</span>
                  </span>
                )}
              </div>
            </div>

            {/* Collapsible Zodiac / Birth Year Picker */}
            {showZodiacPicker && (
              <div className={styles.xamZodiacPickerBox}>
                <div className={styles.xamZodiacPickerTop}>
                  <span className={styles.xamZodiacPickerTitle}>
                    Nhập năm sinh hoặc chọn nhanh 12 Con Giáp:
                  </span>
                  {zodiacProfile && (
                    <button
                      type="button"
                      onClick={handleClearZodiac}
                      className={styles.xamZodiacClearBtn}
                    >
                      Xóa tuổi
                    </button>
                  )}
                </div>

                <div className={styles.xamZodiacYearRow}>
                  <input
                    type="number"
                    min={1930}
                    max={2026}
                    value={birthYearInput}
                    onChange={(e) => setBirthYearInput(e.target.value)}
                    placeholder="VD: 1995"
                    className={styles.xamZodiacYearInput}
                    aria-label="Năm sinh dương lịch"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveBirthYear(Number.parseInt(birthYearInput, 10))
                    }
                    className={styles.xamZodiacSaveBtn}
                  >
                    Lưu năm sinh
                  </button>
                </div>

                <div className={styles.xamZodiacGrid}>
                  {EARTHLY_BRANCHES.map((branch) => {
                    const active = userZodiacMeta?.branchIndex === branch.index;
                    return (
                      <button
                        key={branch.index}
                        type="button"
                        onClick={() => handleSaveBirthYear(branch.sampleYear)}
                        className={`${styles.xamZodiacChip} ${
                          active ? styles.xamZodiacChipActive : ""
                        }`}
                      >
                        <span>{branch.emoji}</span>
                        <span>{branch.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent 7-Day History Strip */}
            {recentHistory.length > 0 && (
              <div
                className={styles.xamHistoryRow}
                aria-label="Lịch sử xăm 7 ngày gần nhất"
              >
                <span className={styles.xamHistoryLabel}>Gần đây:</span>
                {!todayRecord && (
                  <button
                    type="button"
                    onClick={() => setSelectedDailyDateKey(todayInfo.dateKey)}
                    className={`${styles.xamHistoryChip} ${
                      isViewingToday ? styles.xamHistoryChipActive : ""
                    }`}
                  >
                    Hôm nay (Chưa gieo)
                  </button>
                )}
                {recentHistory.map((rec) => {
                  const stick = findStickById(rec.stickId);
                  const isToday = rec.dateKey === todayInfo.dateKey;
                  const active = selectedDailyDateKey === rec.dateKey;
                  return (
                    <button
                      key={rec.dateKey}
                      type="button"
                      onClick={() => {
                        setSelectedDailyDateKey(rec.dateKey);
                        setCopied(false);
                      }}
                      className={`${styles.xamHistoryChip} ${
                        active ? styles.xamHistoryChipActive : ""
                      }`}
                    >
                      {isToday ? "Hôm nay" : formatShortDayMonth(rec.dateKey)}
                      {stick ? ` · #${stick.code}` : ""}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Journal & Collection Panel */}
        {mode === "journal" && (
          <Tet2027XamJournalPanel
            history={dailyHistory}
            todayKey={todayInfo.dateKey}
            onSelectDate={(dateKey) => {
              setSelectedDailyDateKey(dateKey);
              setMode("daily");
              setCopied(false);
            }}
          />
        )}

        {/* Category wish selector (Free Draw Mode only) */}
        {mode === "free" && (
          <div
            className={styles.xamCategoryRow}
            role="group"
            aria-label="Chọn điều mong cầu"
          >
            {XAM_CATEGORIES.map((item) => {
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isShaking}
                  onClick={() => setCategory(item.id)}
                  aria-pressed={active}
                  className={`${styles.xamCategoryPill} ${
                    active ? styles.xamCategoryPillActive : ""
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Interactive Bamboo Tube OR Fortune Result Card (Daily & Free Modes) */}
        {mode !== "journal" &&
          (!displayedStick ? (
            <div className={styles.xamStage}>
              {/* Pre-Draw Prayer / Intention Box (Daily Mode) */}
              {mode === "daily" && (
                <div className={styles.xamPrayerBox}>
                  <span className={styles.xamPrayerLabel}>
                    <HeartHandshake className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>Góc niệm tâm trước khi gieo quẻ</span>
                  </span>

                  <div className={styles.xamPrayerTopics}>
                    {XAM_CATEGORIES.map((item) => {
                      const active = dailyWishTopic === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={isShaking}
                          onClick={() => setDailyWishTopic(item.id)}
                          className={`${styles.xamPrayerTopicBtn} ${
                            active ? styles.xamPrayerTopicBtnActive : ""
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    maxLength={120}
                    disabled={isShaking}
                    value={dailyWishNote}
                    onChange={(e) => setDailyWishNote(e.target.value)}
                    placeholder="Tâm niệm 1 dòng hôm nay (tùy chọn, VD: Chốt hợp đồng thuận lợi...)"
                    className={styles.xamPrayerInput}
                  />
                </div>
              )}

              <button
                type="button"
                onClick={mode === "daily" ? handleShakeDaily : handleShakeFree}
                disabled={isShaking}
                className={`${styles.xamTubeButton} ${
                  isShaking ? styles.xamTubeShaking : ""
                }`}
                aria-label={
                  mode === "daily" ? "Lắc ống xem vận hôm nay" : "Lắc ống xin xăm"
                }
              >
                <span className={styles.xamTubeGlow} aria-hidden="true" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/festive/tet/v2/xam-tube.webp"
                  alt="Ống xin xăm đầu năm Tết Đinh Mùi 2027"
                  draggable={false}
                  className={styles.xamTubeImg}
                />
              </button>

              <p className={styles.xamHintText}>
                {isShaking
                  ? "Đang lắc ống xăm... Chờ quẻ cát lành hiển lộ!"
                  : mode === "daily"
                    ? `Hôm nay (${todayInfo.solar}) bạn chưa gieo quẻ — chạm ống xăm để xem vận trình ngày mới!`
                    : "Bấm vào ống xăm hoặc nút bên dưới để gieo quẻ tự do"}
              </p>

              <div className={styles.xamPrimaryActions}>
                <button
                  type="button"
                  disabled={isShaking}
                  onClick={mode === "daily" ? handleShakeDaily : handleShakeFree}
                  className={styles.xamPrimaryBtn}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isShaking
                      ? "Đang gieo quẻ..."
                      : mode === "daily"
                        ? "Lắc Ống Xem Vận Hôm Nay"
                        : "Lắc Ống Xin Xăm"}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className={styles.xamResultWrap}>
              {/* Daily Energy Dashboard (Daily Mode) */}
              {mode === "daily" && dailyInsight && selectedDailyRecord && (
                <div className={styles.xamDailyOutlookCard}>
                  <div className={styles.xamDailyOutlookTop}>
                    <div>
                      <span className={styles.xamDailyTag}>
                        {isViewingToday
                          ? "Vận trình chính thức hôm nay"
                          : `Quẻ đã gieo ngày ${selectedDailyRecord.solarLabel}`}
                      </span>
                      <p className={styles.xamDailyMood}>{dailyInsight.moodLabel}</p>
                    </div>
                    <div className={styles.xamDailyScoreBox}>
                      <span className={styles.xamDailyScoreNum}>
                        {dailyInsight.overallScore}
                      </span>
                      <span className={styles.xamDailyScoreMax}>/100</span>
                    </div>
                  </div>

                  {selectedDailyRecord.wishNote && (
                    <div className={styles.xamWishBanner}>
                      <strong>Tâm niệm:</strong> &ldquo;{selectedDailyRecord.wishNote}&rdquo;
                    </div>
                  )}

                  {wishFocusNote && (
                    <div className={styles.xamWishFocusBox}>
                      <span className={styles.xamWishFocusLabel}>
                        {wishFocusNote.label}
                      </span>
                      <p className={styles.xamWishFocusText}>{wishFocusNote.text}</p>
                    </div>
                  )}

                  <div className={styles.xamDailyMetricsGrid}>
                    {[
                      { label: "Công việc", val: dailyInsight.workScore },
                      { label: "Tài lộc", val: dailyInsight.wealthScore },
                      { label: "Tình cảm", val: dailyInsight.loveScore },
                      { label: "Sức khỏe", val: dailyInsight.healthScore },
                    ].map((m) => (
                      <div key={m.label} className={styles.xamMetricRow}>
                        <div className={styles.xamMetricHead}>
                          <span>{m.label}</span>
                          <strong>{m.val}%</strong>
                        </div>
                        <div className={styles.xamMetricTrack}>
                          <div
                            className={styles.xamMetricFill}
                            style={{ width: `${m.val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className={styles.xamDailyTipsList}>
                    <div className={styles.xamDailyTipRow}>
                      <Clock
                        className="h-3.5 w-3.5 shrink-0 text-amber-300 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>Giờ hoàng đạo:</strong> {dailyInsight.goldenHours}
                      </span>
                    </div>
                    <div className={styles.xamDailyTipRow}>
                      <Sparkles
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>Nên làm:</strong> {dailyInsight.doToday}
                      </span>
                    </div>
                    <div className={styles.xamDailyTipRow}>
                      <ShieldAlert
                        className="h-3.5 w-3.5 shrink-0 text-rose-300 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>Lưu ý:</strong> {dailyInsight.avoidToday}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Zodiac Compatibility Card (Daily Mode when birth year is saved) */}
              {mode === "daily" && zodiacInsight && (
                <div className={styles.xamZodiacCard}>
                  <div className={styles.xamZodiacCardHead}>
                    <div>
                      <span className={styles.xamZodiacEyebrow}>
                        Hợp · Xung theo bản mệnh ({zodiacInsight.dayCanChi})
                      </span>
                      <h4 className={styles.xamZodiacCardTitle}>
                        {zodiacInsight.userZodiac.emoji} Tuổi{" "}
                        {zodiacInsight.userZodiac.canChi} · Mệnh{" "}
                        {zodiacInsight.userZodiac.element}
                      </h4>
                    </div>
                    <span
                      className={`${styles.xamZodiacToneBadge} ${getZodiacToneClass(
                        zodiacInsight.relationTone,
                      )}`}
                    >
                      {zodiacInsight.relationLabel}
                    </span>
                  </div>

                  <p className={styles.xamZodiacAdvice}>{zodiacInsight.advice}</p>

                  <div className={styles.xamLuckyStrip}>
                    <span className={styles.xamLuckyChip}>
                      <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Xuất hành: {zodiacInsight.luckyDirection}</span>
                    </span>
                    <span className={styles.xamLuckyChip}>
                      <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Màu hợp mệnh: {zodiacInsight.luckyColor}</span>
                    </span>
                    <span className={styles.xamLuckyChip}>
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Số hợp tuổi: {zodiacInsight.luckyNumbers}</span>
                    </span>
                  </div>
                </div>
              )}

              {/* Xin Keo Âm Dương Ritual (Daily Mode) */}
              {mode === "daily" && selectedDailyRecord && (
                <Tet2027XamKeoSection
                  keoResult={selectedDailyRecord.keoResult}
                  keoRedrawn={Boolean(selectedDailyRecord.keoRedrawn)}
                  isViewingToday={isViewingToday}
                  soundEnabled={soundEnabled}
                  onKeoResult={handleKeoResult}
                  onRedrawOnce={handleRedrawOnceAfterKeo}
                />
              )}

              {/* Traditional Fortune Stick Card */}
              <div className={styles.xamCard}>
                <div className={styles.xamScrollHero}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/festive/tet/v2/xam-scroll.webp"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className={styles.xamScrollBgImg}
                  />
                  <div className={styles.xamScrollOverlay}>
                    <span className={styles.xamCodeBadge}>
                      QUẺ SỐ {displayedStick.code}
                    </span>
                    <h3 className={styles.xamStickTitle}>{displayedStick.title}</h3>
                    <span
                      className={`${styles.xamRankBadge} ${getRankToneClass(
                        displayedStick.rank,
                      )}`}
                    >
                      {displayedStick.rank}
                    </span>
                  </div>
                </div>

                <div className={styles.xamPoemBox}>
                  {displayedStick.poem.map((line, index) => (
                    <p key={index} className={styles.xamPoemLine}>
                      {line}
                    </p>
                  ))}
                </div>

                <p className={styles.xamSummary}>{displayedStick.summary}</p>

                <div className={styles.xamDetailGrid}>
                  <div className={styles.xamDetailItem}>
                    <span className={styles.xamDetailLabel}>
                      Công danh &amp; Sự nghiệp
                    </span>
                    <p className={styles.xamDetailText}>{displayedStick.career}</p>
                  </div>
                  <div className={styles.xamDetailItem}>
                    <span className={styles.xamDetailLabel}>Tài lộc</span>
                    <p className={styles.xamDetailText}>{displayedStick.wealth}</p>
                  </div>
                  <div className={styles.xamDetailItem}>
                    <span className={styles.xamDetailLabel}>
                      Gia đạo &amp; Tình duyên
                    </span>
                    <p className={styles.xamDetailText}>{displayedStick.familyLove}</p>
                  </div>
                  <div className={styles.xamDetailItem}>
                    <span className={styles.xamDetailLabel}>Lời khuyên</span>
                    <p className={styles.xamDetailText}>{displayedStick.advice}</p>
                  </div>
                </div>

                <div className={styles.xamLuckyStrip}>
                  <span className={styles.xamLuckyChip}>
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Số may mắn: {displayedStick.luckyNumbers}</span>
                  </span>
                  <span className={styles.xamLuckyChip}>
                    <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Màu hợp: {displayedStick.luckyColor}</span>
                  </span>
                  <span className={styles.xamLuckyChip}>
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hướng tốt: {displayedStick.luckyDirection}</span>
                  </span>
                </div>
              </div>

              {/* End-of-day Reflection & Quick Note (Daily Mode) */}
              {mode === "daily" && selectedDailyRecord && (
                <div className={styles.xamReflectionCard}>
                  <div className={styles.xamReflectionHead}>
                    <span className={styles.xamReflectionLabel}>
                      Nhật ký nghiệm quẻ: Hôm nay quẻ có ứng không?
                    </span>
                    <div className={styles.xamReflectionBtns}>
                      {REFLECTION_OPTIONS.map((opt) => {
                        const active = selectedDailyRecord.reflection === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleUpdateReflection(opt.id)}
                            className={`${styles.xamReflectionBtn} ${
                              active ? styles.xamReflectionBtnActive : ""
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <input
                    type="text"
                    maxLength={140}
                    value={selectedDailyRecord.journalNote ?? ""}
                    onChange={(e) => handleUpdateJournalNote(e.target.value)}
                    placeholder="Ghi nhanh 1 dòng nghiệm lại cuối ngày (tự động lưu trong máy)..."
                    className={styles.xamReflectionInput}
                  />
                </div>
              )}

              {mode === "daily" && isViewingToday && (
                <p className={styles.xamTomorrowHint}>
                  <Clock
                    className="inline-block h-3.5 w-3.5 mr-1 -mt-0.5"
                    aria-hidden="true"
                  />
                  {midnightCountdown} (00:00 giờ Việt Nam)
                </p>
              )}

              <div className={styles.xamResultActions}>
                <button
                  type="button"
                  onClick={handleDownloadCard}
                  className={styles.xamPrimaryBtn}
                >
                  {downloaded ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Đã tải ảnh Thẻ Quẻ</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Tải ảnh Thẻ Quẻ (PNG)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyStick()}
                  className={styles.xamSecondaryBtn}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Sao chép</span>
                    </>
                  )}
                </button>

                {mode === "free" ? (
                  <button
                    type="button"
                    onClick={handleShakeFree}
                    className={styles.xamSecondaryBtn}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Gieo quẻ khác</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("free");
                      setCopied(false);
                    }}
                    className={styles.xamSecondaryBtn}
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Gieo tự do</span>
                  </button>
                )}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
