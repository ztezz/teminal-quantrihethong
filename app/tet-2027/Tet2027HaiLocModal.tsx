"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Gift,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import type { Tet2027Theme } from "./Tet2027SceneBackdrop";
import {
  pickRandomHaiLoc,
  TET_2027_HAI_LOC_ITEMS,
  TREE_ENVELOPE_SEALS,
  type HaiLocTier,
  type Tet2027HaiLocItem,
} from "./tet-2027-hailoc-data";
import styles from "./tet-2027.module.css";

const HAI_LOC_STORAGE_KEY = "tet2027_hai_loc_today_v1";

/** Natural canopy anchor coordinates (% of the 4:3 golden money tree canvas) */
const TREE_ENVELOPE_SLOTS: ReadonlyArray<{ left: string; top: string; tilt: number }> = [
  { left: "21%", top: "24%", tilt: -2.2 },
  { left: "39%", top: "11%", tilt: 1.8 },
  { left: "61%", top: "11%", tilt: -1.8 },
  { left: "79%", top: "24%", tilt: 2.2 },
  { left: "11%", top: "45%", tilt: -2.6 },
  { left: "31%", top: "41%", tilt: 2.0 },
  { left: "50%", top: "31%", tilt: -1.5 },
  { left: "69%", top: "41%", tilt: -2.0 },
  { left: "89%", top: "45%", tilt: 2.6 },
];

interface SavedHaiLocToday {
  dateKey: string;
  firstId: number;
  pickedCount: number;
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function readTodayHaiLoc(): { firstItem: Tet2027HaiLocItem | null; pickedCount: number } {
  if (typeof window === "undefined") {
    return { firstItem: null, pickedCount: 0 };
  }
  try {
    const raw = window.localStorage.getItem(HAI_LOC_STORAGE_KEY);
    if (!raw) return { firstItem: null, pickedCount: 0 };
    const parsed = JSON.parse(raw) as Partial<SavedHaiLocToday>;
    if (parsed.dateKey !== getTodayDateKey() || typeof parsed.firstId !== "number") {
      return { firstItem: null, pickedCount: 0 };
    }
    const found =
      TET_2027_HAI_LOC_ITEMS.find((item) => item.id === parsed.firstId) ?? null;
    return {
      firstItem: found,
      pickedCount: typeof parsed.pickedCount === "number" ? parsed.pickedCount : 1,
    };
  } catch {
    return { firstItem: null, pickedCount: 0 };
  }
}

function saveTodayHaiLoc(itemId: number): number {
  if (typeof window === "undefined") return 1;
  try {
    const current = readTodayHaiLoc();
    const nextCount = current.pickedCount + 1;
    const payload: SavedHaiLocToday = {
      dateKey: getTodayDateKey(),
      firstId: current.firstItem?.id ?? itemId,
      pickedCount: nextCount,
    };
    window.localStorage.setItem(HAI_LOC_STORAGE_KEY, JSON.stringify(payload));
    return nextCount;
  } catch {
    return 1;
  }
}

function getTierClass(tier: HaiLocTier): string {
  switch (tier) {
    case "KIM LỘC":
      return styles.haiLocTierGold;
    case "ĐẠI LỘC":
      return styles.haiLocTierCrimson;
    default:
      return styles.haiLocTierJade;
  }
}

export interface Tet2027HaiLocModalProps {
  open: boolean;
  theme: Tet2027Theme;
  onClose: () => void;
  onCelebrate?: (rockets: number) => void;
  onGrandCelebrate?: () => void;
}

export function Tet2027HaiLocModal({
  open,
  theme,
  onClose,
  onCelebrate,
  onGrandCelebrate,
}: Tet2027HaiLocModalProps) {
  const [pickingIdx, setPickingIdx] = useState<number | null>(null);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [currentLoc, setCurrentLoc] = useState<Tet2027HaiLocItem | null>(null);
  const [firstLocToday, setFirstLocToday] = useState<Tet2027HaiLocItem | null>(
    () => readTodayHaiLoc().firstItem,
  );
  const [todayCount, setTodayCount] = useState<number>(
    () => readTodayHaiLoc().pickedCount,
  );
  const [copied, setCopied] = useState(false);

  const pickTimerRef = useRef<number | null>(null);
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
      if (pickTimerRef.current !== null) {
        window.clearTimeout(pickTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!open) return null;

  const handlePickEnvelope = (envelopeIdx: number) => {
    if (pickingIdx !== null) return;
    setCopied(false);
    setPickingIdx(envelopeIdx);

    if (pickTimerRef.current !== null) {
      window.clearTimeout(pickTimerRef.current);
    }

    pickTimerRef.current = window.setTimeout(() => {
      const drawn = pickRandomHaiLoc(currentLoc?.id ?? null);
      setCurrentLoc(drawn);
      setPickingIdx(null);
      setPickedIndices((prev) =>
        prev.includes(envelopeIdx) ? prev : [...prev, envelopeIdx],
      );
      const nextCount = saveTodayHaiLoc(drawn.id);
      setTodayCount(nextCount);
      setFirstLocToday((prev) => prev ?? drawn);

      if (drawn.tier === "KIM LỘC" && onGrandCelebrate) {
        onGrandCelebrate();
      } else if (onCelebrate) {
        onCelebrate(drawn.tier === "ĐẠI LỘC" ? 4 : 2);
      }
    }, 680);
  };

  const handleCopyLoc = async () => {
    if (!currentLoc) return;
    const text = [
      `🧧 HÁI LỘC ĐẦU NĂM TẾT ĐINH MÙI 2027`,
      `Chữ Lộc: ${currentLoc.calligraphy} — ${currentLoc.title} (${currentLoc.tier})`,
      `Lộc vía may mắn: ${currentLoc.luckyAmount}`,
      "",
      currentLoc.couplet[0],
      currentLoc.couplet[1],
      "",
      `• Lời chúc: ${currentLoc.message}`,
      `• Mẹo đón lộc: ${currentLoc.luckyAction}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleResetTree = () => {
    setCurrentLoc(null);
    if (pickedIndices.length >= TREE_ENVELOPE_SEALS.length) {
      setPickedIndices([]);
    }
  };

  return (
    <div
      className={styles.xamBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tet-hailoc-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`${styles.xamDialog} ${styles.haiLocDialog} ${
          theme === "blue" ? styles.xamDialogBlue : styles.xamDialogRed
        }`}
      >
        <div className={styles.xamHeader}>
          <div className={styles.xamTitleGroup}>
            <span className={styles.xamTitleIcon} aria-hidden="true">
              <Gift className="h-4 w-4" />
            </span>
            <div>
              <h2 id="tet-hailoc-title" className={styles.xamTitle}>
                Hái Lộc Đầu Năm · Đinh Mùi 2027
              </h2>
              <p className={styles.xamSubtitle}>
                Chạm vào bao lì xì treo trên Cây Tiền Vàng để hái chữ lộc may mắn đầu xuân
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={styles.xamCloseBtn}
            aria-label="Đóng cửa sổ Hái Lộc"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!currentLoc ? (
          <div className={styles.haiLocStage}>
            {/* Illustrated Golden Money Tree with Hanging Interactive Red Envelopes */}
            <div className={styles.haiLocTreeScene}>
              <div className={styles.haiLocTreeAura} aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/festive/tet/v2/hai-loc-tree.webp"
                alt="Cây Tiền Vàng Hái Lộc Đầu Năm Đinh Mùi 2027"
                className={styles.haiLocTreeImg}
                draggable={false}
              />

              {TREE_ENVELOPE_SEALS.map((seal, idx) => {
                const slot = TREE_ENVELOPE_SLOTS[idx];
                const isPicking = pickingIdx === idx;
                const alreadyPicked = pickedIndices.includes(idx);
                return (
                  <button
                    key={seal}
                    type="button"
                    disabled={pickingIdx !== null}
                    onClick={() => handlePickEnvelope(idx)}
                    className={`${styles.haiLocTreeEnvelope} ${
                      isPicking ? styles.haiLocEnvelopePicking : ""
                    } ${alreadyPicked ? styles.haiLocEnvelopePicked : ""}`}
                    style={{
                      left: slot.left,
                      top: slot.top,
                      animationDelay: `${(idx % 5) * 0.38}s`,
                    }}
                    aria-label={`Hái bao lì xì chữ ${seal}`}
                    title={
                      isPicking
                        ? "Đang mở bao lì xì..."
                        : alreadyPicked
                          ? `Bao ${seal} (đã hái — bấm để hái lại)`
                          : `Bấm để hái bao lì xì ${seal}`
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/festive/tet/v2/hai-loc-envelope.webp"
                      alt=""
                      aria-hidden="true"
                      className={styles.haiLocEnvelopeImg}
                      draggable={false}
                    />
                    <span className={styles.haiLocEnvelopeSeal}>{seal}</span>
                  </button>
                );
              })}
            </div>

            <div className={styles.haiLocFooterBar}>
              <span className={styles.haiLocHintText}>
                {pickingIdx !== null
                  ? "Đang mở bao lì xì đón lộc Xuân..."
                  : todayCount > 0
                    ? `Hôm nay bạn đã hái ${todayCount} lộc Xuân từ Cây Tiền Vàng`
                    : "Chọn một bao lì xì đang treo trên cây để hái lộc đầu năm"}
              </span>

              {firstLocToday && (
                <button
                  type="button"
                  onClick={() => setCurrentLoc(firstLocToday)}
                  className={styles.haiLocReopenBtn}
                >
                  Xem lại lộc đầu ngày ({firstLocToday.calligraphy})
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className={styles.haiLocResultCard}>
            <div className={styles.haiLocResultTop}>
              <div className={styles.haiLocResultEnvelopeWrap} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/festive/tet/v2/hai-loc-envelope.webp"
                  alt=""
                  className={styles.haiLocResultEnvelopeImg}
                  draggable={false}
                />
                <span className={styles.haiLocResultEnvelopeSeal}>
                  {currentLoc.calligraphy}
                </span>
              </div>

              <div className={styles.haiLocResultHead}>
                <div className={styles.haiLocBadges}>
                  <span
                    className={`${styles.haiLocTierBadge} ${getTierClass(currentLoc.tier)}`}
                  >
                    {currentLoc.tier}
                  </span>
                  <span className={styles.haiLocCatBadge}>
                    {currentLoc.category}
                  </span>
                </div>
                <h3 className={styles.haiLocResultTitle}>{currentLoc.title}</h3>
                <div className={styles.haiLocAmountRow}>
                  <span className={styles.haiLocAmountLabel}>Lộc vía đầu năm:</span>
                  <span className={styles.haiLocAmountValue}>
                    {currentLoc.luckyAmount}
                  </span>
                </div>
              </div>
            </div>

            <div className={styles.haiLocCoupletBox}>
              <p>{currentLoc.couplet[0]}</p>
              <p>{currentLoc.couplet[1]}</p>
            </div>

            <p className={styles.haiLocMessage}>{currentLoc.message}</p>

            <div className={styles.haiLocActionTip}>
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                <strong>Mẹo đón lộc:</strong> {currentLoc.luckyAction}
              </span>
            </div>

            <div className={styles.haiLocResultActions}>
              <button
                type="button"
                onClick={handleResetTree}
                className={`${styles.utilPill} ${styles.utilGoldPill}`}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hái bao khác</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyLoc()}
                className={styles.utilPill}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Đã sao chép lộc</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Chép lời chúc</span>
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
