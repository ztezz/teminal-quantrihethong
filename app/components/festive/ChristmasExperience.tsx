"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Disc3,
  Eye,
  EyeOff,
  Music2,
  PartyPopper,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  ChristmasAudioEngine,
  getNextTrackId,
  getPrevTrackId,
  getRandomTrackId,
  getTracksForTheme,
} from "@/lib/client/christmas-audio";
import {
  fetchPublicFestiveMusicConfig,
  subscribeFestiveMusicConfig,
} from "@/lib/client/festive-music-client";
import {
  getFestivePreferences,
  getServerFestivePreferences,
  saveFestivePreferences,
  subscribeFestivePreferences,
  type FestivePreferences,
  type FestiveTrackId,
  type SnowIntensity,
} from "@/lib/client/festive-preferences";
import {
  buildYouTubeEmbedUrl,
  getActiveFestiveAlbum,
  pickRandomTrackIndex,
  resolveFestiveTheme,
  type FestiveMusicConfig,
  type FestiveMusicTrack,
} from "@/lib/festive-music";
import { ChristmasTreeOverlay } from "./ChristmasTreeOverlay";
import { NewYearCanvas } from "./NewYearCanvas";
import { NewYearDecorOverlay, SUMMON_LIXI_EVENT } from "./NewYearDecorOverlay";
import { SantaSleighOverlay, SUMMON_SANTA_EVENT } from "./SantaSleighOverlay";
import { SnowfallCanvas } from "./SnowfallCanvas";

const INTENSITY_OPTIONS: Array<{ value: SnowIntensity; label: string }> = [
  { value: "gentle", label: "Nhẹ" },
  { value: "normal", label: "Vừa" },
  { value: "heavy", label: "Dày" },
];

const emptySubscribe = () => () => {};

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
    // Ignore cross-origin postMessage errors if iframe is still initializing
  }
}

function loadYouTubeTrackInIframe(
  iframe: HTMLIFrameElement | null,
  track: Pick<FestiveMusicTrack, "videoId" | "playlistId">,
  volumePct: number,
  shuffleEnabled: boolean,
  isSingleTrackAlbum: boolean,
): void {
  if (!iframe?.contentWindow) return;
  if (track.videoId && (!track.playlistId || !isSingleTrackAlbum)) {
    postYouTubeCommand(iframe, "loadVideoById", [track.videoId]);
  } else if (track.playlistId) {
    postYouTubeCommand(iframe, "loadPlaylist", [
      {
        list: track.playlistId,
        listType: "playlist",
        index: 0,
      },
    ]);
    postYouTubeCommand(iframe, "setShuffle", [shuffleEnabled]);
  }
  postYouTubeCommand(iframe, "setVolume", [volumePct]);
  postYouTubeCommand(iframe, volumePct === 0 ? "mute" : "unMute");
  postYouTubeCommand(iframe, "playVideo");
}

export function ChristmasExperience() {
  const pathname = usePathname();
  const isDedicatedTetPage = pathname?.startsWith("/tet-2027") ?? false;
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const prefs = useSyncExternalStore(
    subscribeFestivePreferences,
    getFestivePreferences,
    getServerFestivePreferences,
  );

  const [serverMusicConfig, setServerMusicConfig] = useState<FestiveMusicConfig>({
    theme: "christmas",
    autoPlay: true,
    activeAlbumId: null,
    albums: [],
  });
  const [configLoaded, setConfigLoaded] = useState(false);
  const [manualSessionPlay, setManualSessionPlay] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [audioRunning, setAudioRunning] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // YouTube album playback state
  const [ytTrackIndex, setYtTrackIndex] = useState(0);
  const [ytBootstrapTrackId, setYtBootstrapTrackId] = useState<string | null>(null);
  const [ytPlaying, setYtPlaying] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);
  const [showYouTubeVideo, setShowYouTubeVideo] = useState(false);

  const engineRef = useRef<ChristmasAudioEngine | null>(null);
  const prefsRef = useRef<FestivePreferences>(prefs);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const activeAlbumRef = useRef<ReturnType<typeof getActiveFestiveAlbum>>(null);
  const safeYtIndexRef = useRef(0);
  const currentYtTrackRef = useRef<FestiveMusicTrack | null>(null);
  const ytPlayerReadyRef = useRef(false);
  const ytLoadedTrackIdRef = useRef<string | null>(null);
  const pendingYtTrackRef = useRef<FestiveMusicTrack | null>(null);
  const lastEndedTrackIdRef = useRef<string | null>(null);
  const didInitBuiltInShuffleRef = useRef(false);

  const activeTheme = resolveFestiveTheme(serverMusicConfig.theme);
  const isThemeActive = !isDedicatedTetPage && configLoaded && activeTheme !== "none";
  const isNewYear = activeTheme === "new-year";
  const shouldPlayMusic =
    isThemeActive &&
    prefs.musicEnabled &&
    (serverMusicConfig.autoPlay || manualSessionPlay);

  const activeAlbum = isThemeActive
    ? getActiveFestiveAlbum(serverMusicConfig)
    : null;
  const isYouTubeMode = activeAlbum !== null;
  const safeYtIndex =
    activeAlbum && activeAlbum.tracks.length > 0
      ? ((ytTrackIndex % activeAlbum.tracks.length) + activeAlbum.tracks.length) %
        activeAlbum.tracks.length
      : 0;
  const currentYtTrack = activeAlbum ? activeAlbum.tracks[safeYtIndex] ?? null : null;
  const ytBootstrapTrack =
    activeAlbum && ytBootstrapTrackId
      ? activeAlbum.tracks.find((track) => track.id === ytBootstrapTrackId) ??
        currentYtTrack
      : currentYtTrack;
  const ytEmbedUrl =
    mounted &&
    isThemeActive &&
    isYouTubeMode &&
    shouldPlayMusic &&
    ytBootstrapTrack
      ? buildYouTubeEmbedUrl(ytBootstrapTrack, window.location.origin, {
          loopSingle: activeAlbum.tracks.length <= 1,
        })
      : null;

  const builtInTracks = getTracksForTheme(activeTheme);
  const builtInTrack =
    builtInTracks.find((track) => track.id === prefs.trackId) ?? builtInTracks[0];

  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  useEffect(() => {
    activeAlbumRef.current = activeAlbum;
    safeYtIndexRef.current = safeYtIndex;
    currentYtTrackRef.current = currentYtTrack;
  }, [activeAlbum, safeYtIndex, currentYtTrack]);

  const isActivelyPlaying = isYouTubeMode
    ? shouldPlayMusic && ytPlaying
    : shouldPlayMusic && audioRunning;
  const isWaitingForTap = isYouTubeMode
    ? shouldPlayMusic && !ytPlaying && !ytError
    : shouldPlayMusic && autoplayBlocked;

  // Apply site-wide data attribute for theme CSS styling
  useEffect(() => {
    if (!mounted || !configLoaded) return;
    const root = document.documentElement;
    if (activeTheme === "none") {
      delete root.dataset.festiveTheme;
      delete root.dataset.festiveSnow;
      delete root.dataset.festiveMusic;
    } else {
      root.dataset.festiveTheme = activeTheme;
      root.dataset.festiveSnow = prefs.snowEnabled ? "on" : "off";
      root.dataset.festiveMusic = isActivelyPlaying ? "playing" : "paused";
    }
    return () => {
      delete root.dataset.festiveTheme;
      delete root.dataset.festiveSnow;
      delete root.dataset.festiveMusic;
    };
  }, [mounted, configLoaded, activeTheme, prefs.snowEnabled, isActivelyPlaying]);

  const updatePrefs = useCallback((changes: Partial<FestivePreferences>) => {
    return saveFestivePreferences(changes);
  }, []);

  // Load server-configured festive theme/albums and subscribe to live updates from Settings
  useEffect(() => {
    if (!mounted) return;
    let active = true;
    const applyLoadedConfig = (loaded: FestiveMusicConfig, resetOnChange: boolean) => {
      const resolvedTheme = resolveFestiveTheme(loaded.theme);
      const nextAlbum =
        resolvedTheme !== "none" ? getActiveFestiveAlbum(loaded) : null;
      if (nextAlbum && nextAlbum.tracks.length > 0) {
        const startIndex = prefsRef.current.shuffleEnabled
          ? pickRandomTrackIndex(nextAlbum.tracks.length)
          : 0;
        setYtTrackIndex(startIndex);
        setYtBootstrapTrackId(nextAlbum.tracks[startIndex]?.id ?? null);
      } else {
        setYtTrackIndex(0);
        setYtBootstrapTrackId(null);
        if (
          resolvedTheme !== "none" &&
          prefsRef.current.shuffleEnabled &&
          (!didInitBuiltInShuffleRef.current || resetOnChange)
        ) {
          didInitBuiltInShuffleRef.current = true;
          const randomTrackId = getRandomTrackId(undefined, resolvedTheme);
          saveFestivePreferences({ trackId: randomTrackId });
        }
      }
      setServerMusicConfig(loaded);
      setConfigLoaded(true);
      setYtError(null);
    };

    void fetchPublicFestiveMusicConfig().then((loaded) => {
      if (!active) return;
      applyLoadedConfig(loaded, false);
    });
    const unsubscribe = subscribeFestiveMusicConfig((nextConfig) => {
      applyLoadedConfig(nextConfig, true);
      if (nextConfig.autoPlay) {
        setHintDismissed(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [mounted]);

  // Initialize and tear down built-in Web Audio engine
  useEffect(() => {
    if (!mounted) return;
    const engine = new ChristmasAudioEngine((nextTrackId) => {
      saveFestivePreferences({ trackId: nextTrackId });
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [mounted]);

  // Synchronize built-in Web Audio engine when theme is active & NOT in YouTube album mode
  useEffect(() => {
    if (!mounted) return;
    const engine = engineRef.current;
    if (!engine) return;

    engine.setTheme(activeTheme);
    engine.setShuffle(prefs.shuffleEnabled);

    if (!isThemeActive || isYouTubeMode || !shouldPlayMusic) {
      engine.pause();
      return;
    }

    engine.setVolume(prefs.volume);
    engine.setTrack(builtInTrack.id, false);

    let cancelled = false;
    void engine.start().then((started) => {
      if (cancelled) return;
      setAudioRunning(started);
      setAutoplayBlocked(!started);
    });

    return () => {
      cancelled = true;
    };
  }, [
    mounted,
    activeTheme,
    isThemeActive,
    isYouTubeMode,
    shouldPlayMusic,
    builtInTrack.id,
    prefs.volume,
    prefs.shuffleEnabled,
  ]);

  // Reset YouTube iframe tracking when album changes or playback stops
  useEffect(() => {
    if (!shouldPlayMusic || !isYouTubeMode) {
      ytPlayerReadyRef.current = false;
      ytLoadedTrackIdRef.current = null;
      pendingYtTrackRef.current = null;
      lastEndedTrackIdRef.current = null;
    }
  }, [shouldPlayMusic, isYouTubeMode, activeAlbum?.id]);

  // Switch YouTube tracks inside the existing unlocked iframe so autoplay keeps working
  useEffect(() => {
    if (!mounted || !isThemeActive || !isYouTubeMode || !shouldPlayMusic || !currentYtTrack) {
      return;
    }
    if (ytLoadedTrackIdRef.current === null) {
      ytLoadedTrackIdRef.current = currentYtTrack.id;
      return;
    }
    if (ytLoadedTrackIdRef.current === currentYtTrack.id) {
      return;
    }
    ytLoadedTrackIdRef.current = currentYtTrack.id;
    lastEndedTrackIdRef.current = null;
    const isSingleTrackAlbum = (activeAlbumRef.current?.tracks.length ?? 0) <= 1;
    const pct = Math.round(prefsRef.current.volume * 100);
    if (ytPlayerReadyRef.current && ytIframeRef.current) {
      loadYouTubeTrackInIframe(
        ytIframeRef.current,
        currentYtTrack,
        pct,
        prefsRef.current.shuffleEnabled,
        isSingleTrackAlbum,
      );
    } else {
      pendingYtTrackRef.current = currentYtTrack;
    }
  }, [mounted, isThemeActive, isYouTubeMode, shouldPlayMusic, currentYtTrack]);

  // Sync YouTube volume when slider changes
  useEffect(() => {
    if (!mounted || !isThemeActive || !isYouTubeMode || !shouldPlayMusic) return;
    const iframe = ytIframeRef.current;
    if (!iframe) return;
    const pct = Math.round(prefs.volume * 100);
    postYouTubeCommand(iframe, "setVolume", [pct]);
    postYouTubeCommand(iframe, pct === 0 ? "mute" : "unMute");
  }, [mounted, isThemeActive, isYouTubeMode, shouldPlayMusic, prefs.volume]);

  // Listen to YouTube embed postMessage player state events
  useEffect(() => {
    if (!mounted || !isThemeActive || !isYouTubeMode || !shouldPlayMusic) return;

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
        const pct = Math.round(prefsRef.current.volume * 100);
        const pending = pendingYtTrackRef.current;
        const album = activeAlbumRef.current;
        const isSingleTrackAlbum = (album?.tracks.length ?? 0) <= 1;
        if (pending) {
          pendingYtTrackRef.current = null;
          loadYouTubeTrackInIframe(
            ytIframeRef.current,
            pending,
            pct,
            prefsRef.current.shuffleEnabled,
            isSingleTrackAlbum,
          );
        } else {
          if (isSingleTrackAlbum && currentYtTrackRef.current?.playlistId) {
            postYouTubeCommand(ytIframeRef.current, "setShuffle", [
              prefsRef.current.shuffleEnabled,
            ]);
          }
          postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
          postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
          postYouTubeCommand(ytIframeRef.current, "playVideo");
        }
        return;
      }

      const info =
        payload.info && typeof payload.info === "object"
          ? (payload.info as Record<string, unknown>)
          : null;
      const stateValue =
        payload.event === "onStateChange"
          ? payload.info
          : info?.playerState;

      if (typeof stateValue === "number") {
        if (stateValue === 1) {
          ytPlayerReadyRef.current = true;
          lastEndedTrackIdRef.current = null;
          setYtPlaying(true);
          setYtError(null);
          const pct = Math.round(prefsRef.current.volume * 100);
          postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
          postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
        } else if (stateValue === 2) {
          setYtPlaying(false);
        } else if (stateValue === 5) {
          // Video cued after track switch — ensure playback starts automatically
          ytPlayerReadyRef.current = true;
          if (prefsRef.current.musicEnabled) {
            const pct = Math.round(prefsRef.current.volume * 100);
            postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
            postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
            postYouTubeCommand(ytIframeRef.current, "playVideo");
          }
        } else if (stateValue === 0) {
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
            const nextIdx = prefsRef.current.shuffleEnabled
              ? pickRandomTrackIndex(album.tracks.length, currentIdx)
              : (currentIdx + 1) % album.tracks.length;
            setYtTrackIndex(nextIdx);
          }
        }
      }

      if (payload.event === "onError") {
        setYtPlaying(false);
        setYtError(
          "Video YouTube này không cho phép nhúng hoặc bị lỗi. Hãy chọn bài khác hoặc kiểm tra quyền nhúng.",
        );
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [mounted, isThemeActive, isYouTubeMode, shouldPlayMusic]);

  // Unlock background music immediately in capture phase on the very first interaction
  useEffect(() => {
    if (!mounted || !isThemeActive || !shouldPlayMusic) return;
    if (!isYouTubeMode && !autoplayBlocked) return;
    if (isYouTubeMode && ytPlaying) return;

    const unlock = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-festive-control]")) {
        return;
      }
      if (!prefsRef.current.musicEnabled) return;

      if (activeAlbumRef.current) {
        const pct = Math.round(prefsRef.current.volume * 100);
        postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
        postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
        postYouTubeCommand(ytIframeRef.current, "playVideo");
        return;
      }

      const engine = engineRef.current;
      if (!engine) return;
      void engine.start().then((started) => {
        if (started) {
          setAudioRunning(true);
          setAutoplayBlocked(false);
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
  }, [
    mounted,
    isThemeActive,
    isYouTubeMode,
    shouldPlayMusic,
    autoplayBlocked,
    ytPlaying,
  ]);

  // Close expanded popover when clicking outside or pressing Escape
  useEffect(() => {
    if (!expanded) return;

    const handleOutside = (event: PointerEvent) => {
      if (
        dockRef.current &&
        !dockRef.current.contains(event.target as Node)
      ) {
        setExpanded(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
      }
    };

    window.addEventListener("pointerdown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("pointerdown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [expanded]);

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
    const pct = Math.round(prefsRef.current.volume * 100);
    postYouTubeCommand(iframe, "setVolume", [pct]);
    postYouTubeCommand(iframe, pct === 0 ? "mute" : "unMute");
    postYouTubeCommand(iframe, "playVideo");
  };

  const handleToggleMusic = async () => {
    if (isYouTubeMode) {
      if (!shouldPlayMusic) {
        setYtError(null);
        setYtBootstrapTrackId(currentYtTrack?.id ?? null);
        setManualSessionPlay(true);
        updatePrefs({ musicEnabled: true });
        return;
      }
      if (!ytPlaying) {
        setYtError(null);
        setManualSessionPlay(true);
        const pct = Math.round(prefs.volume * 100);
        postYouTubeCommand(ytIframeRef.current, "setVolume", [pct]);
        postYouTubeCommand(ytIframeRef.current, pct === 0 ? "mute" : "unMute");
        postYouTubeCommand(ytIframeRef.current, "playVideo");
        return;
      }
      postYouTubeCommand(ytIframeRef.current, "pauseVideo");
      setYtPlaying(false);
      setManualSessionPlay(false);
      updatePrefs({ musicEnabled: false });
      return;
    }

    const engine = engineRef.current;
    if (!isActivelyPlaying) {
      setManualSessionPlay(true);
      updatePrefs({ musicEnabled: true, trackId: builtInTrack.id });
      if (engine) {
        engine.setTheme(activeTheme);
        engine.setVolume(prefs.volume);
        engine.setTrack(builtInTrack.id, false);
        const started = await engine.start();
        setAudioRunning(started);
        setAutoplayBlocked(!started);
      }
      return;
    }

    setManualSessionPlay(false);
    updatePrefs({ musicEnabled: false });
    engine?.pause();
    setAudioRunning(false);
    setAutoplayBlocked(false);
  };

  const handleSelectBuiltInTrack = async (trackId: FestiveTrackId) => {
    const engine = engineRef.current;
    setManualSessionPlay(true);
    updatePrefs({ trackId, musicEnabled: true });
    if (engine) {
      engine.setTheme(activeTheme);
      engine.setTrack(trackId, true);
      engine.setVolume(prefs.volume);
      const started = await engine.start();
      setAudioRunning(started);
      setAutoplayBlocked(!started);
    }
  };

  const handleSelectYouTubeTrack = (index: number) => {
    setYtError(null);
    lastEndedTrackIdRef.current = null;
    if (!shouldPlayMusic && activeAlbum) {
      setYtBootstrapTrackId(activeAlbum.tracks[index]?.id ?? null);
    }
    setYtTrackIndex(index);
    setManualSessionPlay(true);
    if (!prefs.musicEnabled) {
      updatePrefs({ musicEnabled: true });
    }
  };

  const handleToggleShuffle = () => {
    const nextShuffle = !prefs.shuffleEnabled;
    updatePrefs({ shuffleEnabled: nextShuffle });
    if (isYouTubeMode && activeAlbum && activeAlbum.tracks.length <= 1) {
      postYouTubeCommand(ytIframeRef.current, "setShuffle", [nextShuffle]);
    }
  };

  const handleSwitchTrack = (direction: "prev" | "next") => {
    if (isYouTubeMode && activeAlbum) {
      const total = activeAlbum.tracks.length;
      if (total <= 1) {
        postYouTubeCommand(
          ytIframeRef.current,
          direction === "next" ? "nextVideo" : "previousVideo",
        );
        return;
      }
      const nextIndex =
        prefs.shuffleEnabled
          ? pickRandomTrackIndex(total, safeYtIndex)
          : direction === "next"
            ? (safeYtIndex + 1) % total
            : (safeYtIndex - 1 + total) % total;
      handleSelectYouTubeTrack(nextIndex);
      return;
    }

    const nextId =
      prefs.shuffleEnabled
        ? getRandomTrackId(builtInTrack.id, activeTheme)
        : direction === "next"
          ? getNextTrackId(builtInTrack.id, activeTheme)
          : getPrevTrackId(builtInTrack.id, activeTheme);
    void handleSelectBuiltInTrack(nextId);
  };

  if (!mounted || !isThemeActive) return null;

  const currentTitle = isYouTubeMode
    ? currentYtTrack?.title ?? activeAlbum.name
    : builtInTrack.title;
  const currentSubtitle = isYouTubeMode
    ? `Album: ${activeAlbum.name}`
    : builtInTrack.subtitle;
  const volumePercent = Math.round(prefs.volume * 100);
  const effectLabel = isNewYear ? "Pháo hoa & hoa xuân" : "Hiệu ứng tuyết rơi";
  const musicPillDefaultLabel = isNewYear ? "Nhạc Năm Mới" : "Nhạc Noel";

  return (
    <>
      {isNewYear ? (
        <>
          <NewYearDecorOverlay
            enabled={prefs.snowEnabled}
            musicPlaying={isActivelyPlaying}
            sfxVolume={prefs.volume}
          />
          <NewYearCanvas
            enabled={prefs.snowEnabled}
            intensity={prefs.snowIntensity}
          />
        </>
      ) : (
        <>
          <ChristmasTreeOverlay
            enabled={prefs.snowEnabled}
            musicPlaying={isActivelyPlaying}
          />
          <SnowfallCanvas
            enabled={prefs.snowEnabled}
            intensity={prefs.snowIntensity}
          />
          <SantaSleighOverlay
            enabled={prefs.sleighEnabled}
            sfxVolume={prefs.volume}
          />
        </>
      )}

      {ytEmbedUrl && (
        <div
          className={
            expanded && showYouTubeVideo
              ? "festive-yt-stage is-visible"
              : "festive-yt-stage"
          }
          data-festive-control="true"
        >
          <iframe
            key={activeAlbum?.id ?? "yt-festive"}
            ref={ytIframeRef}
            src={ytEmbedUrl}
            title={currentTitle}
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={handleYouTubeIframeLoad}
            className="h-full w-full border-0"
          />
        </div>
      )}

      <div
        ref={dockRef}
        data-festive-control="true"
        className="festive-dock"
      >
        {!expanded &&
          serverMusicConfig.autoPlay &&
          isWaitingForTap &&
          !hintDismissed && (
            <div className={`festive-autoplay-hint ${isNewYear ? "is-new-year" : ""}`}>
              <button
                type="button"
                onClick={() => void handleToggleMusic()}
                className="flex items-center gap-1.5 text-[11px] font-medium text-amber-100 hover:text-white"
              >
                <Play className="h-3 w-3 shrink-0 text-amber-300" />
                <span>Nhấn để bật nhạc nền</span>
              </button>
              <button
                type="button"
                onClick={() => setHintDismissed(true)}
                aria-label="Ẩn gợi ý bật nhạc"
                className="rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}

        {expanded && (
          <section
            aria-label={
              isNewYear
                ? "Điều khiển không khí Năm Mới"
                : "Điều khiển không khí Giáng Sinh"
            }
            className={`festive-popover ${isNewYear ? "is-new-year" : ""}`}
          >
            <header className="festive-popover-head">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`festive-badge-icon ${isNewYear ? "is-new-year" : ""}`}
                  aria-hidden="true"
                >
                  {isYouTubeMode ? (
                    <Disc3 className="h-3.5 w-3.5" />
                  ) : isNewYear ? (
                    <PartyPopper className="h-3.5 w-3.5" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-wide text-slate-100 truncate">
                    {isYouTubeMode
                      ? activeAlbum.name
                      : isNewYear
                        ? "Chúc Mừng Năm Mới"
                        : "Không Khí Giáng Sinh"}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {isYouTubeMode
                      ? `Album YouTube · ${activeAlbum.tracks.length} link`
                      : isNewYear
                        ? "Pháo hoa, hoa xuân & nhạc năm mới"
                        : "Tuyết rơi & nhạc hộp Giáng Sinh"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {isYouTubeMode && shouldPlayMusic && (
                  <button
                    type="button"
                    onClick={() => setShowYouTubeVideo((value) => !value)}
                    title={
                      showYouTubeVideo
                        ? "Ẩn khung video YouTube"
                        : "Hiện khung video YouTube"
                    }
                    aria-label={
                      showYouTubeVideo
                        ? "Ẩn khung video YouTube"
                        : "Hiện khung video YouTube"
                    }
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-amber-300"
                  >
                    {showYouTubeVideo ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Thu gọn bảng lễ hội"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="festive-section">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-amber-300/90">
                    {isActivelyPlaying
                      ? "Đang phát nhạc nền"
                      : isWaitingForTap
                        ? "Nhấn phát để bật âm thanh"
                        : "Nhạc nền đang tạm dừng"}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-white truncate">
                    {currentTitle}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {currentSubtitle}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleShuffle}
                    title={
                      prefs.shuffleEnabled
                        ? "Đang bật phát ngẫu nhiên (Nhấn để tắt)"
                        : "Bật phát ngẫu nhiên"
                    }
                    aria-label={
                      prefs.shuffleEnabled
                        ? "Tắt phát ngẫu nhiên"
                        : "Bật phát ngẫu nhiên"
                    }
                    aria-pressed={prefs.shuffleEnabled}
                    className={`festive-icon-btn ${
                      prefs.shuffleEnabled
                        ? "!border-amber-400/45 !bg-amber-400/15 !text-amber-300"
                        : ""
                    }`}
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchTrack("prev")}
                    aria-label="Bài trước"
                    className="festive-icon-btn"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleMusic()}
                    aria-label={
                      isActivelyPlaying ? "Tạm dừng nhạc nền" : "Phát nhạc nền"
                    }
                    className="festive-play-btn"
                  >
                    {isActivelyPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchTrack("next")}
                    aria-label="Bài tiếp theo"
                    className="festive-icon-btn"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {ytError && isYouTubeMode && (
                <p className="mt-2.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[10px] text-rose-200">
                  {ytError}
                </p>
              )}

              <div className="mt-3 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({ volume: prefs.volume > 0 ? 0 : 0.36 })
                  }
                  aria-label={prefs.volume === 0 ? "Bật âm lượng" : "Tắt âm lượng"}
                  className="text-slate-400 hover:text-white shrink-0"
                >
                  {prefs.volume === 0 ? (
                    <VolumeX className="h-3.5 w-3.5 text-rose-300" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-sky-300" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volumePercent}
                  aria-label="Âm lượng nhạc nền"
                  onChange={(event) =>
                    updatePrefs({ volume: Number(event.target.value) / 100 })
                  }
                  className="h-1.5 flex-1 cursor-pointer accent-amber-400"
                />
                <span className="w-8 text-right font-mono text-[10px] text-slate-400">
                  {volumePercent}%
                </span>
              </div>

              <div className="mt-3 max-h-40 space-y-1 overflow-y-auto pr-0.5">
                {isYouTubeMode
                  ? activeAlbum.tracks.map((track, index) => {
                      const selected = index === safeYtIndex;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => handleSelectYouTubeTrack(index)}
                          className={`festive-track-row ${selected ? "is-active" : ""}`}
                        >
                          <Music2 className="h-3 w-3 shrink-0" />
                          <span className="truncate font-medium">
                            {track.title}
                          </span>
                          <span className="ml-auto shrink-0 font-mono text-[9px] uppercase opacity-65">
                            {track.videoId ? "YT" : "List"}
                          </span>
                        </button>
                      );
                    })
                  : builtInTracks.map((track) => {
                      const selected = track.id === builtInTrack.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => void handleSelectBuiltInTrack(track.id)}
                          className={`festive-track-row ${selected ? "is-active" : ""}`}
                        >
                          <Music2 className="h-3 w-3 shrink-0" />
                          <span className="truncate font-medium">
                            {track.title}
                          </span>
                          <span className="ml-auto truncate text-[10px] opacity-70">
                            {track.subtitle}
                          </span>
                        </button>
                      );
                    })}
              </div>
            </div>

            <div className="festive-section">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  {isNewYear ? (
                    <PartyPopper className="h-3.5 w-3.5 text-amber-300" />
                  ) : (
                    <Snowflake className="h-3.5 w-3.5 text-sky-300" />
                  )}
                  {effectLabel}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({ snowEnabled: !prefs.snowEnabled })
                  }
                  aria-pressed={prefs.snowEnabled}
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                    prefs.snowEnabled
                      ? isNewYear
                        ? "border-amber-400/45 bg-amber-400/15 text-amber-200"
                        : "border-sky-400/40 bg-sky-400/15 text-sky-200"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  {prefs.snowEnabled ? "Đang bật" : "Đang tắt"}
                </button>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {INTENSITY_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    disabled={!prefs.snowEnabled}
                    onClick={() =>
                      updatePrefs({ snowIntensity: option.value })
                    }
                    className={`rounded-lg border py-1.5 text-[11px] font-semibold transition disabled:opacity-40 ${
                      prefs.snowIntensity === option.value && prefs.snowEnabled
                        ? isNewYear
                          ? "border-amber-400/45 bg-amber-400/15 text-amber-200"
                          : "border-sky-400/45 bg-sky-400/15 text-sky-200"
                        : "border-white/10 bg-black/30 text-slate-400 hover:border-white/20 hover:text-slate-200"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {isNewYear ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!prefs.snowEnabled) {
                      updatePrefs({ snowEnabled: true });
                      window.setTimeout(() => {
                        window.dispatchEvent(new CustomEvent(SUMMON_LIXI_EVENT));
                      }, 80);
                    } else {
                      window.dispatchEvent(new CustomEvent(SUMMON_LIXI_EVENT));
                    }
                    setExpanded(false);
                  }}
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/12 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:border-amber-300/55 hover:bg-amber-400/20 hover:text-amber-100 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>Gọi bao lì xì bay qua</span>
                </button>
              ) : (
                <div className="mt-3 border-t border-white/10 pt-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                      Tuần lộc chạy qua lại
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePrefs({ sleighEnabled: !prefs.sleighEnabled })
                      }
                      aria-pressed={prefs.sleighEnabled}
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                        prefs.sleighEnabled
                          ? "border-amber-400/45 bg-amber-400/15 text-amber-200"
                          : "border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      {prefs.sleighEnabled ? "Đang bật" : "Đang tắt"}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!prefs.sleighEnabled) {
                        updatePrefs({ sleighEnabled: true });
                        window.setTimeout(() => {
                          window.dispatchEvent(new CustomEvent(SUMMON_SANTA_EVENT));
                        }, 80);
                      } else {
                        window.dispatchEvent(new CustomEvent(SUMMON_SANTA_EVENT));
                      }
                      setExpanded(false);
                    }}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/12 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:border-amber-300/55 hover:bg-amber-400/20 hover:text-amber-100 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>Gọi ông già Noel bay qua</span>
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        <div className={`festive-pill ${isNewYear ? "is-new-year" : ""}`}>
          <button
            type="button"
            onClick={() => void handleToggleMusic()}
            title={
              isActivelyPlaying
                ? `Đang phát: ${currentTitle} (Nhấn để tắt)`
                : `Bật ${musicPillDefaultLabel.toLowerCase()}`
            }
            aria-label={
              isActivelyPlaying ? "Tắt nhạc nền lễ hội" : "Bật nhạc nền lễ hội"
            }
            className={`festive-pill-btn ${
              isActivelyPlaying
                ? "is-playing"
                : isWaitingForTap
                  ? "is-ready"
                  : ""
            }`}
          >
            {isActivelyPlaying ? (
              <span className="festive-eq" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            ) : (
              <Music2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline max-w-[120px] truncate text-[11px] font-semibold">
              {isActivelyPlaying
                ? currentTitle
                : isYouTubeMode
                  ? activeAlbum.name
                  : musicPillDefaultLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchTrack("next")}
            title="Chuyển bài tiếp theo"
            aria-label="Chuyển bài tiếp theo"
            className="festive-pill-icon"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleToggleShuffle}
            title={
              prefs.shuffleEnabled
                ? "Đang bật phát ngẫu nhiên (Nhấn để tắt)"
                : "Bật phát ngẫu nhiên"
            }
            aria-label={
              prefs.shuffleEnabled
                ? "Tắt phát ngẫu nhiên"
                : "Bật phát ngẫu nhiên"
            }
            aria-pressed={prefs.shuffleEnabled}
            className={`festive-pill-icon hidden sm:inline-flex ${
              prefs.shuffleEnabled ? "is-shuffle-on" : ""
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>

          <span className="h-4 w-px bg-white/10" aria-hidden="true" />

          <button
            type="button"
            onClick={() => updatePrefs({ snowEnabled: !prefs.snowEnabled })}
            title={
              prefs.snowEnabled
                ? `Tắt ${effectLabel.toLowerCase()}`
                : `Bật ${effectLabel.toLowerCase()}`
            }
            aria-label={
              prefs.snowEnabled
                ? `Tắt ${effectLabel.toLowerCase()}`
                : `Bật ${effectLabel.toLowerCase()}`
            }
            aria-pressed={prefs.snowEnabled}
            className={`festive-pill-icon ${
              prefs.snowEnabled
                ? isNewYear
                  ? "is-new-year-on"
                  : "is-snow-on"
                : ""
            }`}
          >
            {isNewYear ? (
              <PartyPopper className="h-3.5 w-3.5" />
            ) : (
              <Snowflake className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            title="Tùy chỉnh hiệu ứng và nhạc nền lễ hội"
            aria-label="Mở bảng tùy chỉnh lễ hội"
            aria-expanded={expanded}
            className="festive-pill-icon"
          >
            {expanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </>
  );
}
