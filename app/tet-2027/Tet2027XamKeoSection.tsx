"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import type { KeoResult } from "./tet-2027-xam-daily";
import { playKeoTossSfx, playTempleBellSfx } from "./tet-2027-xam-audio";
import styles from "./tet-2027.module.css";

interface Tet2027XamKeoSectionProps {
  keoResult: KeoResult | null | undefined;
  keoRedrawn: boolean;
  isViewingToday: boolean;
  soundEnabled: boolean;
  onKeoResult: (result: KeoResult) => void;
  onRedrawOnce: () => void;
}

function rollKeoOutcome(): KeoResult {
  const r = Math.random();
  // Authentic temple-feel weighting: ~64% Nhất Âm Nhất Dương (Ứng), ~19% Song Dương (Cười), ~17% Song Âm (Chưa ứng)
  if (r < 0.64) return "ung";
  if (r < 0.83) return "cuoi";
  return "am";
}

function getKeoFaces(result: KeoResult | null | undefined): ["duong" | "am", "duong" | "am"] {
  if (result === "ung") return ["duong", "am"];
  if (result === "cuoi") return ["duong", "duong"];
  if (result === "am") return ["am", "am"];
  return ["duong", "am"];
}

export function Tet2027XamKeoSection({
  keoResult,
  keoRedrawn,
  isViewingToday,
  soundEnabled,
  onKeoResult,
  onRedrawOnce,
}: Tet2027XamKeoSectionProps) {
  const [isTossing, setIsTossing] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleTossKeo = () => {
    if (isTossing || !isViewingToday) return;
    setIsTossing(true);
    playKeoTossSfx(soundEnabled);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      const outcome = rollKeoOutcome();
      setIsTossing(false);
      onKeoResult(outcome);
      if (outcome === "ung") {
        playTempleBellSfx(soundEnabled, true);
      }
    }, 780);
  };

  const [leftFace, rightFace] = getKeoFaces(keoResult);

  return (
    <div className={styles.xamKeoCard}>
      <div className={styles.xamKeoHead}>
        <div>
          <span className={styles.xamKeoEyebrow}>Nghi thức chùa Việt</span>
          <h4 className={styles.xamKeoTitle}>Xin Keo Âm Dương xác nhận quẻ</h4>
        </div>
        {keoResult === "ung" && (
          <span className={styles.xamKeoSeal}>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Đã Ứng Keo</span>
          </span>
        )}
      </div>

      <div className={styles.xamKeoStage}>
        <div
          className={`${styles.xamKeoPiece} ${
            leftFace === "duong" ? styles.xamKeoDuong : styles.xamKeoAm
          } ${isTossing ? styles.xamKeoTossingLeft : ""}`}
          aria-hidden="true"
        >
          <span className={styles.xamKeoFaceLabel}>
            {leftFace === "duong" ? "DƯƠNG" : "ÂM"}
          </span>
        </div>

        <div
          className={`${styles.xamKeoPiece} ${
            rightFace === "duong" ? styles.xamKeoDuong : styles.xamKeoAm
          } ${isTossing ? styles.xamKeoTossingRight : ""}`}
          aria-hidden="true"
        >
          <span className={styles.xamKeoFaceLabel}>
            {rightFace === "duong" ? "DƯƠNG" : "ÂM"}
          </span>
        </div>
      </div>

      {isTossing ? (
        <p className={styles.xamKeoDesc}>Đang tung keo xin thần linh chứng giám...</p>
      ) : keoResult === "ung" ? (
        <p className={styles.xamKeoDescSuccess}>
          <strong>Nhất Âm Nhất Dương (Ứng Keo):</strong> Quẻ hôm nay đã được xác nhận linh ứng — cứ vững tâm làm theo lời dặn của thẻ xăm.
        </p>
      ) : keoResult === "cuoi" ? (
        <p className={styles.xamKeoDescWarn}>
          <strong>Song Dương (Keo Cười):</strong> Ý trời hoan hỉ nhưng chưa chốt hẳn — bạn có thể giữ nguyên quẻ này, tung keo lại hoặc thành tâm gieo lại 1 lần duy nhất hôm nay.
        </p>
      ) : keoResult === "am" ? (
        <p className={styles.xamKeoDescWarn}>
          <strong>Song Âm (Keo Úp):</strong> Quẻ chưa thật sự thuận khớp — hãy hít thở sâu, tĩnh tâm rồi gieo lại 1 lần duy nhất hôm nay nếu muốn.
        </p>
      ) : (
        <p className={styles.xamKeoDesc}>
          {isViewingToday
            ? "Theo lệ đi chùa, sau khi rút thẻ xăm hãy tung 2 miếng keo gỗ để xem quẻ có ứng với mình hôm nay không."
            : "Quẻ ngày trước chưa thực hiện nghi thức xin keo."}
        </p>
      )}

      {isViewingToday && keoResult !== "ung" && (
        <div className={styles.xamKeoActions}>
          <button
            type="button"
            disabled={isTossing}
            onClick={handleTossKeo}
            className={styles.xamKeoBtn}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isTossing
                ? "Đang tung keo..."
                : keoResult
                  ? "Tung Keo Lại"
                  : "Tung Keo Xin Xác Nhận"}
            </span>
          </button>

          {(keoResult === "cuoi" || keoResult === "am") && !keoRedrawn && (
            <button
              type="button"
              disabled={isTossing}
              onClick={onRedrawOnce}
              className={styles.xamKeoRedrawBtn}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gieo lại quẻ (còn 1 lượt)</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
