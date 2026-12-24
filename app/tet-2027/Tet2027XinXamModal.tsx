"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  Clock,
  Compass,
  Copy,
  Flame,
  Palette,
  RotateCcw,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Sun,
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
  computeDailyStreak,
  findStickById,
  formatShortDayMonth,
  formatVietnamTodayHeader,
  getTimeUntilVietnamMidnight,
  readDailyXamHistory,
  saveDailyXamRecord,
  type DailyXamRecord,
} from "./tet-2027-xam-daily";
import styles from "./tet-2027.module.css";

type XamMode = "daily" | "free";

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
  const shakeTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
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

  const dailyStreak = useMemo(
    () => computeDailyStreak(dailyHistory, todayInfo.dateKey),
    [dailyHistory, todayInfo.dateKey],
  );

  const recentHistory = useMemo(() => dailyHistory.slice(0, 7), [dailyHistory]);
  const midnightCountdown = useMemo(() => getTimeUntilVietnamMidnight(), []);

  const displayedStick = mode === "daily" ? dailyStick : freeStick;
  const isViewingToday = selectedDailyDateKey === todayInfo.dateKey;

  const handleShakeDaily = () => {
    if (isShaking || todayRecord) return;
    setCopied(false);
    setIsShaking(true);

    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }

    shakeTimerRef.current = window.setTimeout(() => {
      const yesterdayStickId = dailyHistory[0]?.stickId ?? null;
      const drawn = drawRandomXam("all", yesterdayStickId);
      const nextHistory = saveDailyXamRecord({
        dateKey: todayInfo.dateKey,
        stickId: drawn.id,
        drawnAt: Date.now(),
        solarLabel: todayInfo.solar,
        lunarLabel: todayInfo.lunar,
      });
      setDailyHistory(nextHistory);
      setSelectedDailyDateKey(todayInfo.dateKey);
      setIsShaking(false);
      if (drawn.rank === "THƯỢNG THƯỢNG" && onCelebrate) {
        onCelebrate(4);
      } else if (onCelebrate) {
        onCelebrate(2);
      }
    }, 1250);
  };

  const handleShakeFree = () => {
    if (isShaking) return;
    setCopied(false);
    setIsShaking(true);
    setFreeStick(null);

    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }

    shakeTimerRef.current = window.setTimeout(() => {
      const drawn = drawRandomXam(category, freeStick?.id ?? null);
      setFreeStick(drawn);
      setIsShaking(false);
      if (drawn.rank === "THƯỢNG THƯỢNG" && onCelebrate) {
        onCelebrate(4);
      }
    }, 1250);
  };

  const handleCopyStick = async () => {
    if (!displayedStick) return;
    const lines =
      mode === "daily" && selectedDailyRecord && dailyInsight
        ? [
            `📅 XIN XĂM HÔM NAY (${selectedDailyRecord.solarLabel}${
              selectedDailyRecord.lunarLabel ? ` · ÂL ${selectedDailyRecord.lunarLabel}` : ""
            })`,
            `Quẻ số ${displayedStick.code} — ${displayedStick.title} (${displayedStick.rank})`,
            `Vận khí trong ngày: ${dailyInsight.overallScore}/100 (${dailyInsight.moodLabel})`,
            `Giờ hoàng đạo: ${dailyInsight.goldenHours}`,
            "",
            ...displayedStick.poem,
            "",
            `• Luận giải: ${displayedStick.summary}`,
            `• Nên làm hôm nay: ${dailyInsight.doToday}`,
            `• Lưu ý: ${dailyInsight.avoidToday}`,
            `• Số may mắn: ${displayedStick.luckyNumbers} | Màu hợp: ${displayedStick.luckyColor} | Hướng tốt: ${displayedStick.luckyDirection}`,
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
                  ? "Mỗi ngày 1 quẻ chính thức xem vận khí, giờ hoàng đạo & lời khuyên trong ngày"
                  : "Tĩnh tâm khấn nguyện điều mong cầu rồi lắc ống xăm gieo quẻ tự do"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={styles.xamCloseBtn}
            aria-label="Đóng cửa sổ Xin Xăm"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher: Daily Fortune vs Free Draw */}
        <div className={styles.xamModeTabs} role="tablist" aria-label="Chế độ xin xăm">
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
              <span className={styles.xamModeBadge}>#{findStickById(todayRecord.stickId)?.code}</span>
            )}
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
            <span>Gieo Quẻ Tự Do</span>
          </button>
        </div>

        {/* Daily Date + Streak Banner (Daily Mode) */}
        {mode === "daily" && (
          <div className={styles.xamDailyDateBar}>
            <div className={styles.xamDailyDateInfo}>
              <Sun className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              <span>
                <strong>{todayInfo.weekday}</strong>, {todayInfo.solar}
                <span className={styles.xamDailyLunar}> · ÂL {todayInfo.lunar}</span>
              </span>
            </div>
            {dailyStreak > 0 && (
              <span className={styles.xamStreakBadge} title="Số ngày liên tiếp bạn đã xem xăm">
                <Flame className="h-3 w-3" aria-hidden="true" />
                <span>{dailyStreak} ngày liên tiếp</span>
              </span>
            )}
          </div>
        )}

        {/* Recent 7-Day History Strip (Daily Mode) */}
        {mode === "daily" && recentHistory.length > 0 && (
          <div className={styles.xamHistoryRow} aria-label="Lịch sử xăm 7 ngày gần nhất">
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

        {/* Category wish selector (Free Draw Mode only) */}
        {mode === "free" && (
          <div className={styles.xamCategoryRow} role="group" aria-label="Chọn điều mong cầu">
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

        {/* Interactive Bamboo Tube OR Fortune Result Card */}
        {!displayedStick ? (
          <div className={styles.xamStage}>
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
                    <Clock className="h-3.5 w-3.5 shrink-0 text-amber-300 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong>Giờ hoàng đạo:</strong> {dailyInsight.goldenHours}
                    </span>
                  </div>
                  <div className={styles.xamDailyTipRow}>
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-300 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong>Nên làm:</strong> {dailyInsight.doToday}
                    </span>
                  </div>
                  <div className={styles.xamDailyTipRow}>
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-300 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong>Lưu ý:</strong> {dailyInsight.avoidToday}
                    </span>
                  </div>
                </div>
              </div>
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
                  <span className={styles.xamCodeBadge}>QUẺ SỐ {displayedStick.code}</span>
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
                  <span className={styles.xamDetailLabel}>Công danh &amp; Sự nghiệp</span>
                  <p className={styles.xamDetailText}>{displayedStick.career}</p>
                </div>
                <div className={styles.xamDetailItem}>
                  <span className={styles.xamDetailLabel}>Tài lộc</span>
                  <p className={styles.xamDetailText}>{displayedStick.wealth}</p>
                </div>
                <div className={styles.xamDetailItem}>
                  <span className={styles.xamDetailLabel}>Gia đạo &amp; Tình duyên</span>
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

            {mode === "daily" && isViewingToday && (
              <p className={styles.xamTomorrowHint}>
                <Clock className="inline-block h-3.5 w-3.5 mr-1 -mt-0.5" aria-hidden="true" />
                {midnightCountdown} (00:00 giờ Việt Nam)
              </p>
            )}

            <div className={styles.xamResultActions}>
              {mode === "free" ? (
                <button
                  type="button"
                  onClick={handleShakeFree}
                  className={styles.xamPrimaryBtn}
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
                  className={styles.xamPrimaryBtn}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Gieo thêm quẻ tự do</span>
                </button>
              )}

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
                    <span>
                      {mode === "daily" ? "Sao chép vận trình hôm nay" : "Sao chép lá xăm"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
