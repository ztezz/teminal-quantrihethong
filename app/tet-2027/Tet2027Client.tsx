"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Gift,
  PartyPopper,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Sparkles,
  X,
} from "lucide-react";
import { NewYearCanvas } from "@/app/components/festive/NewYearCanvas";
import { TET_CELEBRATE_EVENT } from "@/app/components/festive/NewYearDecorOverlay";
import {
  ChristmasAudioEngine,
  getTracksForTheme,
} from "@/lib/client/christmas-audio";
import {
  fetchPublicFestiveMusicConfig,
  subscribeFestiveMusicConfig,
} from "@/lib/client/festive-music-client";
import type { FestiveTrackId } from "@/lib/client/festive-preferences";
import { playGrandFireworksSfx, playNewYearChime } from "@/lib/client/festive-sfx";
import {
  buildYouTubeEmbedUrl,
  getPlayableFestiveAlbums,
  pickRandomTrackIndex,
  resolveTetPlaylistAlbum,
  type FestiveMusicAlbum,
  type FestiveMusicConfig,
  type FestiveMusicTrack,
} from "@/lib/festive-music";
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
  RedTitleFlankSvg,
} from "./Tet2027Ornaments";
import { Tet2027DragonFlyby } from "./Tet2027DragonFlyby";
import {
  Tet2027SceneBackdrop,
  type Tet2027Theme,
} from "./Tet2027SceneBackdrop";
import {
  Tet2027VinylPlayer,
  type Tet2027PlaylistAlbumOption,
  type Tet2027PlaylistTrackItem,
} from "./Tet2027VinylPlayer";
import {
  buildPersonalizedGreetingSearch,
  DEFAULT_PERSONAL_WISH,
  parsePersonalizedGreeting,
  Tet2027GreetingModal,
  type PersonalizedTetGreeting,
} from "./Tet2027GreetingModal";
import { Tet2027HaiLocModal } from "./Tet2027HaiLocModal";
import { Tet2027XinXamModal } from "./Tet2027XinXamModal";
import styles from "./tet-2027.module.css";

const NEW_YEAR_TRACKS = getTracksForTheme("new-year");
const THEME_STORAGE_KEY = "tet2027_theme_variant";
const THEME_CHANGE_EVENT = "tet2027-theme-change";
const GREETING_CHANGE_EVENT = "tet2027-greeting-change";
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

function readClientSearch(): string {
  if (typeof window === "undefined") return "";
  return window.location.search;
}

function getServerSearch(): string {
  return "";
}

function subscribeClientSearch(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener("popstate", handler);
  window.addEventListener(GREETING_CHANGE_EVENT, handler);
  return () => {
    window.removeEventListener("popstate", handler);
    window.removeEventListener(GREETING_CHANGE_EVENT, handler);
  };
}

function postYouTubeCommand(
  iframe: HTMLIFrameElement | null,
  func: string,
  args: unknown[] = [],
): void {
  if (!iframe?.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "https://www.youtube.com",
    );
  } catch {
    // Ignore cross-origin postMessage errors while iframe is initializing
  }
}

function loadYouTubeTrackInIframe(
  iframe: HTMLIFrameElement | null,
  track: Pick<FestiveMusicTrack, "videoId" | "playlistId">,
  volumePct: number,
  shuffleEnabled: boolean,
  isSingleTrackAlbum: boolean,
  autoStart: boolean,
): void {
  if (!iframe?.contentWindow) return;
  if (track.videoId && (!track.playlistId || !isSingleTrackAlbum)) {
    postYouTubeCommand(
      iframe,
      autoStart ? "loadVideoById" : "cueVideoById",
      [track.videoId],
    );
  } else if (track.playlistId) {
    postYouTubeCommand(
      iframe,
      autoStart ? "loadPlaylist" : "cuePlaylist",
      [
        {
          list: track.playlistId,
          listType: "playlist",
          index: 0,
        },
      ],
    );
    postYouTubeCommand(iframe, "setShuffle", [shuffleEnabled]);
  }
  postYouTubeCommand(iframe, "setVolume", [volumePct]);
  postYouTubeCommand(iframe, volumePct === 0 ? "mute" : "unMute");
  if (autoStart) {
    postYouTubeCommand(iframe, "playVideo");
  }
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
  const [goatAnimatedReady, setGoatAnimatedReady] = useState(false);
  const goatAnimatedImgRef = useRef<HTMLImageElement | null>(null);
  const [mascotBlessing, setMascotBlessing] = useState<string | null>(null);
  const [mascotBurstKey, setMascotBurstKey] = useState(0);
  const mascotBlessingTimerRef = useRef<number | null>(null);
  const lastBlessingIndexRef = useRef<number>(-1);

  // Settings music config (loaded from /api/festive/music + live updates from Settings)
  const [musicConfig, setMusicConfig] = useState<FestiveMusicConfig>({
    theme: "new-year",
    autoPlay: true,
    activeAlbumId: null,
    tetAlbumId: null,
    albums: [],
  });
  // undefined = automatically follow Settings; string = chosen Settings album; null = built-in fallback
  const [albumSelection, setAlbumSelection] = useState<string | null | undefined>(
    undefined,
  );

  // Playback state — built-in fallback index & Settings YouTube playlist index
  const [builtInTrackIndex, setBuiltInTrackIndex] = useState(() => {
    const springIdx = NEW_YEAR_TRACKS.findIndex((t) => t.id === "spring-blossom");
    return springIdx >= 0 ? springIdx : 0;
  });
  const [ytTrackIndex, setYtTrackIndex] = useState(0);
  const [ytSessionActive, setYtSessionActive] = useState(false);
  const [ytBootstrapTrackId, setYtBootstrapTrackId] = useState<string | null>(
    null,
  );
  const [ytLiveVideoTitle, setYtLiveVideoTitle] = useState<string | null>(null);
  const [showYouTubeVideo, setShowYouTubeVideo] = useState(false);

  const [musicConfigLoaded, setMusicConfigLoaded] = useState(false);
  const [autoplayPending, setAutoplayPending] = useState(false);
  const [xinXamOpen, setXinXamOpen] = useState(false);
  const [haiLocOpen, setHaiLocOpen] = useState(false);
  const [greetingModalOpen, setGreetingModalOpen] = useState(false);
  const [dismissedGreetingSearch, setDismissedGreetingSearch] = useState<string | null>(null);
  const [controlsHidden, setControlsHidden] = useState(false);
  const [grandFireworksActive, setGrandFireworksActive] = useState(false);
  const grandFireworksTimerRef = useRef<number | null>(null);
  const [dragonTriggerToken, setDragonTriggerToken] = useState(0);
  const [dragonActive, setDragonActive] = useState(false);
  const menusHidden =
    controlsHidden && !xinXamOpen && !haiLocOpen && !greetingModalOpen;
  const urlSearch = useSyncExternalStore(
    subscribeClientSearch,
    readClientSearch,
    getServerSearch,
  );
  const personalizedGreeting = useMemo(
    () => parsePersonalizedGreeting(urlSearch),
    [urlSearch],
  );
  const showPersonalizedGreeting =
    Boolean(personalizedGreeting) && dismissedGreetingSearch !== urlSearch;

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = personalizedGreeting?.to
      ? `Chúc Mừng Năm Mới 2027 gửi ${personalizedGreeting.to} · Tết Đinh Mùi`
      : "Chúc Mừng Năm Mới 2027 · Tết Đinh Mùi";
  }, [personalizedGreeting]);

  useEffect(() => {
    if (
      effectsEnabled &&
      goatAnimatedImgRef.current?.complete &&
      goatAnimatedImgRef.current.naturalWidth > 0
    ) {
      setGoatAnimatedReady(true);
    }
  }, [effectsEnabled]);

  useEffect(() => {
    return () => {
      if (mascotBlessingTimerRef.current !== null) {
        window.clearTimeout(mascotBlessingTimerRef.current);
      }
      if (grandFireworksTimerRef.current !== null) {
        window.clearTimeout(grandFireworksTimerRef.current);
      }
    };
  }, []);

  const handleMascotClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const blessings = [
      "Đinh Mùi 2027: Vạn Sự Như Ý – An Khang Thịnh Vượng",
      "Dê Vàng mang lộc: Tài Lộc Dồi Dào – Phát Tài Phát Lộc",
      "Xuân Đinh Mùi: Gia Đạo Bình An – Hạnh Phúc Viên Mãn",
      "Cát Tường Như Ý – Công Danh Rạng Rỡ Suốt Năm Mới",
      "Mã Đáo Thành Công – Mọi Dự Định Đều Hanh Thông",
      "Phúc Lộc Thọ Toàn – Sức Khỏe Dồi Dào, Tâm An Lạc",
      "Khai Xuân Đắc Lộc – Buôn May Bán Đắt, Tiền Vào Như Nước",
      "Năm Mới Bứt Phá – Sự Nghiệp Thăng Hoa, Quý Nhân Phù Trợ",
      "Tết Đoàn Viên – Sum Vầy Ấm Áp, Niềm Vui Trọn Vẹn",
      "Đinh Mùi Đại Cát – Bình An May Mắn Gõ Cửa Mỗi Ngày",
    ];
    let nextIdx = Math.floor(Math.random() * blessings.length);
    if (nextIdx === lastBlessingIndexRef.current) {
      nextIdx = (nextIdx + 1) % blessings.length;
    }
    lastBlessingIndexRef.current = nextIdx;
    setMascotBlessing(blessings[nextIdx]);
    setMascotBurstKey((k) => k + 1);
    if (effectsEnabled) {
      triggerFireworks(2);
    }
    if (mascotBlessingTimerRef.current !== null) {
      window.clearTimeout(mascotBlessingTimerRef.current);
    }
    mascotBlessingTimerRef.current = window.setTimeout(() => {
      setMascotBlessing(null);
    }, 4600);
  };

  useEffect(() => {
    if (xinXamOpen || haiLocOpen || greetingModalOpen) {
      return;
    }

    let timerId: number | null = window.setTimeout(() => {
      setControlsHidden(true);
    }, 30_000);

    const handleUserActivity = () => {
      setControlsHidden(false);
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      timerId = window.setTimeout(() => {
        setControlsHidden(true);
      }, 30_000);
    };

    const events: Array<keyof WindowEventMap> = [
      "pointermove",
      "pointerdown",
      "mousedown",
      "touchstart",
      "click",
      "keydown",
      "wheel",
      "scroll",
    ];

    for (const eventName of events) {
      window.addEventListener(eventName, handleUserActivity, { passive: true });
    }

    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      for (const eventName of events) {
        window.removeEventListener(eventName, handleUserActivity);
      }
    };
  }, [xinXamOpen, haiLocOpen, greetingModalOpen]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [repeatEnabled, setRepeatEnabled] = useState(false);
  const [liked, setLiked] = useState(true);
  const [volume, setVolume] = useState(0.58);
  const [muted, setMuted] = useState(false);
  const [customAudio, setCustomAudio] = useState<{ name: string; url: string } | null>(null);
  const [audioStatus, setAudioStatus] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [durationSec, setDurationSec] = useState(BUILTIN_DISPLAY_DURATION_SEC);

  const engineRef = useRef<ChristmasAudioEngine | null>(null);
  const customAudioRef = useRef<HTMLAudioElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const celebratedTargetRef = useRef<number | null>(null);

  const activeAlbumRef = useRef<FestiveMusicAlbum | null>(null);
  const safeYtIndexRef = useRef(0);
  const currentYtTrackRef = useRef<FestiveMusicTrack | null>(null);
  const ytPlayerReadyRef = useRef(false);
  const ytLoadedTrackIdRef = useRef<string | null>(null);
  const pendingYtTrackRef = useRef<FestiveMusicTrack | null>(null);
  const lastEndedTrackIdRef = useRef<string | null>(null);
  const ytWantPlayRef = useRef(false);
  const autoplayAttemptedRef = useRef(false);
  const userPausedRef = useRef(false);
  const effectiveVolumeRef = useRef(0.58);
  const shuffleRef = useRef(false);
  const repeatRef = useRef(false);

  const playableAlbums = useMemo(
    () => getPlayableFestiveAlbums(musicConfig),
    [musicConfig],
  );
  const activeSettingsAlbum = useMemo(
    () => resolveTetPlaylistAlbum(musicConfig, albumSelection),
    [musicConfig, albumSelection],
  );
  const isYouTubeMode = activeSettingsAlbum !== null && !customAudio;

  const safeYtIndex =
    activeSettingsAlbum && activeSettingsAlbum.tracks.length > 0
      ? ((ytTrackIndex % activeSettingsAlbum.tracks.length) +
          activeSettingsAlbum.tracks.length) %
        activeSettingsAlbum.tracks.length
      : 0;
  const currentYtTrack = activeSettingsAlbum
    ? (activeSettingsAlbum.tracks[safeYtIndex] ?? null)
    : null;
  const ytBootstrapTrack =
    activeSettingsAlbum && ytBootstrapTrackId
      ? (activeSettingsAlbum.tracks.find((t) => t.id === ytBootstrapTrackId) ??
        currentYtTrack)
      : currentYtTrack;

  const ytEmbedUrl =
    typeof window !== "undefined" &&
    isYouTubeMode &&
    ytSessionActive &&
    ytBootstrapTrack
      ? buildYouTubeEmbedUrl(ytBootstrapTrack, window.location.origin, {
          loopSingle: false,
        })
      : null;

  const currentBuiltInTrack =
    NEW_YEAR_TRACKS[builtInTrackIndex] ?? NEW_YEAR_TRACKS[0];
  const effectiveVolume = muted ? 0 : volume;

  useEffect(() => {
    activeAlbumRef.current = activeSettingsAlbum;
    safeYtIndexRef.current = safeYtIndex;
    currentYtTrackRef.current = currentYtTrack;
  }, [activeSettingsAlbum, safeYtIndex, currentYtTrack]);

  useEffect(() => {
    effectiveVolumeRef.current = effectiveVolume;
    shuffleRef.current = shuffleEnabled;
    repeatRef.current = repeatEnabled;
  }, [effectiveVolume, shuffleEnabled, repeatEnabled]);

  // Load Settings music albums & subscribe to live updates from Settings
  useEffect(() => {
    let active = true;

    const applyConfig = (loaded: FestiveMusicConfig, fromUpdate: boolean) => {
      const nextAlbum = resolveTetPlaylistAlbum(loaded);
      setMusicConfig(loaded);
      if (fromUpdate) {
        setAlbumSelection(undefined);
        setYtTrackIndex(0);
        setYtBootstrapTrackId(nextAlbum?.tracks[0]?.id ?? null);
        setYtLiveVideoTitle(null);
        setElapsedSec(0);
        setDurationSec(nextAlbum ? 0 : BUILTIN_DISPLAY_DURATION_SEC);
        setAudioStatus(null);
        ytPlayerReadyRef.current = false;
        ytLoadedTrackIdRef.current = null;
        pendingYtTrackRef.current = null;
        lastEndedTrackIdRef.current = null;
        if (!nextAlbum) {
          setYtSessionActive(false);
          ytWantPlayRef.current = false;
          setIsPlaying(false);
        }
      } else {
        setYtBootstrapTrackId(nextAlbum?.tracks[0]?.id ?? null);
        if (nextAlbum) {
          setDurationSec(0);
        }
      }
    };

    void fetchPublicFestiveMusicConfig().then((loaded) => {
      if (!active) return;
      applyConfig(loaded, false);
      setMusicConfigLoaded(true);
    });

    const unsubscribe = subscribeFestiveMusicConfig((nextConfig) => {
      applyConfig(nextConfig, true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleChangeTheme = useCallback((nextTheme: Tet2027Theme) => {
    setOverrideTheme(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleApplyPersonalizedGreeting = useCallback(
    (greeting: PersonalizedTetGreeting | null, targetTheme: Tet2027Theme) => {
      setDismissedGreetingSearch(null);
      handleChangeTheme(targetTheme);
      if (typeof window === "undefined") return;
      const nextSearch = greeting
        ? buildPersonalizedGreetingSearch({
            to: greeting.to,
            msg: greeting.msg,
            from: greeting.from,
            theme: targetTheme,
          })
        : "";
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
      try {
        window.history.replaceState(null, "", nextUrl);
        window.dispatchEvent(new Event(GREETING_CHANGE_EVENT));
      } catch {
        // Ignore history restrictions
      }
    },
    [handleChangeTheme],
  );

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

  const triggerGrandFireworks = useCallback(() => {
    if (typeof window === "undefined") return;
    const fire = () => {
      window.dispatchEvent(
        new CustomEvent(TET_CELEBRATE_EVENT, {
          detail: { mode: "grand", rockets: 34 },
        }),
      );
    };
    if (!effectsEnabled) {
      setEffectsEnabled(true);
      window.setTimeout(fire, 45);
    } else {
      fire();
    }
    if (effectiveVolume > 0.01) {
      playGrandFireworksSfx(effectiveVolume);
    }
    setGrandFireworksActive(true);
    if (grandFireworksTimerRef.current !== null) {
      window.clearTimeout(grandFireworksTimerRef.current);
    }
    grandFireworksTimerRef.current = window.setTimeout(() => {
      setGrandFireworksActive(false);
      grandFireworksTimerRef.current = null;
    }, 8200);
  }, [effectsEnabled, effectiveVolume]);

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
            new CustomEvent(TET_CELEBRATE_EVENT, {
              detail: { mode: "grand", rockets: 34 },
            }),
          );
          if (effectiveVolumeRef.current > 0.01) {
            playGrandFireworksSfx(effectiveVolumeRef.current);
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
  }, [preset.targetMs]);

  // Progress timer for built-in Web Audio synth playback only
  useEffect(() => {
    if (!isPlaying || customAudio || isYouTubeMode) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => (prev + 1) % BUILTIN_DISPLAY_DURATION_SEC);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, customAudio, isYouTubeMode]);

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

  // Sync volume across Web Audio engine, local <audio>, and YouTube iframe
  useEffect(() => {
    engineRef.current?.setVolume(effectiveVolume);
    if (customAudioRef.current) {
      customAudioRef.current.volume = effectiveVolume;
    }
    if (isYouTubeMode && ytSessionActive && ytIframeRef.current) {
      const pct = Math.round(effectiveVolume * 100);
      postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
      postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
    }
  }, [effectiveVolume, isYouTubeMode, ytSessionActive]);

  useEffect(() => {
    engineRef.current?.setShuffle(shuffleEnabled);
    if (
      isYouTubeMode &&
      ytSessionActive &&
      activeSettingsAlbum &&
      activeSettingsAlbum.tracks.length <= 1
    ) {
      postYouTubeCommand(ytIframeRef.current, "setShuffle", [shuffleEnabled]);
    }
  }, [shuffleEnabled, isYouTubeMode, ytSessionActive, activeSettingsAlbum]);

  // Reset YouTube iframe tracking when session stops or album changes
  useEffect(() => {
    if (!ytSessionActive || !isYouTubeMode) {
      ytPlayerReadyRef.current = false;
      ytLoadedTrackIdRef.current = null;
      pendingYtTrackRef.current = null;
      lastEndedTrackIdRef.current = null;
    }
  }, [ytSessionActive, isYouTubeMode, activeSettingsAlbum?.id]);

  // Switch YouTube tracks inside the existing unlocked iframe
  useEffect(() => {
    if (!isYouTubeMode || !ytSessionActive || !currentYtTrack) return;

    if (ytLoadedTrackIdRef.current === null) {
      ytLoadedTrackIdRef.current = currentYtTrack.id;
      return;
    }
    if (ytLoadedTrackIdRef.current === currentYtTrack.id) {
      return;
    }

    ytLoadedTrackIdRef.current = currentYtTrack.id;
    lastEndedTrackIdRef.current = null;
    const isSingleTrackAlbum =
      (activeAlbumRef.current?.tracks.length ?? 0) <= 1;
    const pct = Math.round(effectiveVolumeRef.current * 100);

    if (ytPlayerReadyRef.current && ytIframeRef.current) {
      loadYouTubeTrackInIframe(
        ytIframeRef.current,
        currentYtTrack,
        pct,
        shuffleRef.current,
        isSingleTrackAlbum,
        ytWantPlayRef.current,
      );
    } else {
      pendingYtTrackRef.current = currentYtTrack;
    }
  }, [isYouTubeMode, ytSessionActive, currentYtTrack]);

  // Listen to YouTube embed postMessage events (state, real progress, duration, title, errors)
  useEffect(() => {
    if (!isYouTubeMode || !ytSessionActive) return;

    const handleMessage = (event: MessageEvent) => {
      if (
        event.origin !== "https://www.youtube.com" &&
        event.origin !== "https://www.youtube-nocookie.com"
      ) {
        return;
      }

      let payload: Record<string, unknown> | null = null;
      if (typeof event.data === "string") {
        try {
          payload = JSON.parse(event.data) as Record<string, unknown>;
        } catch {
          return;
        }
      } else if (event.data && typeof event.data === "object") {
        payload = event.data as Record<string, unknown>;
      }
      if (!payload) return;

      if (payload.event === "onReady") {
        ytPlayerReadyRef.current = true;
        const pct = Math.round(effectiveVolumeRef.current * 100);
        const pending = pendingYtTrackRef.current;
        const album = activeAlbumRef.current;
        const isSingleTrackAlbum = (album?.tracks.length ?? 0) <= 1;

        if (pending) {
          pendingYtTrackRef.current = null;
          loadYouTubeTrackInIframe(
            ytIframeRef.current,
            pending,
            pct,
            shuffleRef.current,
            isSingleTrackAlbum,
            ytWantPlayRef.current,
          );
        } else {
          if (isSingleTrackAlbum && currentYtTrackRef.current?.playlistId) {
            postYouTubeCommand(ytIframeRef.current, "setShuffle", [
              shuffleRef.current,
            ]);
          }
          postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
          postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
          if (ytWantPlayRef.current) {
            postYouTubeCommand(ytIframeRef.current, "playVideo");
          }
        }
        return;
      }

      const info =
        payload.info && typeof payload.info === "object"
          ? (payload.info as Record<string, unknown>)
          : null;

      if (info) {
        if (
          typeof info.currentTime === "number" &&
          Number.isFinite(info.currentTime) &&
          info.currentTime >= 0
        ) {
          setElapsedSec(info.currentTime);
        }
        if (
          typeof info.duration === "number" &&
          Number.isFinite(info.duration) &&
          info.duration > 0
        ) {
          setDurationSec(info.duration);
        }
        const videoData =
          info.videoData && typeof info.videoData === "object"
            ? (info.videoData as Record<string, unknown>)
            : null;
        if (typeof videoData?.title === "string" && videoData.title.trim()) {
          setYtLiveVideoTitle(videoData.title.trim());
        }
      }

      const stateValue =
        payload.event === "onStateChange" ? payload.info : info?.playerState;

      if (typeof stateValue === "number") {
        if (stateValue === 1) {
          ytPlayerReadyRef.current = true;
          lastEndedTrackIdRef.current = null;
          setIsPlaying(true);
          setAutoplayPending(false);
          setAudioStatus(null);
          const pct = Math.round(effectiveVolumeRef.current * 100);
          postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
          postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
        } else if (stateValue === 2) {
          setIsPlaying(false);
        } else if (stateValue === 5) {
          ytPlayerReadyRef.current = true;
          if (ytWantPlayRef.current) {
            const pct = Math.round(effectiveVolumeRef.current * 100);
            postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
            postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
            postYouTubeCommand(ytIframeRef.current, "playVideo");
          }
        } else if (stateValue === 0) {
          if (repeatRef.current) {
            postYouTubeCommand(ytIframeRef.current, "seekTo", [0, true]);
            postYouTubeCommand(ytIframeRef.current, "playVideo");
            return;
          }

          const album = activeAlbumRef.current;
          const endedId = currentYtTrackRef.current?.id ?? null;
          if (
            album &&
            album.tracks.length > 1 &&
            endedId !== null &&
            lastEndedTrackIdRef.current !== endedId
          ) {
            lastEndedTrackIdRef.current = endedId;
            const currentIdx = safeYtIndexRef.current;
            const nextIdx = shuffleRef.current
              ? pickRandomTrackIndex(album.tracks.length, currentIdx)
              : (currentIdx + 1) % album.tracks.length;
            setYtTrackIndex(nextIdx);
            setElapsedSec(0);
            setDurationSec(0);
            setYtLiveVideoTitle(null);
          } else {
            setIsPlaying(false);
            ytWantPlayRef.current = false;
          }
        }
      }

      if (payload.event === "onError") {
        setIsPlaying(false);
        ytWantPlayRef.current = false;
        setAudioStatus(
          "Video YouTube này không cho phép nhúng hoặc bị lỗi — hãy chọn bài khác trong danh sách.",
        );
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isYouTubeMode, ytSessionActive]);

  const handleYouTubeIframeLoad = () => {
    const iframe = ytIframeRef.current;
    if (!iframe?.contentWindow) return;
    try {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
        "https://www.youtube.com",
      );
    } catch {
      // Ignore postMessage handshake error
    }
    const pct = Math.round(effectiveVolumeRef.current * 100);
    postYouTubeCommand(iframe, "setVolume", [pct]);
    postYouTubeCommand(iframe, pct === 0 ? "mute" : "unMute");
    if (ytWantPlayRef.current) {
      postYouTubeCommand(iframe, "playVideo");
    }
  };

  const ensureEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new ChristmasAudioEngine((nextId: FestiveTrackId) => {
        if (repeatRef.current) {
          setElapsedSec(0);
          return;
        }
        const nextIdx = NEW_YEAR_TRACKS.findIndex((t) => t.id === nextId);
        if (nextIdx >= 0) {
          setBuiltInTrackIndex(nextIdx);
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
    if (ytIframeRef.current) {
      postYouTubeCommand(ytIframeRef.current, "pauseVideo");
    }
    ytWantPlayRef.current = false;
    setIsPlaying(false);
  }, []);

  // Automatically start background music when entering /tet-2027
  useEffect(() => {
    if (!musicConfigLoaded || autoplayAttemptedRef.current || userPausedRef.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (autoplayAttemptedRef.current || userPausedRef.current) return;
      autoplayAttemptedRef.current = true;

      if (isYouTubeMode && currentYtTrack) {
        engineRef.current?.pause();
        ytWantPlayRef.current = true;
        setYtBootstrapTrackId(currentYtTrack.id);
        setYtSessionActive(true);
        setAutoplayPending(true);
        return;
      }

      const engine = ensureEngine();
      engine.setTheme("new-year");
      engine.setTrack(currentBuiltInTrack.id, false);
      engine.setVolume(effectiveVolumeRef.current);
      void engine.start().then((started) => {
        if (userPausedRef.current) return;
        if (started) {
          setIsPlaying(true);
          setAutoplayPending(false);
          setAudioStatus(null);
        } else {
          setAutoplayPending(true);
          setAudioStatus("Chạm bất kỳ đâu để bật nhạc Xuân...");
        }
      });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [
    musicConfigLoaded,
    isYouTubeMode,
    currentYtTrack,
    currentBuiltInTrack.id,
    ensureEngine,
  ]);

  // Unlock autoplay on the very first user interaction if the browser blocked unmuted autoplay
  useEffect(() => {
    if (!autoplayPending || isPlaying || userPausedRef.current) return;

    const unlock = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'button[aria-label*="Phát"], button[aria-label*="Tạm dừng"]',
        )
      ) {
        return;
      }
      if (userPausedRef.current) return;

      if (isYouTubeMode && currentYtTrackRef.current) {
        ytWantPlayRef.current = true;
        if (ytIframeRef.current) {
          const pct = Math.round(effectiveVolumeRef.current * 100);
          postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
          postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
          postYouTubeCommand(ytIframeRef.current, "playVideo");
        } else {
          setYtBootstrapTrackId(currentYtTrackRef.current.id);
          setYtSessionActive(true);
        }
        return;
      }

      const engine = ensureEngine();
      engine.setTheme("new-year");
      engine.setTrack(currentBuiltInTrack.id, false);
      engine.setVolume(effectiveVolumeRef.current);
      void engine.start().then((started) => {
        if (started) {
          setIsPlaying(true);
          setAutoplayPending(false);
          setAudioStatus(null);
        }
      });
    };

    const events = ["pointerdown", "mousedown", "touchstart", "click", "keydown"] as const;
    for (const eventName of events) {
      window.addEventListener(eventName, unlock, { capture: true, passive: true });
    }
    return () => {
      for (const eventName of events) {
        window.removeEventListener(eventName, unlock, { capture: true });
      }
    };
  }, [autoplayPending, isPlaying, isYouTubeMode, currentBuiltInTrack.id, ensureEngine]);

  const handleTogglePlay = async () => {
    setAudioStatus(null);
    if (isPlaying) {
      userPausedRef.current = true;
      setAutoplayPending(false);
      stopAllPlayback();
      return;
    }
    userPausedRef.current = false;
    setAutoplayPending(false);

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

    if (isYouTubeMode && currentYtTrack) {
      engineRef.current?.pause();
      ytWantPlayRef.current = true;
      if (!ytSessionActive) {
        setYtBootstrapTrackId(currentYtTrack.id);
        setYtSessionActive(true);
        setAudioStatus("Đang kết nối nhạc từ Cài đặt...");
        return;
      }
      const pct = Math.round(effectiveVolume * 100);
      postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
      postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
      postYouTubeCommand(ytIframeRef.current, "playVideo");
      setAudioStatus("Đang phát nhạc từ Cài đặt...");
      return;
    }

    const engine = ensureEngine();
    engine.setTheme("new-year");
    engine.setTrack(currentBuiltInTrack.id, false);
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
    setBuiltInTrackIndex(safeIndex);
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

  const handleSelectYouTubeTrack = (nextIndex: number) => {
    if (!activeSettingsAlbum || activeSettingsAlbum.tracks.length === 0) return;
    const total = activeSettingsAlbum.tracks.length;
    const safeIndex = ((nextIndex % total) + total) % total;
    const targetTrack = activeSettingsAlbum.tracks[safeIndex];
    if (!targetTrack) return;

    engineRef.current?.pause();
    if (customAudio) {
      customAudioRef.current?.pause();
      setCustomAudio(null);
    }

    setAudioStatus(null);
    lastEndedTrackIdRef.current = null;
    ytWantPlayRef.current = true;

    const isSameTrack =
      !customAudio && ytSessionActive && safeIndex === safeYtIndex;
    if (isSameTrack) {
      const pct = Math.round(effectiveVolume * 100);
      postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
      postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
      postYouTubeCommand(ytIframeRef.current, "playVideo");
      return;
    }

    setYtTrackIndex(safeIndex);
    setElapsedSec(0);
    setDurationSec(0);
    setYtLiveVideoTitle(null);

    if (!ytSessionActive) {
      setYtBootstrapTrackId(targetTrack.id);
      setYtSessionActive(true);
      setAudioStatus("Đang kết nối nhạc từ Cài đặt...");
    }
  };

  const handleSelectPlaylistTrack = (index: number) => {
    if (activeSettingsAlbum) {
      handleSelectYouTubeTrack(index);
      return;
    }
    void handleSelectBuiltInTrack(index);
  };

  const handleSwitchTrack = (direction: "prev" | "next") => {
    if (activeSettingsAlbum && activeSettingsAlbum.tracks.length > 0) {
      const total = activeSettingsAlbum.tracks.length;
      if (total <= 1) {
        if (customAudio) {
          handleSelectYouTubeTrack(0);
          return;
        }
        if (!ytSessionActive) {
          handleSelectYouTubeTrack(0);
          return;
        }
        if (currentYtTrack?.playlistId) {
          ytWantPlayRef.current = true;
          postYouTubeCommand(
            ytIframeRef.current,
            direction === "next" ? "nextVideo" : "previousVideo",
          );
          return;
        }
        ytWantPlayRef.current = true;
        setElapsedSec(0);
        postYouTubeCommand(ytIframeRef.current, "seekTo", [0, true]);
        postYouTubeCommand(ytIframeRef.current, "playVideo");
        return;
      }

      const nextIndex = shuffleEnabled
        ? pickRandomTrackIndex(total, safeYtIndex)
        : direction === "next"
          ? (safeYtIndex + 1) % total
          : (safeYtIndex - 1 + total) % total;
      handleSelectYouTubeTrack(nextIndex);
      return;
    }

    const total = NEW_YEAR_TRACKS.length;
    const nextIndex = shuffleEnabled
      ? pickRandomTrackIndex(total, builtInTrackIndex)
      : direction === "next"
        ? (builtInTrackIndex + 1) % total
        : (builtInTrackIndex - 1 + total) % total;
    void handleSelectBuiltInTrack(nextIndex);
  };

  const handleSelectAlbum = (nextAlbumId: string | null) => {
    const wasPlaying = isPlaying || ytSessionActive;
    engineRef.current?.pause();
    if (customAudio) {
      customAudioRef.current?.pause();
      setCustomAudio(null);
    }

    setAudioStatus(null);
    setElapsedSec(0);
    setYtLiveVideoTitle(null);
    lastEndedTrackIdRef.current = null;
    ytPlayerReadyRef.current = false;
    ytLoadedTrackIdRef.current = null;
    pendingYtTrackRef.current = null;

    if (nextAlbumId === null) {
      setAlbumSelection(null);
      setYtSessionActive(false);
      ytWantPlayRef.current = false;
      setDurationSec(BUILTIN_DISPLAY_DURATION_SEC);
      if (wasPlaying) {
        void handleSelectBuiltInTrack(builtInTrackIndex);
      } else {
        setIsPlaying(false);
      }
      return;
    }

    const targetAlbum = playableAlbums.find((item) => item.id === nextAlbumId);
    if (!targetAlbum) return;

    setAlbumSelection(targetAlbum.id);
    setYtTrackIndex(0);
    setYtBootstrapTrackId(targetAlbum.tracks[0]?.id ?? null);
    setDurationSec(0);

    if (wasPlaying) {
      ytWantPlayRef.current = true;
      setYtSessionActive(true);
      setAudioStatus("Đang kết nối nhạc từ Cài đặt...");
    } else {
      ytWantPlayRef.current = false;
      setYtSessionActive(false);
      setIsPlaying(false);
    }
  };

  const handleSeek = (nextSeconds: number) => {
    setElapsedSec(nextSeconds);
    if (customAudio && customAudioRef.current) {
      customAudioRef.current.currentTime = nextSeconds;
      return;
    }
    if (isYouTubeMode && ytSessionActive && ytIframeRef.current) {
      postYouTubeCommand(ytIframeRef.current, "seekTo", [nextSeconds, true]);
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

  const builtInMeta = BUILTIN_TRACK_META[currentBuiltInTrack.id] ?? {
    title: currentBuiltInTrack.subtitle.toUpperCase(),
    subtitle: `Nhạc Tết Đinh Mùi 2027 • ${currentBuiltInTrack.title}`,
  };

  const activeTrackTitle = customAudio
    ? customAudio.name
    : activeSettingsAlbum && currentYtTrack
      ? (!currentYtTrack.videoId && ytLiveVideoTitle
          ? ytLiveVideoTitle
          : currentYtTrack.title)
      : builtInMeta.title;

  const activeTrackSubtitle = customAudio
    ? "Nhạc từ thiết bị • Xuân Đinh Mùi 2027"
    : activeSettingsAlbum && currentYtTrack
      ? `Album: ${activeSettingsAlbum.name} • Bài ${safeYtIndex + 1}/${activeSettingsAlbum.tracks.length}`
      : builtInMeta.subtitle;

  const playlistAlbumOptions: Tet2027PlaylistAlbumOption[] = useMemo(
    () =>
      playableAlbums.map((album) => ({
        id: album.id,
        name: album.name,
        trackCount: album.tracks.length,
        isActiveInSettings:
          (musicConfig.tetAlbumId ?? musicConfig.activeAlbumId) === album.id,
      })),
    [playableAlbums, musicConfig.tetAlbumId, musicConfig.activeAlbumId],
  );

  const playlistItems: Tet2027PlaylistTrackItem[] = useMemo(() => {
    if (activeSettingsAlbum) {
      return activeSettingsAlbum.tracks.map((track, idx) => ({
        id: track.id,
        title: track.title,
        badge: track.videoId ? "YT" : "Playlist",
        isCurrent: !customAudio && idx === safeYtIndex,
      }));
    }
    return NEW_YEAR_TRACKS.map((track, idx) => ({
      id: track.id,
      title: BUILTIN_TRACK_META[track.id]?.title ?? track.subtitle,
      badge: "Hộp nhạc",
      isCurrent: !customAudio && idx === builtInTrackIndex,
    }));
  }, [activeSettingsAlbum, customAudio, safeYtIndex, builtInTrackIndex]);

  const playlistLabel = customAudio
    ? customAudio.name
    : activeSettingsAlbum
      ? activeSettingsAlbum.name
      : "Nhạc Xuân mặc định";

  const playlistSource: "settings" | "builtin" | "local" = customAudio
    ? "local"
    : activeSettingsAlbum
      ? "settings"
      : "builtin";

  return (
    <div
      className={`${styles.page} ${
        theme === "blue" ? styles.pageBlue : styles.pageRed
      }`}
    >
      {/* Multi-layered animated dual-theme backdrop */}
      <Tet2027SceneBackdrop theme={theme} animated={effectsEnabled} />

      {/* Occasional Golden Dragon foreground overlay (above stage, below modals/nav) */}
      <Tet2027DragonFlyby
        theme={theme}
        animated={effectsEnabled}
        triggerToken={dragonTriggerToken}
        onActiveChange={setDragonActive}
      />

      {/* Interactive falling spring blossoms, gold stardust & fireworks canvas */}
      <NewYearCanvas
        enabled={effectsEnabled}
        intensity={countdown.isArrived ? "heavy" : "gentle"}
      />

      {ytEmbedUrl && (
        <div
          className={
            showYouTubeVideo
              ? `${styles.tetYtStage} ${styles.tetYtStageVisible}`
              : styles.tetYtStage
          }
        >
          <iframe
            key={activeSettingsAlbum?.id ?? "tet-yt-player"}
            ref={ytIframeRef}
            src={ytEmbedUrl}
            title={activeTrackTitle}
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={handleYouTubeIframeLoad}
            className={styles.tetYtFrame}
          />
        </div>
      )}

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
      <nav
        className={`${styles.utilityBar} ${menusHidden ? styles.utilityBarHidden : ""}`}
        aria-label="Điều khiển giao diện Tết 2027"
      >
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
            onClick={() => setXinXamOpen(true)}
            className={`${styles.utilPill} ${styles.utilGoldPill}`}
            aria-label="Xin xăm đầu năm Đinh Mùi 2027"
            title="Xin xăm đầu năm Đinh Mùi 2027"
          >
            <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
            <span className={styles.hideOnMobile}>Xin Xăm</span>
          </button>

          <button
            type="button"
            onClick={() => setHaiLocOpen(true)}
            className={`${styles.utilPill} ${styles.utilGoldPill}`}
            aria-label="Hái lộc đầu năm Đinh Mùi 2027"
            title="Hái lộc đầu năm Đinh Mùi 2027"
          >
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            <span className={styles.hideOnMobile}>Hái Lộc</span>
          </button>

          <button
            type="button"
            onClick={triggerGrandFireworks}
            className={`${styles.utilPill} ${styles.utilGoldPill} ${
              grandFireworksActive ? styles.utilGoldPillActive : ""
            }`}
            aria-label="Bắn đại tiệc pháo hoa rợp toàn trang"
            title={
              grandFireworksActive
                ? "Đang bắn pháo hoa rợp trang — bấm thêm để nối màn"
                : "Bắn đại tiệc pháo hoa rợp toàn trang"
            }
          >
            <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
            <span className={styles.hideOnMobile}>
              {grandFireworksActive ? "Đang bắn..." : "Pháo hoa"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDragonTriggerToken((prev) => prev + 1)}
            className={`${styles.utilPill} ${styles.utilGoldPill} ${
              dragonActive ? styles.utilGoldPillActive : ""
            }`}
            aria-label="Gọi rồng vàng bay ngang bầu trời"
            title={
              dragonActive
                ? "Rồng đang bay — bấm lại để gọi lượt mới"
                : "Gọi rồng vàng bay ngang bầu trời"
            }
          >
            <span className="text-sm leading-none" aria-hidden="true">
              🐉
            </span>
            <span className={styles.hideOnMobile}>
              {dragonActive ? "Rồng bay..." : "Gọi rồng"}
            </span>
          </button>
        </div>
      </nav>

      {/* Main Poster-Fidelity Stage */}
      <main className={styles.stage}>
        {/* 1. Monumental Greeting Title */}
        <header
          className={`${styles.heroHeader} ${
            effectsEnabled ? styles.heroHeaderAnimated : ""
          }`}
        >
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
            <div className={styles.redSubtitleRow}>
              <RedTitleFlankSvg className={styles.redTitleFlank} />
              <p className={styles.heroSubTitleRed}>TẾT ĐINH MÙI</p>
              <RedTitleFlankSvg flip className={styles.redTitleFlank} />
            </div>
          )}

          {showPersonalizedGreeting && personalizedGreeting && (
            <div
              key={urlSearch}
              className={styles.greetingScrollOuter}
              role="region"
              aria-label="Lời chúc Tết cá nhân hóa"
            >
              <div className={styles.greetingScrollFrame}>
                {/* Center silk panel unrolling smoothly from center outward */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/festive/tet/v2/greeting-scroll.webp"
                  alt=""
                  draggable={false}
                  aria-hidden="true"
                  className={`${styles.greetingScrollArtImg} ${styles.greetingScrollSilkLayer}`}
                />
                {/* Left carved wooden roller & cloud gliding left */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/festive/tet/v2/greeting-scroll.webp"
                  alt=""
                  draggable={false}
                  aria-hidden="true"
                  className={`${styles.greetingScrollArtImg} ${styles.greetingScrollLeftRoller}`}
                />
                {/* Right carved wooden roller & cloud gliding right */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/festive/tet/v2/greeting-scroll.webp"
                  alt=""
                  draggable={false}
                  aria-hidden="true"
                  className={`${styles.greetingScrollArtImg} ${styles.greetingScrollRightRoller}`}
                />

                <div className={styles.greetingScrollContent}>
                  <button
                    type="button"
                    onClick={() => setDismissedGreetingSearch(urlSearch)}
                    className={styles.greetingScrollCloseBtn}
                    aria-label="Đóng cuốn thư lời chúc"
                    title="Ẩn cuốn thư lời chúc"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <div className={styles.greetingScrollTop}>
                    <Sparkles
                      className={styles.greetingScrollSpark}
                      aria-hidden="true"
                    />
                    <p className={styles.greetingScrollHeadline}>
                      {personalizedGreeting.to ? (
                        <>
                          KÍNH CHÚC{" "}
                          <span className={styles.greetingScrollName}>
                            {personalizedGreeting.to}
                          </span>
                        </>
                      ) : (
                        "KÍNH CHÚC NĂM MỚI 2027"
                      )}
                    </p>
                    <Sparkles
                      className={styles.greetingScrollSpark}
                      aria-hidden="true"
                    />
                  </div>

                  <p className={styles.greetingScrollMessage}>
                    {(() => {
                      const raw = personalizedGreeting.msg || DEFAULT_PERSONAL_WISH;
                      return /^[“"«]/.test(raw) ? raw : `“${raw}”`;
                    })()}
                  </p>

                  {personalizedGreeting.from && (
                    <p className={styles.greetingScrollFrom}>
                      — Từ {personalizedGreeting.from}
                    </p>
                  )}
                </div>
              </div>

              <div className={styles.greetingScrollReplyRow}>
                <button
                  type="button"
                  onClick={() => setGreetingModalOpen(true)}
                  className={styles.greetingScrollReplyBtn}
                >
                  <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tạo lời chúc gửi lại</span>
                </button>
              </div>
            </div>
          )}
        </header>

        {/* 2. Majestic Golden Goat Mascot Ensemble (Rotating Ring, Drifting Clouds, Floating Goat & Flying Cranes — Both Red & Blue Themes) */}
        <div
          className={`${styles.mascotEnsemble} ${
            effectsEnabled ? styles.mascotAnimated : ""
          }`}
        >
          <div className={styles.mascotScene}>
            <span className={styles.mascotGlow} aria-hidden="true" />

            {/* Layer 1: Rotating Ornate Golden Halo Ring */}
            <div className={styles.mascotRingWrap} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/festive/tet/v2/goat-2027-ring.webp"
                alt=""
                draggable={false}
                className={styles.mascotRingImg}
              />
            </div>

            {/* Layer 2: Drifting Auspicious Clouds, Gold Ingots, Coins & Phúc Plaque */}
            <div className={styles.mascotCloudsWrap} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/festive/tet/v2/goat-2027-clouds.webp?v=2"
                alt=""
                draggable={false}
                className={styles.mascotCloudsImg}
              />
            </div>

            {/* Layer 3: Interactive Golden Goat Mascot (Instant First Paint + Click Blessing) */}
            <div className={styles.mascotGoatWrap}>
              <button
                type="button"
                onClick={handleMascotClick}
                className={styles.mascotGoatButton}
                aria-label="Chạm vào linh vật Dê Vàng nhận lời chúc Tết Đinh Mùi 2027"
                title="Chạm vào linh vật Dê Vàng để nhận lời chúc Tết"
              >
                {/* Instant static first-paint image */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/festive/tet/v2/goat-2027-body.webp"
                  alt="Linh vật Dê Vàng Tết Đinh Mùi 2027"
                  fetchPriority="high"
                  draggable={false}
                  className={`${styles.mascotGoatImg} ${
                    effectsEnabled && goatAnimatedReady
                      ? styles.mascotGoatStaticHidden
                      : ""
                  }`}
                />
                {/* Smooth animated WebP fades in immediately once loaded */}
                {effectsEnabled && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    ref={goatAnimatedImgRef}
                    src="/festive/tet/v2/goat-2027-animated.webp?v=3"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    onLoad={() => setGoatAnimatedReady(true)}
                    className={`${styles.mascotGoatAnimatedImg} ${
                      goatAnimatedReady ? styles.mascotGoatAnimatedVisible : ""
                    }`}
                  />
                )}
              </button>
            </div>

            {/* Golden Aura Burst & Floating Blessing Pill on Mascot Tap */}
            {mascotBurstKey > 0 && (
              <div
                key={mascotBurstKey}
                className={styles.mascotBurstWrap}
                aria-hidden="true"
              >
                <span className={styles.mascotBurstRing} />
                <span className={`${styles.mascotSpark} ${styles.mascotSpark1}`} />
                <span className={`${styles.mascotSpark} ${styles.mascotSpark2}`} />
                <span className={`${styles.mascotSpark} ${styles.mascotSpark3}`} />
                <span className={`${styles.mascotSpark} ${styles.mascotSpark4}`} />
                <span className={`${styles.mascotSpark} ${styles.mascotSpark5}`} />
                <span className={`${styles.mascotSpark} ${styles.mascotSpark6}`} />
                <span className={`${styles.mascotSpark} ${styles.mascotSpark7}`} />
                <span className={`${styles.mascotSpark} ${styles.mascotSpark8}`} />
              </div>
            )}
            {mascotBlessing && (
              <div
                key={`blessing-${mascotBurstKey}`}
                className={styles.mascotBlessingToast}
                role="status"
                aria-live="polite"
              >
                <span className={styles.mascotBlessingStar} aria-hidden="true">
                  ✦
                </span>
                <span>{mascotBlessing}</span>
              </div>
            )}

            {/* Layer 4: Pair of Soaring Celestial Cranes */}
            <div className={styles.mascotCraneLeftWrap} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/festive/tet/v2/goat-2027-crane-left.webp"
                alt=""
                draggable={false}
                className={styles.mascotCraneImg}
              />
            </div>
            <div className={styles.mascotCraneRightWrap} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/festive/tet/v2/goat-2027-crane-right.webp"
                alt=""
                draggable={false}
                className={styles.mascotCraneImg}
              />
            </div>
          </div>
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
          <div
            className={`${styles.presetStrip} ${
              menusHidden ? styles.presetStripHidden : ""
            }`}
          >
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
          canSeek={Boolean(
            customAudio || (isYouTubeMode && ytSessionActive && durationSec > 0),
          )}
          audioStatus={audioStatus}
          playlistLabel={playlistLabel}
          playlistSource={playlistSource}
          playlistItems={playlistItems}
          albums={playlistAlbumOptions}
          selectedAlbumId={activeSettingsAlbum?.id ?? null}
          canToggleYouTubeVideo={Boolean(isYouTubeMode && ytSessionActive)}
          showYouTubeVideo={showYouTubeVideo}
          autoHidden={menusHidden}
          onTogglePlay={() => void handleTogglePlay()}
          onPrevTrack={() => handleSwitchTrack("prev")}
          onNextTrack={() => handleSwitchTrack("next")}
          onToggleShuffle={() => setShuffleEnabled((prev) => !prev)}
          onToggleRepeat={() => setRepeatEnabled((prev) => !prev)}
          onToggleLike={handleToggleLike}
          onToggleMute={() => setMuted((prev) => !prev)}
          onVolumeChange={(next) => {
            setVolume(next);
            if (next > 0 && muted) setMuted(false);
          }}
          onSeek={handleSeek}
          onSelectTrack={handleSelectPlaylistTrack}
          onSelectAlbum={handleSelectAlbum}
          onToggleYouTubeVideo={() => setShowYouTubeVideo((prev) => !prev)}
        />

        {/* 6. Calligraphic Bottom Blessing */}
        <footer className={styles.blessingFooter}>
          <p className={styles.blessingScript}>
            Vạn Sự Như Ý • An Khang Thịnh Vượng • Tấn Tài Tấn Lộc
          </p>
        </footer>
      </main>

      {/* Floating Bottom-Left Lời Chúc Button */}
      <button
        type="button"
        onClick={() => setGreetingModalOpen(true)}
        className={`${styles.floatingWishBtn} ${
          menusHidden ? styles.floatingWishBtnHidden : ""
        }`}
        aria-label="Tạo lời chúc Tết cá nhân hóa với link riêng"
        title="Tạo lời chúc Tết cá nhân hóa"
      >
        <span className={styles.floatingWishAura} aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/festive/tet/v2/greeting-wish-icon.webp"
          alt=""
          draggable={false}
          className={styles.floatingWishEnvelope}
        />
        <span className={styles.floatingWishPill}>
          <ScrollText className="h-3 w-3" aria-hidden="true" />
          <span>Lời chúc</span>
        </span>
      </button>

      {/* Interactive Xin Xăm Đầu Năm Modal */}
      <Tet2027XinXamModal
        open={xinXamOpen}
        theme={theme}
        onClose={() => {
          setControlsHidden(false);
          setXinXamOpen(false);
        }}
        onCelebrate={triggerFireworks}
      />

      {/* Interactive Hái Lộc Đầu Năm Modal */}
      <Tet2027HaiLocModal
        open={haiLocOpen}
        theme={theme}
        onClose={() => {
          setControlsHidden(false);
          setHaiLocOpen(false);
        }}
        onCelebrate={triggerFireworks}
        onGrandCelebrate={triggerGrandFireworks}
      />

      {/* Interactive Personalized Tết Greeting Link Modal */}
      <Tet2027GreetingModal
        open={greetingModalOpen}
        theme={theme}
        activeGreeting={personalizedGreeting}
        onClose={() => {
          setControlsHidden(false);
          setGreetingModalOpen(false);
        }}
        onApplyGreeting={handleApplyPersonalizedGreeting}
        onCelebrate={triggerFireworks}
      />
    </div>
  );
}
