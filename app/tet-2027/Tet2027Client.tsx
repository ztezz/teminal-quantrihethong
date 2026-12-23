"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  PartyPopper,
  Pause,
  Play,
  RotateCcw,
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
import { getVietnamClock } from "@/lib/vietnam-clock";
import {
  BlueTitleFlourish,
  DateScrollFlourish,
  FireworkBurstSvg,
  MiniLanternSparkIcon,
} from "./Tet2027Ornaments";
import {
  Tet2027SceneBackdrop,
  type Tet2027Theme,
} from "./Tet2027SceneBackdrop";
import { Tet2027VinylPlayer } from "./Tet2027VinylPlayer";
import styles from "./tet-2027.module.css";

const NEW_YEAR_TRACKS = getTracksForTheme("new-year");
const THEME_STORAGE_KEY = "tet2027_theme_variant";
const THEME_CHANGE_EVENT = "tet2027-theme-change";
const BUILTIN_DISPLAY_DURATION_SEC = 220; // 03:40 showcase loop duration

function readClientTetTheme(): Tet2027Theme {
  if (typeof window === "undefined") return "red";
  try {
    const params = new URLSearchParams(window.location.search);
    const queryTheme = params.get("theme");
    if (queryTheme === "blue" || queryTheme === "red") return queryTheme;
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "blue" || saved === "red") return saved;
  } catch {
    // Ignore storage access restrictions
  }
  return "red";
}

function getServerTetTheme(): Tet2027Theme {
  return "red";
}

function subscribeTetTheme(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(THEME_CHANGE_EVENT, handler);
  window.addEventListener("popstate", handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(THEME_CHANGE_EVENT, handler);
    window.removeEventListener("popstate", handler);
  };
}

interface TrackDisplayMeta {
  title: string;
  subtitle: string;
}

const BUILTIN_TRACK_META: Record<string, TrackDisplayMeta> = {
  "spring-blossom": {
    title: "NGÀY TẾT QUÊ EM",
    subtitle: "Nhạc Tết Đinh Mùi 2027 • Xuân Bình An",
  },
  "auld-lang-syne": {
    title: "KHÚC HÁT GIAO THỪA",
    subtitle: "Nhạc Tết Đinh Mùi 2027 • Chào Xuân Mới",
  },
};

function getPresetBannerCopy(preset: TetTargetPreset): {
  primaryDate: string;
  secondaryTag: string;
  countdownCaption: string;
} {
  if (preset.id === "solar-2027") {
    return {
      primaryDate: "Thứ Sáu, Ngày 01 Tháng 01 Năm 2027",
      secondaryTag: "TẾT DƯƠNG LỊCH 2027 • CHÀO XUÂN 2027",
      countdownCaption: "Còn lại đến Giao Thừa Tết Dương Lịch 2027",
    };
  }
  if (preset.id === "demo-10s") {
    return {
      primaryDate: "Thứ Bảy, Ngày 06 Tháng 02 Năm 2027",
      secondaryTag: "CHẾ ĐỘ THỬ NGHIỆM • ĐẾM NGƯỢC 10 GIÂY",
      countdownCaption: "Đang mô phỏng khoảnh khắc Giao Thừa Đinh Mùi",
    };
  }
  return {
    primaryDate: "Thứ Bảy, Ngày 06 Tháng 02 Năm 2027",
    secondaryTag: "MÙNG 1 TẾT ĐINH MÙI • XUÂN ĐINH MÙI 2027",
    countdownCaption: "Còn lại đến Giao Thừa & Mùng 1 Tết",
  };
}

export function Tet2027Client() {
  const [overrideTheme, setOverrideTheme] = useState<Tet2027Theme | null>(null);
  const storedTheme = useSyncExternalStore(
    subscribeTetTheme,
    readClientTetTheme,
    getServerTetTheme,
  );
  const theme: Tet2027Theme = overrideTheme ?? storedTheme;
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

  // Music player state — default to Spring Blossom ("NGÀY TẾT QUÊ EM") if available
  const [trackIndex, setTrackIndex] = useState(() => {
    const springIdx = NEW_YEAR_TRACKS.findIndex((t) => t.id === "spring-blossom");
    return springIdx >= 0 ? springIdx : 0;
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [repeatEnabled, setRepeatEnabled] = useState(true);
  const [liked, setLiked] = useState(true);
  const [volume, setVolume] = useState(0.58);
  const [muted, setMuted] = useState(false);
  const [customAudio, setCustomAudio] = useState<{ name: string; url: string } | null>(null);
  const [audioStatus, setAudioStatus] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [durationSec, setDurationSec] = useState(BUILTIN_DISPLAY_DURATION_SEC);

  const engineRef = useRef<ChristmasAudioEngine | null>(null);
  const customAudioRef = useRef<HTMLAudioElement | null>(null);
  const celebratedTargetRef = useRef<number | null>(null);

  const currentTrack = NEW_YEAR_TRACKS[trackIndex] ?? NEW_YEAR_TRACKS[0];
  const effectiveVolume = muted ? 0 : volume;

  const handleChangeTheme = useCallback((nextTheme: Tet2027Theme) => {
    setOverrideTheme(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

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

  // Live Vietnam date & time clock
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

  // Progress timer for built-in Web Audio synth playback
  useEffect(() => {
    if (!isPlaying || customAudio) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => (prev + 1) % BUILTIN_DISPLAY_DURATION_SEC);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, customAudio]);

  useEffect(() => {
    const audioElement = customAudioRef.current;
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
      audioElement?.pause();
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

  useEffect(() => {
    engineRef.current?.setShuffle(shuffleEnabled);
  }, [shuffleEnabled]);

  const ensureEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new ChristmasAudioEngine((nextId: FestiveTrackId) => {
        const nextIdx = NEW_YEAR_TRACKS.findIndex((t) => t.id === nextId);
        if (nextIdx >= 0) {
          setTrackIndex(nextIdx);
          setElapsedSec(0);
        }
      });
      engineRef.current.setTheme("new-year");
      engineRef.current.setShuffle(shuffleEnabled);
      engineRef.current.setVolume(effectiveVolume);
    }
    return engineRef.current;
  }, [effectiveVolume, shuffleEnabled]);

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
    setElapsedSec(0);
    setDurationSec(BUILTIN_DISPLAY_DURATION_SEC);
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
      name: file.name.replace(/\.[^.]+$/, "").toUpperCase(),
      url: objectUrl,
    });
    setElapsedSec(0);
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

  const handleSeek = (nextSeconds: number) => {
    setElapsedSec(nextSeconds);
    if (customAudio && customAudioRef.current) {
      customAudioRef.current.currentTime = nextSeconds;
    }
  };

  const handleToggleLike = () => {
    setLiked((prev) => {
      const next = !prev;
      if (next) {
        triggerFireworks(3);
      }
      return next;
    });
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
  const liveSolarDate = nowDate ? formatVietnamFullDate(nowDate) : "";
  const bannerCopy = getPresetBannerCopy(preset);

  const builtInMeta = BUILTIN_TRACK_META[currentTrack.id] ?? {
    title: currentTrack.subtitle.toUpperCase(),
    subtitle: `Nhạc Tết Đinh Mùi 2027 • ${currentTrack.title}`,
  };
  const activeTrackTitle = customAudio ? customAudio.name : builtInMeta.title;
  const activeTrackSubtitle = customAudio
    ? "Nhạc từ thiết bị • Xuân Đinh Mùi 2027"
    : builtInMeta.subtitle;

  return (
    <div
      className={`${styles.page} ${
        theme === "blue" ? styles.pageBlue : styles.pageRed
      }`}
    >
      {/* Multi-layered animated dual-theme backdrop */}
      <Tet2027SceneBackdrop theme={theme} animated={effectsEnabled} />

      {/* Interactive falling spring blossoms, gold stardust & fireworks canvas */}
      <NewYearCanvas
        enabled={effectsEnabled}
        intensity={countdown.isArrived ? "heavy" : "gentle"}
      />

      {customAudio && (
        <audio
          ref={customAudioRef}
          src={customAudio.url}
          loop={repeatEnabled}
          onLoadedMetadata={(event) => {
            const dur = event.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) {
              setDurationSec(dur);
            }
          }}
          onTimeUpdate={(event) => {
            setElapsedSec(event.currentTarget.currentTime);
          }}
          onEnded={() => {
            if (!repeatEnabled) {
              setIsPlaying(false);
            }
          }}
          aria-hidden="true"
        />
      )}

      {/* Subtle Floating Edge Controls (cleanly tucked away from branches & centerpiece) */}
      <nav className={styles.utilityBar} aria-label="Điều khiển giao diện Tết 2027">
        <div className={styles.utilityGroup}>
          <Link href="/" className={styles.utilPill} aria-label="Quay về Trang Chủ">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className={styles.hideOnMobile}>Trang Chủ</span>
          </Link>

          {clock && (
            <div
              className={`${styles.utilPill} ${styles.utilClock}`}
              aria-label={`Giờ Việt Nam ${clock.time}, ${liveSolarDate}, âm lịch ${clock.lunar}`}
            >
              <span className={styles.utilClockTime}>{clock.time}</span>
              <span className={styles.utilClockSep} aria-hidden="true">·</span>
              <span className={styles.utilClockLunar}>ÂL {clock.lunar}</span>
            </div>
          )}
        </div>

        <div className={styles.utilityGroup}>
          {/* Dual Template Switcher: Mẫu Đỏ & Mẫu Xanh */}
          <div className={styles.themeSwitcher} role="group" aria-label="Chọn giao diện mẫu Tết">
            <button
              type="button"
              onClick={() => handleChangeTheme("red")}
              aria-pressed={theme === "red"}
              className={`${styles.themeBtn} ${
                theme === "red" ? styles.themeBtnActiveRed : ""
              }`}
            >
              <span className={`${styles.themeSwatch} ${styles.swatchRed}`} aria-hidden="true" />
              <span>Mẫu Đỏ</span>
            </button>
            <button
              type="button"
              onClick={() => handleChangeTheme("blue")}
              aria-pressed={theme === "blue"}
              className={`${styles.themeBtn} ${
                theme === "blue" ? styles.themeBtnActiveBlue : ""
              }`}
            >
              <span className={`${styles.themeSwatch} ${styles.swatchBlue}`} aria-hidden="true" />
              <span>Mẫu Xanh</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setEffectsEnabled((prev) => !prev)}
            className={styles.utilPill}
            aria-label={effectsEnabled ? "Tạm dừng chuyển động nền" : "Tiếp tục chuyển động nền"}
            title={effectsEnabled ? "Tạm dừng chuyển động nền" : "Tiếp tục chuyển động nền"}
          >
            {effectsEnabled ? (
              <Pause className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Play className="h-3 w-3" aria-hidden="true" />
            )}
            <span className={styles.hideOnMobile}>
              {effectsEnabled ? "Dừng nền" : "Chạy nền"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => triggerFireworks(6)}
            className={`${styles.utilPill} ${styles.utilGoldPill}`}
            aria-label="Bắn pháo hoa chào Xuân"
            title="Bắn pháo hoa chào Xuân"
          >
            <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
            <span className={styles.hideOnMobile}>Pháo hoa</span>
          </button>
        </div>
      </nav>

      {/* Main Poster-Fidelity Stage */}
      <main className={styles.stage}>
        {/* 1. Monumental Greeting Title */}
        <header className={styles.heroHeader}>
          <div className={styles.heroLineOneWrap}>
            {theme === "blue" && (
              <FireworkBurstSvg className={styles.blueTitleSpark} />
            )}
            <h1 className={styles.heroMainTitle}>
              CHÚC MỪNG NĂM MỚI 2027
            </h1>
            {theme === "blue" && (
              <FireworkBurstSvg className={styles.blueTitleSpark} />
            )}
          </div>

          {theme === "blue" ? (
            <div className={styles.blueSubtitleRow}>
              <BlueTitleFlourish className={styles.blueFlourish} />
              <p className={styles.heroSubTitleBlue}>Tết Đinh Mùi</p>
              <BlueTitleFlourish flip className={styles.blueFlourish} />
            </div>
          ) : (
            <p className={styles.heroSubTitleRed}>TẾT ĐINH MÙI</p>
          )}
        </header>

        {/* 2. Majestic Golden Goat Mascot on Auspicious Clouds (+ Pair of Flying Cranes in Red V2) */}
        <div className={styles.mascotEnsemble}>
          {theme === "red" && (
            <div
              className={`${styles.craneSide} ${styles.craneSideLeft} ${
                effectsEnabled ? styles.craneGlideLeft : ""
              }`}
              aria-hidden="true"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/festive/tet/v2/crane-left.webp"
                alt=""
                draggable={false}
                className={styles.craneImg}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/festive/tet/v2/gold-cloud.webp"
                alt=""
                draggable={false}
                className={`${styles.craneMiniCloud} ${styles.craneMiniCloudLeft}`}
              />
            </div>
          )}

          <div
            className={`${styles.mascotWrap} ${
              effectsEnabled ? styles.mascotFloating : ""
            }`}
          >
            <span className={styles.mascotGlow} aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/festive/tet/v2/goat-mascot.webp"
              alt="Linh vật Dê Vàng Tết Đinh Mùi 2027"
              fetchPriority={theme === "red" ? "high" : undefined}
              draggable={false}
              className={styles.mascotImg}
            />
            {theme === "red" && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src="/festive/tet/v2/red-seal-phuc.webp"
                alt="Ấn triện Phúc"
                draggable={false}
                className={styles.redSealPhuc}
              />
            )}
          </div>

          {theme === "red" && (
            <div
              className={`${styles.craneSide} ${styles.craneSideRight} ${
                effectsEnabled ? styles.craneGlideRight : ""
              }`}
              aria-hidden="true"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/festive/tet/v2/crane-right.webp"
                alt=""
                draggable={false}
                className={styles.craneImg}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/festive/tet/v2/gold-cloud.webp"
                alt=""
                draggable={false}
                className={`${styles.craneMiniCloud} ${styles.craneMiniCloudRight}`}
              />
            </div>
          )}
        </div>

        {/* 3. Date Banner Flanked by Ornate Gold Scrollwork */}
        <section className={styles.dateBanner} aria-label="Ngày Mùng 1 Tết Đinh Mùi 2027">
          <DateScrollFlourish className={styles.dateFlourish} />
          <div className={styles.dateBannerText}>
            <p className={styles.datePrimary}>{bannerCopy.primaryDate}</p>
            <p className={styles.dateSecondary}>{bannerCopy.secondaryTag}</p>
          </div>
          <DateScrollFlourish flip className={styles.dateFlourish} />
        </section>

        {/* 4. Open-Air Monumental Golden Countdown */}
        <section className={styles.countdownSection} aria-label="Đồng hồ đếm ngược Tết 2027">
          <div className={styles.countdownHeader}>
            <h2 className={styles.countdownHeading}>
              ĐỒNG HỒ ĐẾM NGƯỢC TẾT 2027
            </h2>
            <MiniLanternSparkIcon className={styles.countdownMiniLantern} />
          </div>

          <div
            className={`${styles.countdownRow} ${
              countdown.isArrived ? styles.countdownArrived : ""
            }`}
            role="timer"
            aria-live="polite"
            aria-atomic="true"
          >
            <div className={styles.unitCol}>
              <span className={styles.unitDigits}>{padTwo(countdown.days)}</span>
              <span className={styles.unitLabel}>NGÀY</span>
            </div>

            <span className={styles.colonSep} aria-hidden="true">:</span>

            <div className={styles.unitCol}>
              <span className={styles.unitDigits}>{padTwo(countdown.hours)}</span>
              <span className={styles.unitLabel}>GIỜ</span>
            </div>

            <span className={styles.colonSep} aria-hidden="true">:</span>

            <div className={styles.unitCol}>
              <span className={styles.unitDigits}>{padTwo(countdown.minutes)}</span>
              <span className={styles.unitLabel}>PHÚT</span>
            </div>

            <span className={styles.colonSep} aria-hidden="true">:</span>

            <div className={styles.unitCol}>
              <span className={styles.unitDigits}>{padTwo(countdown.seconds)}</span>
              <span className={styles.unitLabel}>GIÂY</span>
            </div>
          </div>

          <p
            className={
              countdown.isArrived
                ? styles.countdownArrivedCaption
                : styles.countdownCaption
            }
            role={countdown.isArrived ? "status" : undefined}
          >
            {countdown.isArrived
              ? "🎆 Chúc Mừng Năm Mới Đinh Mùi 2027 — Thời khắc Giao Thừa đã điểm! 🎆"
              : bannerCopy.countdownCaption}
          </p>

          {/* Subtle Preset Switcher */}
          <div className={styles.presetStrip}>
            <button
              type="button"
              onClick={handleSelectTet2027}
              className={`${styles.presetBtn} ${
                preset.id === "tet-2027" ? styles.presetBtnActive : ""
              }`}
            >
              Tết Đinh Mùi (06/02)
            </button>
            <span className={styles.presetDot} aria-hidden="true">•</span>
            <button
              type="button"
              onClick={handleSelectSolar2027}
              className={`${styles.presetBtn} ${
                preset.id === "solar-2027" ? styles.presetBtnActive : ""
              }`}
            >
              Tết Dương Lịch (01/01)
            </button>
            <span className={styles.presetDot} aria-hidden="true">•</span>
            <button
              type="button"
              onClick={handleStartDemo}
              className={`${styles.presetBtn} ${
                preset.id === "demo-10s" ? styles.presetBtnActive : ""
              }`}
            >
              <RotateCcw className="inline-block h-3 w-3 mr-1" aria-hidden="true" />
              Thử 10s
            </button>
          </div>
        </section>

        {/* 5. Signature Vinyl Record Music Player */}
        <Tet2027VinylPlayer
          theme={theme}
          trackTitle={activeTrackTitle}
          trackSubtitle={activeTrackSubtitle}
          isPlaying={isPlaying}
          animated={effectsEnabled}
          shuffleEnabled={shuffleEnabled}
          repeatEnabled={repeatEnabled}
          liked={liked}
          muted={muted}
          volume={volume}
          currentTimeSec={elapsedSec}
          durationSec={durationSec}
          canSeek={Boolean(customAudio)}
          audioStatus={audioStatus}
          onTogglePlay={() => void handleTogglePlay()}
          onPrevTrack={() => void handleSelectBuiltInTrack(trackIndex - 1)}
          onNextTrack={() => void handleSelectBuiltInTrack(trackIndex + 1)}
          onToggleShuffle={() => setShuffleEnabled((prev) => !prev)}
          onToggleRepeat={() => setRepeatEnabled((prev) => !prev)}
          onToggleLike={handleToggleLike}
          onToggleMute={() => setMuted((prev) => !prev)}
          onVolumeChange={(next) => {
            setVolume(next);
            if (next > 0 && muted) setMuted(false);
          }}
          onSeek={handleSeek}
          onUploadCustomAudio={(event) => void handleUploadCustomAudio(event)}
        />

        {/* 6. Calligraphic Bottom Blessing */}
        <footer className={styles.blessingFooter}>
          <p className={styles.blessingScript}>
            Vạn Sự Như Ý • An Khang Thịnh Vượng • Tấn Tài Tấn Lộc
          </p>
        </footer>
      </main>
    </div>
  );
}
