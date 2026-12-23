"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Disc3,
  Music2,
  PartyPopper,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";
import { NewYearCanvas } from "@/app/components/festive/NewYearCanvas";
import { TET_CELEBRATE_EVENT } from "@/app/components/festive/NewYearDecorOverlay";
import {
  ChristmasAudioEngine,
  getTracksForTheme,
} from "@/lib/client/christmas-audio";
import type { FestiveTrackId } from "@/lib/client/festive-preferences";
import { playNewYearChime } from "@/lib/client/festive-sfx";
import {
  calculateTetCountdown,
  createDemoTet2027Preset,
  formatVietnamFullDate,
  getSolarNewYear2027Preset,
  getTet2027Preset,
  padTwo,
  type TetCountdownSnapshot,
  type TetTargetPreset,
} from "@/lib/tet-countdown";
import { getLunarYearCanChi, getVietnamClock } from "@/lib/vietnam-clock";
import { Tet2027SceneBackdrop } from "./Tet2027SceneBackdrop";
import styles from "./tet-2027.module.css";

const NEW_YEAR_TRACKS = getTracksForTheme("new-year");

export function Tet2027Client() {
  const [preset, setPreset] = useState<TetTargetPreset>(() => getTet2027Preset());
  const [nowDate, setNowDate] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState<TetCountdownSnapshot>(() => ({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalMs: 0,
    isArrived: false,
  }));
  const [effectsEnabled, setEffectsEnabled] = useState(true);

  // Built-in synth + optional local audio file player state
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const [muted, setMuted] = useState(false);
  const [customAudio, setCustomAudio] = useState<{ name: string; url: string } | null>(null);
  const [audioStatus, setAudioStatus] = useState<string | null>(null);

  const engineRef = useRef<ChristmasAudioEngine | null>(null);
  const customAudioRef = useRef<HTMLAudioElement | null>(null);
  const celebratedTargetRef = useRef<number | null>(null);

  const currentTrack = NEW_YEAR_TRACKS[trackIndex] ?? NEW_YEAR_TRACKS[0];
  const effectiveVolume = muted ? 0 : volume;

  const triggerFireworks = useCallback(
    (rockets = 6) => {
      if (typeof window === "undefined") return;
      window.dispatchEvent(
        new CustomEvent(TET_CELEBRATE_EVENT, { detail: { rockets } }),
      );
      if (effectiveVolume > 0.01) {
        playNewYearChime(effectiveVolume);
      }
    },
    [effectiveVolume],
  );

  // Live Vietnam date & time clock (updates every second)
  useEffect(() => {
    const syncClock = () => setNowDate(new Date());
    syncClock();
    const timer = window.setInterval(syncClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Countdown timer: ticks until targetMs is reached, then stops cleanly at 00:00:00:00
  useEffect(() => {
    let intervalId: number | null = null;

    const tick = () => {
      const snap = calculateTetCountdown(Date.now(), preset.targetMs);
      setCountdown(snap);

      if (snap.isArrived) {
        if (intervalId !== null) {
          window.clearInterval(intervalId);
          intervalId = null;
        }
        if (celebratedTargetRef.current !== preset.targetMs) {
          celebratedTargetRef.current = preset.targetMs;
          window.dispatchEvent(
            new CustomEvent(TET_CELEBRATE_EVENT, { detail: { rockets: 6 } }),
          );
          if (effectiveVolume > 0.01) {
            playNewYearChime(effectiveVolume);
          }
        }
      }
    };

    tick();
    const initialSnap = calculateTetCountdown(Date.now(), preset.targetMs);
    if (!initialSnap.isArrived) {
      intervalId = window.setInterval(tick, 250);
    }

    return () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [preset.targetMs, effectiveVolume]);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
      if (customAudioRef.current) {
        customAudioRef.current.pause();
      }
    };
  }, []);

  useEffect(() => {
    const url = customAudio?.url;
    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [customAudio?.url]);

  useEffect(() => {
    engineRef.current?.setVolume(effectiveVolume);
    if (customAudioRef.current) {
      customAudioRef.current.volume = effectiveVolume;
    }
  }, [effectiveVolume]);

  const ensureEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new ChristmasAudioEngine((nextId: FestiveTrackId) => {
        const nextIdx = NEW_YEAR_TRACKS.findIndex((t) => t.id === nextId);
        if (nextIdx >= 0) {
          setTrackIndex(nextIdx);
        }
      });
      engineRef.current.setTheme("new-year");
      engineRef.current.setVolume(effectiveVolume);
    }
    return engineRef.current;
  }, [effectiveVolume]);

  const stopAllPlayback = useCallback(() => {
    engineRef.current?.pause();
    if (customAudioRef.current) {
      customAudioRef.current.pause();
    }
    setIsPlaying(false);
  }, []);

  const handleTogglePlay = async () => {
    setAudioStatus(null);
    if (isPlaying) {
      stopAllPlayback();
      return;
    }

    if (customAudio && customAudioRef.current) {
      try {
        customAudioRef.current.volume = effectiveVolume;
        await customAudioRef.current.play();
        setIsPlaying(true);
      } catch {
        setAudioStatus("Trình duyệt chưa cho phép phát file âm thanh này.");
        setIsPlaying(false);
      }
      return;
    }

    const engine = ensureEngine();
    engine.setTheme("new-year");
    engine.setTrack(currentTrack.id, false);
    engine.setVolume(effectiveVolume);
    const started = await engine.start();
    if (started) {
      setIsPlaying(true);
    } else {
      setAudioStatus("Hãy bấm nút Phát lại để kích hoạt âm thanh.");
      setIsPlaying(false);
    }
  };

  const handleSelectBuiltInTrack = async (nextIndex: number) => {
    const safeIndex =
      ((nextIndex % NEW_YEAR_TRACKS.length) + NEW_YEAR_TRACKS.length) %
      NEW_YEAR_TRACKS.length;
    setTrackIndex(safeIndex);
    setAudioStatus(null);

    if (customAudio) {
      if (customAudioRef.current) {
        customAudioRef.current.pause();
      }
      setCustomAudio(null);
    }

    const chosen = NEW_YEAR_TRACKS[safeIndex];
    const engine = ensureEngine();
    engine.setTheme("new-year");
    engine.setTrack(chosen.id, true);
    engine.setVolume(effectiveVolume);
    const started = await engine.start();
    setIsPlaying(started);
  };

  const handleUploadCustomAudio = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    engineRef.current?.pause();
    const objectUrl = URL.createObjectURL(file);
    setCustomAudio({
      name: file.name.replace(/\.[^.]+$/, ""),
      url: objectUrl,
    });
    setAudioStatus(null);

    window.setTimeout(async () => {
      if (!customAudioRef.current) return;
      try {
        customAudioRef.current.volume = effectiveVolume;
        await customAudioRef.current.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
        setAudioStatus("Đã nạp file nhạc — hãy bấm Phát để nghe.");
      }
    }, 60);
  };

  const handleSelectTet2027 = () => {
    celebratedTargetRef.current = null;
    setPreset(getTet2027Preset());
  };

  const handleSelectSolar2027 = () => {
    celebratedTargetRef.current = null;
    setPreset(getSolarNewYear2027Preset());
  };

  const handleStartDemo = () => {
    celebratedTargetRef.current = null;
    setPreset(createDemoTet2027Preset(Date.now(), 10));
  };

  const clock = nowDate ? getVietnamClock(nowDate) : null;
  const fullSolarDate = nowDate ? formatVietnamFullDate(nowDate) : "Đang cập nhật...";
  const currentLunarYear = clock ? Number(clock.lunar.split("/")[2]?.slice(0, 4)) : 2026;
  const currentCanChi = Number.isFinite(currentLunarYear)
    ? getLunarYearCanChi(currentLunarYear)
    : "Bính Ngọ";

  const activeTrackTitle = customAudio ? customAudio.name : currentTrack.subtitle;
  const activeTrackSub = customAudio ? "Nhạc từ máy" : currentTrack.title;

  return (
    <div className={styles.page}>
      {/* Full-bleed living painting + clouds + lanterns + hoa mai / hoa đào */}
      <Tet2027SceneBackdrop animated={effectsEnabled} />
      <NewYearCanvas enabled={effectsEnabled} intensity={countdown.isArrived ? "heavy" : "normal"} />

      {customAudio && (
        <audio
          ref={customAudioRef}
          src={customAudio.url}
          loop
          onEnded={() => setIsPlaying(false)}
          aria-hidden="true"
        />
      )}

      <main className={styles.stage}>
        {/* Floating Top Bar: Back + Live Date/Time + Controls */}
        <header className={styles.topBar}>
          <Link href="/" className={styles.ghostPill}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Trang Chủ</span>
          </Link>

          <div
            className={styles.floatingClock}
            aria-label={
              clock
                ? `Giờ Việt Nam ${clock.time}, ${fullSolarDate}, âm lịch ${clock.lunar}`
                : "Ngày giờ hiện tại"
            }
          >
            <span className={styles.clockTime}>
              {clock ? clock.time : "--:--:--"}
            </span>
            <span className={styles.clockDivider} aria-hidden="true">·</span>
            <span className={styles.clockDate}>{fullSolarDate}</span>
            <span className={styles.clockDivider} aria-hidden="true">·</span>
            <span className={styles.clockLunar}>
              Âm lịch {clock ? `${clock.lunar} (${currentCanChi})` : "--/--/----"}
            </span>
          </div>

          <div className={styles.topActions}>
            <button
              type="button"
              onClick={() => setEffectsEnabled((prev) => !prev)}
              aria-pressed={effectsEnabled}
              className={styles.ghostPill}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span className={styles.hideOnMobile}>
                {effectsEnabled ? "Tắt hiệu ứng" : "Bật hiệu ứng"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => triggerFireworks(6)}
              className={`${styles.ghostPill} ${styles.goldPill}`}
            >
              <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pháo hoa</span>
            </button>
          </div>
        </header>

        {/* Centerpiece Floating Directly Over the Full-Bleed Painting */}
        <section className={styles.centerpiece} aria-label="Đếm ngược Tết 2027">
          <p className={styles.eyebrow}>
            ✦ {preset.label} · {preset.canChi} {preset.year} · {preset.solarDateLabel} ✦
          </p>

          <h1 className={styles.mainTitle}>
            {countdown.isArrived
              ? `CHÚC MỪNG NĂM MỚI ${preset.year}`
              : `Đếm Ngược Tết ${preset.canChi} ${preset.year}`}
          </h1>

          {/* Open-Air Monumental Countdown (No Boxes!) */}
          <div
            className={`${styles.openCountdown} ${
              countdown.isArrived ? styles.openCountdownStopped : ""
            }`}
            role="timer"
            aria-live="polite"
            aria-atomic="true"
          >
            <div className={styles.unitGroup}>
              <span className={styles.unitNumber}>{padTwo(countdown.days)}</span>
              <span className={styles.unitLabel}>Ngày</span>
            </div>

            <span className={styles.colon} aria-hidden="true">:</span>

            <div className={styles.unitGroup}>
              <span className={styles.unitNumber}>{padTwo(countdown.hours)}</span>
              <span className={styles.unitLabel}>Giờ</span>
            </div>

            <span className={styles.colon} aria-hidden="true">:</span>

            <div className={styles.unitGroup}>
              <span className={styles.unitNumber}>{padTwo(countdown.minutes)}</span>
              <span className={styles.unitLabel}>Phút</span>
            </div>

            <span className={styles.colon} aria-hidden="true">:</span>

            <div className={styles.unitGroup}>
              <span className={styles.unitNumber}>{padTwo(countdown.seconds)}</span>
              <span className={styles.unitLabel}>Giây</span>
            </div>
          </div>

          {countdown.isArrived ? (
            <div className={styles.celebrationText} role="status">
              <p className={styles.celebrationLine}>
                🎆 Xuân {preset.canChi} {preset.year} đã về — Đồng hồ đã dừng ở 00:00:00:00 🎆
              </p>
              <p className={styles.wishPoetic}>
                Kính chúc An Khang Thịnh Vượng · Tấn Tài Tấn Lộc · Vạn Sự Như Ý!
              </p>
            </div>
          ) : (
            <p className={styles.wishPoetic}>
              An Khang Thịnh Vượng · Tấn Tài Tấn Lộc · Vạn Sự Như Ý
            </p>
          )}

          {/* Delicate Floating Target Switcher */}
          <div className={styles.modeStrip}>
            <button
              type="button"
              onClick={handleSelectTet2027}
              className={`${styles.modeLink} ${
                preset.id === "tet-2027" ? styles.modeLinkActive : ""
              }`}
            >
              Tết Nguyên Đán 2027 (06/02)
            </button>
            <span className={styles.modeDot} aria-hidden="true">•</span>
            <button
              type="button"
              onClick={handleSelectSolar2027}
              className={`${styles.modeLink} ${
                preset.id === "solar-2027" ? styles.modeLinkActive : ""
              }`}
            >
              Tết Dương Lịch 2027 (01/01)
            </button>
            <span className={styles.modeDot} aria-hidden="true">•</span>
            <button
              type="button"
              onClick={handleStartDemo}
              className={`${styles.modeLink} ${
                preset.id === "demo-10s" ? styles.modeLinkActive : ""
              }`}
            >
              <RotateCcw className="h-3 w-3 inline-block mr-1" aria-hidden="true" />
              Thử đếm ngược 10 giây
            </button>
          </div>
        </section>

        {/* Sleek Floating Bottom Music Dock */}
        <footer className={styles.musicDockWrap} aria-label="Trình phát nhạc Xuân">
          <div className={styles.musicDock}>
            <div className={styles.dockTrackInfo}>
              <span className={styles.dockDisc} aria-hidden="true">
                <Disc3 className={`h-4 w-4 ${isPlaying ? styles.discSpin : ""}`} />
              </span>
              <div className={styles.dockMeta}>
                <span className={styles.dockTitle}>{activeTrackTitle}</span>
                <span className={styles.dockSubtitle}>{activeTrackSub}</span>
              </div>
              <div className={styles.equalizer} aria-hidden="true">
                <span className={`${styles.eqBar} ${isPlaying ? styles.eqBarActive : ""}`} />
                <span className={`${styles.eqBar} ${isPlaying ? styles.eqBarActive : ""}`} />
                <span className={`${styles.eqBar} ${isPlaying ? styles.eqBarActive : ""}`} />
              </div>
            </div>

            <div className={styles.dockControls}>
              <button
                type="button"
                onClick={() => void handleSelectBuiltInTrack(trackIndex - 1)}
                aria-label="Bài trước"
                className={styles.dockIconBtn}
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => void handleTogglePlay()}
                aria-label={isPlaying ? "Tạm dừng nhạc" : "Phát nhạc"}
                className={styles.dockPlayBtn}
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 translate-x-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleSelectBuiltInTrack(trackIndex + 1)}
                aria-label="Bài tiếp theo"
                className={styles.dockIconBtn}
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className={styles.dockExtras}>
              <div className={styles.dockVolume}>
                <button
                  type="button"
                  onClick={() => setMuted((prev) => !prev)}
                  aria-label={muted ? "Bật tiếng" : "Tắt tiếng"}
                  className={styles.dockIconBtn}
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-3.5 w-3.5" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    setVolume(next);
                    if (next > 0 && muted) setMuted(false);
                  }}
                  aria-label="Âm lượng nhạc Xuân"
                  className={styles.volumeSlider}
                />
              </div>

              {NEW_YEAR_TRACKS.map((track, idx) => {
                const active = !customAudio && idx === trackIndex;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => void handleSelectBuiltInTrack(idx)}
                    className={`${styles.trackPill} ${
                      active ? styles.trackPillActive : ""
                    }`}
                  >
                    <Music2 className="h-3 w-3" aria-hidden="true" />
                    <span>{track.subtitle}</span>
                  </button>
                );
              })}

              <label className={styles.uploadPill} title="Chọn nhạc MP3 từ máy">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>MP3</span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(event) => void handleUploadCustomAudio(event)}
                  className={styles.hiddenInput}
                />
              </label>
            </div>
          </div>

          {audioStatus && (
            <p className={styles.audioNotice} role="status">
              {audioStatus}
            </p>
          )}
        </footer>
      </main>
    </div>
  );
}
