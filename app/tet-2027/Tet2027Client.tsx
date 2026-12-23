"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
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
import styles from "./tet-2027.module.css";

const NEW_YEAR_TRACKS = getTracksForTheme("new-year");

const TET_WISHES = [
  {
    title: "An Khang Thịnh Vượng",
    text: "Năm Đinh Mùi 2027 chúc gia đạo bình an, sức khỏe dồi dào, tài lộc sung túc và tràn đầy năng lượng.",
  },
  {
    title: "Tấn Tài Tấn Lộc",
    text: "Công việc hanh thông, sự nghiệp thăng hoa, mọi dự định đầu xuân đều gặt hái thành công rực rỡ.",
  },
  {
    title: "Vạn Sự Như Ý",
    text: "Mỗi ngày trong năm mới đều rộn ràng niềm vui, may mắn song hành và hạnh phúc trọn vẹn.",
  },
] as const;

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

  // Cleanup Web Audio synth & custom audio URL on unmount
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

  // Sync volume to active playback source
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

  const activeTrackTitle = customAudio ? customAudio.name : currentTrack.title;
  const activeTrackSubtitle = customAudio
    ? "Nhạc Xuân từ thiết bị của bạn"
    : `${currentTrack.subtitle} · Nhạc Xuân tổng hợp`;

  return (
    <div className={styles.page}>
      <div className={styles.ambientGlow} aria-hidden="true" />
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

      <main className={styles.container}>
        {/* Top Navigation Bar */}
        <header className={styles.topBar}>
          <Link href="/" className={styles.backLink}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Quay về Trang Chủ</span>
          </Link>

          <div className={styles.topActions}>
            <button
              type="button"
              onClick={() => setEffectsEnabled((prev) => !prev)}
              aria-pressed={effectsEnabled}
              className={styles.pillButton}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>{effectsEnabled ? "Tắt hoa rơi & pháo hoa" : "Bật hoa rơi & pháo hoa"}</span>
            </button>

            <button
              type="button"
              onClick={() => triggerFireworks(6)}
              className={`${styles.pillButton} ${styles.pillButtonPrimary}`}
            >
              <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bắn pháo hoa</span>
            </button>
          </div>
        </header>

        {/* Hero Banner with Generated Tet 2027 Artwork */}
        <section className={styles.heroCard} aria-label="Hình ảnh chào xuân Tết 2027">
          <div className={styles.heroImageWrap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/tet-2027-hero.jpg"
              alt="Minh họa Tết Nguyên Đán Đinh Mùi 2027 với pháo hoa vàng, hoa mai, hoa đào và đèn lồng đỏ"
              fetchPriority="high"
              className={styles.heroImage}
            />
            <div className={styles.heroOverlay}>
              <div className={styles.heroBadges}>
                <span className={styles.badgeGold}>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tết Nguyên Đán {preset.canChi} {preset.year}</span>
                </span>
                <span className={styles.badgeGold}>
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{preset.solarDateLabel}</span>
                </span>
              </div>

              <div className={styles.heroCopy}>
                <h1 className={styles.heroTitle}>
                  {countdown.isArrived
                    ? `Chúc Mừng Năm Mới ${preset.year}!`
                    : `Đếm Ngược Tết ${preset.canChi} ${preset.year}`}
                </h1>
                <p className={styles.heroSubtitle}>
                  {countdown.isArrived
                    ? `Khoảnh khắc Giao Thừa năm ${preset.canChi} ${preset.year} đã điểm — đồng hồ đếm ngược đã dừng lại để chào đón năm mới an khang, rực rỡ!`
                    : "Cùng lắng nghe giai điệu mùa xuân, theo dõi ngày giờ Việt Nam và chờ đón khoảnh khắc Giao Thừa thiêng liêng."}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content Grid: Countdown + Date/Time & Music Player */}
        <div className={styles.mainGrid}>
          {/* Countdown Section */}
          <section className={styles.glassCard} aria-label="Đồng hồ đếm ngược Tết 2027">
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                <PartyPopper className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>
                  {countdown.isArrived ? "Đã Đến Tết 2027!" : "Đồng Hồ Đếm Ngược"}
                </span>
              </h2>
              <span className={styles.targetTag}>{preset.label}</span>
            </div>

            <div
              className={styles.countdownGrid}
              role="timer"
              aria-live="polite"
              aria-atomic="true"
            >
              <div
                className={`${styles.timeBox} ${
                  countdown.isArrived ? styles.timeBoxStopped : ""
                }`}
              >
                <span className={styles.timeValue}>{padTwo(countdown.days)}</span>
                <span className={styles.timeLabel}>Ngày</span>
              </div>
              <div
                className={`${styles.timeBox} ${
                  countdown.isArrived ? styles.timeBoxStopped : ""
                }`}
              >
                <span className={styles.timeValue}>{padTwo(countdown.hours)}</span>
                <span className={styles.timeLabel}>Giờ</span>
              </div>
              <div
                className={`${styles.timeBox} ${
                  countdown.isArrived ? styles.timeBoxStopped : ""
                }`}
              >
                <span className={styles.timeValue}>{padTwo(countdown.minutes)}</span>
                <span className={styles.timeLabel}>Phút</span>
              </div>
              <div
                className={`${styles.timeBox} ${
                  countdown.isArrived ? styles.timeBoxStopped : ""
                }`}
              >
                <span className={styles.timeValue}>{padTwo(countdown.seconds)}</span>
                <span className={styles.timeLabel}>Giây</span>
              </div>
            </div>

            {countdown.isArrived && (
              <div className={styles.celebrationBanner} role="status">
                <p className={styles.celebrationHeading}>
                  🎆 CHÚC MỪNG NĂM MỚI {preset.year} 🎆
                </p>
                <p className={styles.celebrationSubtext}>
                  Xuân {preset.canChi} đã về! Đồng hồ đếm ngược đã dừng ở{" "}
                  <strong>00:00:00:00</strong>. Kính chúc bạn và gia đình một năm mới{" "}
                  <strong>An Khang Thịnh Vượng · Tấn Tài Tấn Lộc · Vạn Sự Như Ý</strong>!
                </p>
              </div>
            )}

            <div className={styles.presetRow}>
              <button
                type="button"
                onClick={handleSelectTet2027}
                className={`${styles.presetBtn} ${
                  preset.id === "tet-2027" ? styles.presetBtnActive : ""
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tết Nguyên Đán 2027 (06/02)</span>
              </button>

              <button
                type="button"
                onClick={handleSelectSolar2027}
                className={`${styles.presetBtn} ${
                  preset.id === "solar-2027" ? styles.presetBtnActive : ""
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tết Dương Lịch 2027 (01/01)</span>
              </button>

              <button
                type="button"
                onClick={handleStartDemo}
                className={`${styles.presetBtn} ${
                  preset.id === "demo-10s" ? styles.presetBtnActive : ""
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Thử đếm ngược 10 giây</span>
              </button>
            </div>
          </section>

          {/* Right Column: Live Date & Time + Music Player */}
          <div className={styles.rightStack}>
            {/* Real-time Date & Time Card */}
            <section className={styles.glassCard} aria-label="Ngày giờ hiện tại">
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>
                  <Clock className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>Ngày &amp; Giờ Hiện Tại</span>
                </h2>
                <span className={styles.tzBadge}>GMT+7 · VN</span>
              </div>

              <div className={styles.clockDisplay}>
                <div className={styles.liveTimeRow}>
                  <span className={styles.liveTime}>
                    {clock ? clock.time : "--:--:--"}
                  </span>
                </div>

                <div className={styles.dateGrid}>
                  <div className={styles.dateItem}>
                    <span className={styles.dateLabel}>Dương lịch</span>
                    <span className={styles.dateValue}>{fullSolarDate}</span>
                  </div>
                  <div className={styles.dateItem}>
                    <span className={styles.dateLabel}>Âm lịch</span>
                    <span className={styles.dateValue}>
                      {clock ? `${clock.lunar} · Năm ${currentCanChi}` : "--/--/----"}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Built-in Music Player Card */}
            <section className={`${styles.glassCard} ${styles.playerCard}`} aria-label="Trình phát nhạc Xuân">
              <div className={styles.sectionHeader} style={{ marginBottom: 0 }}>
                <h2 className={styles.sectionTitle}>
                  <Music2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>Trình Phát Nhạc Xuân</span>
                </h2>
                <span className={styles.tzBadge}>
                  {isPlaying ? "Đang phát" : "Tạm dừng"}
                </span>
              </div>

              <div className={styles.nowPlaying}>
                <div className={styles.discWrap} aria-hidden="true">
                  <Disc3 className={`h-6 w-6 ${isPlaying ? styles.discSpin : ""}`} />
                </div>

                <div className={styles.trackMeta}>
                  <p className={styles.trackTitle}>{activeTrackTitle}</p>
                  <p className={styles.trackSubtitle}>{activeTrackSubtitle}</p>
                </div>

                <div className={styles.equalizer} aria-hidden="true">
                  <span className={`${styles.eqBar} ${isPlaying ? styles.eqBarActive : ""}`} />
                  <span className={`${styles.eqBar} ${isPlaying ? styles.eqBarActive : ""}`} />
                  <span className={`${styles.eqBar} ${isPlaying ? styles.eqBarActive : ""}`} />
                  <span className={`${styles.eqBar} ${isPlaying ? styles.eqBarActive : ""}`} />
                </div>
              </div>

              <div className={styles.controlsRow}>
                <div className={styles.transportGroup}>
                  <button
                    type="button"
                    onClick={() => void handleSelectBuiltInTrack(trackIndex - 1)}
                    aria-label="Bài trước"
                    className={styles.iconBtn}
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleTogglePlay()}
                    aria-label={isPlaying ? "Tạm dừng nhạc" : "Phát nhạc"}
                    className={styles.playBtn}
                  >
                    {isPlaying ? (
                      <Pause className="h-5 w-5" />
                    ) : (
                      <Play className="h-5 w-5 translate-x-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSelectBuiltInTrack(trackIndex + 1)}
                    aria-label="Bài tiếp theo"
                    className={styles.iconBtn}
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                </div>

                <div className={styles.volumeGroup}>
                  <button
                    type="button"
                    onClick={() => setMuted((prev) => !prev)}
                    aria-label={muted ? "Bật tiếng" : "Tắt tiếng"}
                    className={styles.iconBtn}
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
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
              </div>

              <div className={styles.trackList}>
                {NEW_YEAR_TRACKS.map((track, idx) => {
                  const active = !customAudio && idx === trackIndex;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => void handleSelectBuiltInTrack(idx)}
                      className={`${styles.trackChip} ${
                        active ? styles.trackChipActive : ""
                      }`}
                    >
                      <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{track.subtitle}</span>
                    </button>
                  );
                })}

                <label className={styles.uploadLabel}>
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Chọn nhạc MP3 từ máy</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(event) => void handleUploadCustomAudio(event)}
                    className={styles.hiddenInput}
                  />
                </label>
              </div>

              {audioStatus && (
                <p className="text-xs text-amber-200/90" role="status">
                  {audioStatus}
                </p>
              )}
            </section>
          </div>
        </div>

        {/* Festive New Year Wishes */}
        <section className={styles.wishesFooter} aria-label="Lời chúc Tết 2027">
          {TET_WISHES.map((wish) => (
            <article key={wish.title} className={styles.wishCard}>
              <h3 className={styles.wishTitle}>{wish.title}</h3>
              <p className={styles.wishText}>{wish.text}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
