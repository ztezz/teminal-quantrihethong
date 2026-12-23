"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Compass,
  Copy,
  Palette,
  RotateCcw,
  ScrollText,
  Sparkles,
  X,
} from "lucide-react";
import type { Tet2027Theme } from "./Tet2027SceneBackdrop";
import {
  drawRandomXam,
  TET_2027_XAM_STICKS,
  XAM_CATEGORIES,
  type Tet2027XamStick,
  type XamCategory,
  type XamRank,
} from "./tet-2027-xam-data";
import styles from "./tet-2027.module.css";

const FIRST_DRAW_STORAGE_KEY = "tet2027_xin_xam_first_draw_v1";

interface SavedFirstDraw {
  dateKey: string;
  stickId: number;
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function readTodayFirstStick(): Tet2027XamStick | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FIRST_DRAW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedFirstDraw>;
    if (parsed.dateKey !== getTodayDateKey() || typeof parsed.stickId !== "number") {
      return null;
    }
    return TET_2027_XAM_STICKS.find((item) => item.id === parsed.stickId) ?? null;
  } catch {
    return null;
  }
}

function saveTodayFirstStick(stickId: number): void {
  if (typeof window === "undefined") return;
  try {
    const existing = readTodayFirstStick();
    if (existing) return;
    const payload: SavedFirstDraw = {
      dateKey: getTodayDateKey(),
      stickId,
    };
    window.localStorage.setItem(FIRST_DRAW_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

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

export function Tet2027XinXamModal({
  open,
  theme,
  onClose,
  onCelebrate,
}: Tet2027XinXamModalProps) {
  const [category, setCategory] = useState<XamCategory>("all");
  const [isShaking, setIsShaking] = useState(false);
  const [currentStick, setCurrentStick] = useState<Tet2027XamStick | null>(null);
  const [firstStickToday, setFirstStickToday] = useState<Tet2027XamStick | null>(
    () => readTodayFirstStick(),
  );
  const [copied, setCopied] = useState(false);
  const shakeTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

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

  if (!open) return null;

  const handleShake = () => {
    if (isShaking) return;
    setCopied(false);
    setIsShaking(true);
    setCurrentStick(null);

    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }

    shakeTimerRef.current = window.setTimeout(() => {
      const drawn = drawRandomXam(category, currentStick?.id ?? null);
      setCurrentStick(drawn);
      setIsShaking(false);
      saveTodayFirstStick(drawn.id);
      setFirstStickToday((prev) => prev ?? drawn);
      if (drawn.rank === "THƯỢNG THƯỢNG" && onCelebrate) {
        onCelebrate(4);
      }
    }, 1250);
  };

  const handleCopyStick = async () => {
    if (!currentStick) return;
    const text = [
      `🎋 XIN XĂM ĐẦU NĂM TẾT ĐINH MÙI 2027`,
      `Quẻ số ${currentStick.code} — ${currentStick.title} (${currentStick.rank})`,
      "",
      ...currentStick.poem,
      "",
      `• Luận giải: ${currentStick.summary}`,
      `• Công danh: ${currentStick.career}`,
      `• Tài lộc: ${currentStick.wealth}`,
      `• Gia đạo & Tình duyên: ${currentStick.familyLove}`,
      `• Lời khuyên: ${currentStick.advice}`,
      `• Số may mắn: ${currentStick.luckyNumbers} | Màu hợp: ${currentStick.luckyColor} | Hướng tốt: ${currentStick.luckyDirection}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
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
                Xin Xăm Đầu Năm · Đinh Mùi 2027
              </h2>
              <p className={styles.xamSubtitle}>
                Tĩnh tâm khấn nguyện điều mong cầu rồi lắc ống xăm đón lộc Xuân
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

        {/* Category wish selector */}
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

        {/* Interactive Bamboo Tube OR Fortune Result Card */}
        {!currentStick ? (
          <div className={styles.xamStage}>
            <button
              type="button"
              onClick={handleShake}
              disabled={isShaking}
              className={`${styles.xamTubeButton} ${
                isShaking ? styles.xamTubeShaking : ""
              }`}
              aria-label="Lắc ống xin xăm"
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
                : "Bấm vào ống xăm hoặc nút bên dưới để gieo quẻ đầu năm"}
            </p>

            <div className={styles.xamPrimaryActions}>
              <button
                type="button"
                disabled={isShaking}
                onClick={handleShake}
                className={styles.xamPrimaryBtn}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{isShaking ? "Đang gieo quẻ..." : "Lắc Ống Xin Xăm"}</span>
              </button>

              {firstStickToday && !isShaking && (
                <button
                  type="button"
                  onClick={() => setCurrentStick(firstStickToday)}
                  className={styles.xamSecondaryBtn}
                >
                  Xem lại quẻ đầu hôm nay (#{firstStickToday.code})
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className={styles.xamResultWrap}>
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
                  <span className={styles.xamCodeBadge}>QUẺ SỐ {currentStick.code}</span>
                  <h3 className={styles.xamStickTitle}>{currentStick.title}</h3>
                  <span className={`${styles.xamRankBadge} ${getRankToneClass(currentStick.rank)}`}>
                    {currentStick.rank}
                  </span>
                </div>
              </div>

              <div className={styles.xamPoemBox}>
                {currentStick.poem.map((line, index) => (
                  <p key={index} className={styles.xamPoemLine}>
                    {line}
                  </p>
                ))}
              </div>

              <p className={styles.xamSummary}>{currentStick.summary}</p>

              <div className={styles.xamDetailGrid}>
                <div className={styles.xamDetailItem}>
                  <span className={styles.xamDetailLabel}>Công danh &amp; Sự nghiệp</span>
                  <p className={styles.xamDetailText}>{currentStick.career}</p>
                </div>
                <div className={styles.xamDetailItem}>
                  <span className={styles.xamDetailLabel}>Tài lộc</span>
                  <p className={styles.xamDetailText}>{currentStick.wealth}</p>
                </div>
                <div className={styles.xamDetailItem}>
                  <span className={styles.xamDetailLabel}>Gia đạo &amp; Tình duyên</span>
                  <p className={styles.xamDetailText}>{currentStick.familyLove}</p>
                </div>
                <div className={styles.xamDetailItem}>
                  <span className={styles.xamDetailLabel}>Lời khuyên đầu năm</span>
                  <p className={styles.xamDetailText}>{currentStick.advice}</p>
                </div>
              </div>

              <div className={styles.xamLuckyStrip}>
                <span className={styles.xamLuckyChip}>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Số may mắn: {currentStick.luckyNumbers}</span>
                </span>
                <span className={styles.xamLuckyChip}>
                  <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Màu hợp: {currentStick.luckyColor}</span>
                </span>
                <span className={styles.xamLuckyChip}>
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hướng tốt: {currentStick.luckyDirection}</span>
                </span>
              </div>
            </div>

            <div className={styles.xamResultActions}>
              <button
                type="button"
                onClick={handleShake}
                className={styles.xamPrimaryBtn}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Gieo quẻ khác</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyStick()}
                className={styles.xamSecondaryBtn}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Đã sao chép lá xăm</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Sao chép lá xăm</span>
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
