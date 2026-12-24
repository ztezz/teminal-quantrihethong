"use client";

import { useMemo, useState } from "react";
import { Award, CalendarDays, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { TET_2027_XAM_STICKS, type XamRank } from "./tet-2027-xam-data";
import {
  buildMonthCalendarGrid,
  computeCollectionStats,
  type DailyXamRecord,
} from "./tet-2027-xam-daily";
import styles from "./tet-2027.module.css";

interface Tet2027XamJournalPanelProps {
  history: readonly DailyXamRecord[];
  todayKey: string;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

function getDotClassForRank(rank: XamRank): string {
  switch (rank) {
    case "THƯỢNG THƯỢNG":
      return styles.xamCalDotSupreme;
    case "THƯỢNG CÁT":
      return styles.xamCalDotHigh;
    case "TRUNG CÁT":
      return styles.xamCalDotMid;
    default:
      return styles.xamCalDotSteady;
  }
}

export function Tet2027XamJournalPanel({
  history,
  todayKey,
  onSelectDate,
}: Tet2027XamJournalPanelProps) {
  const [todayYear, todayMonth] = useMemo(() => {
    const parts = todayKey.split("-").map((v) => Number.parseInt(v, 10));
    return [parts[0] || 2026, (parts[1] || 1) - 1];
  }, [todayKey]);

  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth);

  const cells = useMemo(
    () => buildMonthCalendarGrid(viewYear, viewMonth, history, todayKey),
    [viewYear, viewMonth, history, todayKey],
  );

  const stats = useMemo(() => computeCollectionStats(history), [history]);
  const collectedSet = useMemo(() => new Set(stats.collectedIds), [stats.collectedIds]);
  const progressPct = Math.round(
    (stats.collectedIds.length / Math.max(1, stats.totalSticks)) * 100,
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className={styles.xamJournalWrap}>
      {/* Monthly Fortune Calendar */}
      <div className={styles.xamCalCard}>
        <div className={styles.xamCalHeader}>
          <div className={styles.xamCalTitleGroup}>
            <CalendarDays className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <h3 className={styles.xamCalTitle}>
              Lịch Quẻ Tháng {viewMonth + 1}/{viewYear}
            </h3>
          </div>
          <div className={styles.xamCalNav}>
            <button
              type="button"
              onClick={handlePrevMonth}
              className={styles.xamCalNavBtn}
              aria-label="Tháng trước"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className={styles.xamCalNavBtn}
              aria-label="Tháng sau"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={styles.xamCalWeekdays}>
          {WEEKDAY_HEADERS.map((wd) => (
            <span key={wd} className={styles.xamCalWeekday}>
              {wd}
            </span>
          ))}
        </div>

        <div className={styles.xamCalGrid}>
          {cells.map((cell) => {
            const clickable = Boolean(cell.record);
            return (
              <button
                key={cell.dateKey}
                type="button"
                disabled={!clickable}
                onClick={() => {
                  if (cell.record) {
                    onSelectDate(cell.dateKey);
                  }
                }}
                title={
                  cell.stick
                    ? `${cell.dateKey}: Quẻ #${cell.stick.code} — ${cell.stick.title} (${cell.stick.rank})`
                    : undefined
                }
                className={`${styles.xamCalCell} ${
                  !cell.inCurrentMonth ? styles.xamCalCellMuted : ""
                } ${cell.isToday ? styles.xamCalCellToday : ""} ${
                  clickable ? styles.xamCalCellDrawn : ""
                }`}
              >
                <span className={styles.xamCalDayNum}>{cell.dayNumber}</span>
                {cell.stick && (
                  <span
                    className={`${styles.xamCalDot} ${getDotClassForRank(
                      cell.stick.rank,
                    )}`}
                  >
                    #{cell.stick.code}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className={styles.xamCalLegend}>
          <span>
            <i className={`${styles.xamLegendSwatch} ${styles.xamCalDotSupreme}`} />
            Thượng Thượng
          </span>
          <span>
            <i className={`${styles.xamLegendSwatch} ${styles.xamCalDotHigh}`} />
            Thượng Cát
          </span>
          <span>
            <i className={`${styles.xamLegendSwatch} ${styles.xamCalDotMid}`} />
            Trung Cát
          </span>
          <span>
            <i className={`${styles.xamLegendSwatch} ${styles.xamCalDotSteady}`} />
            Trung Bình
          </span>
        </div>
      </div>

      {/* Collection Album & Stats */}
      <div className={styles.xamAlbumCard}>
        <div className={styles.xamAlbumHead}>
          <div className={styles.xamCalTitleGroup}>
            <Award className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <h3 className={styles.xamCalTitle}>Bộ Sưu Tập Thẻ Xăm</h3>
          </div>
          <span className={styles.xamAlbumCounter}>
            {stats.collectedIds.length}/{stats.totalSticks} thẻ ({progressPct}%)
          </span>
        </div>

        <div className={styles.xamMetricTrack}>
          <div className={styles.xamMetricFill} style={{ width: `${progressPct}%` }} />
        </div>

        <div className={styles.xamRankStatsRow}>
          <span className={styles.xamRankStatPill}>
            Tổng số ngày gieo: <strong>{stats.totalDraws}</strong>
          </span>
          <span className={styles.xamRankStatPill}>
            Thượng Thượng: <strong>{stats.rankCounts["THƯỢNG THƯỢNG"]}</strong>
          </span>
          <span className={styles.xamRankStatPill}>
            Thượng Cát: <strong>{stats.rankCounts["THƯỢNG CÁT"]}</strong>
          </span>
          <span className={styles.xamRankStatPill}>
            Trung Cát/Bình:{" "}
            <strong>
              {stats.rankCounts["TRUNG CÁT"] + stats.rankCounts["TRUNG BÌNH"]}
            </strong>
          </span>
        </div>

        <div className={styles.xamAlbumGrid}>
          {TET_2027_XAM_STICKS.map((stick) => {
            const owned = collectedSet.has(stick.id);
            const matchedRecord = owned
              ? history.find((rec) => rec.stickId === stick.id)
              : null;

            return (
              <button
                key={stick.id}
                type="button"
                disabled={!matchedRecord}
                onClick={() => {
                  if (matchedRecord) {
                    onSelectDate(matchedRecord.dateKey);
                  }
                }}
                title={
                  owned
                    ? `Quẻ #${stick.code}: ${stick.title} (${stick.rank}) — Bấm để xem lại`
                    : `Quẻ #${stick.code} chưa mở khóa`
                }
                className={`${styles.xamAlbumChip} ${
                  owned ? styles.xamAlbumChipOwned : styles.xamAlbumChipLocked
                }`}
              >
                {owned ? (
                  <>
                    <span className={styles.xamAlbumCode}>#{stick.code}</span>
                    <span className={styles.xamAlbumRankDot} />
                  </>
                ) : (
                  <Lock className="h-3 w-3 opacity-45" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
