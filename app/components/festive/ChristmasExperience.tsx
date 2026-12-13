"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ChevronDown,
  ChevronUp,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  CHRISTMAS_TRACKS,
  ChristmasAudioEngine,
  getChristmasTrack,
  getNextTrackId,
  getPrevTrackId,
} from "@/lib/client/christmas-audio";
import {
  getFestivePreferences,
  getServerFestivePreferences,
  saveFestivePreferences,
  subscribeFestivePreferences,
  type FestivePreferences,
  type FestiveTrackId,
  type SnowIntensity,
} from "@/lib/client/festive-preferences";
import { SnowfallCanvas } from "./SnowfallCanvas";

const INTENSITY_OPTIONS: Array<{ value: SnowIntensity; label: string }> = [
  { value: "gentle", label: "Nhẹ" },
  { value: "normal", label: "Vừa" },
  { value: "heavy", label: "Dày" },
];

const emptySubscribe = () => () => {};

export function ChristmasExperience() {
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

  const [audioRunning, setAudioRunning] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const engineRef = useRef<ChristmasAudioEngine | null>(null);
  const prefsRef = useRef<FestivePreferences>(prefs);
  const dockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  const updatePrefs = useCallback((changes: Partial<FestivePreferences>) => {
    return saveFestivePreferences(changes);
  }, []);

  // Initialize and tear down audio engine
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

  // Synchronize audio engine with preference changes
  useEffect(() => {
    if (!mounted) return;
    const engine = engineRef.current;
    if (!engine) return;

    engine.setVolume(prefs.volume);
    engine.setTrack(prefs.trackId, false);

    if (!prefs.musicEnabled) {
      engine.pause();
      return;
    }

    let cancelled = false;
    void engine.start().then((started) => {
      if (cancelled) return;
      setAudioRunning(started);
      setAutoplayBlocked(!started);
    });

    return () => {
      cancelled = true;
    };
  }, [mounted, prefs.musicEnabled, prefs.trackId, prefs.volume]);

  // Unlock background music smoothly on first user interaction when autoplay was blocked
  useEffect(() => {
    if (!mounted || !prefs.musicEnabled || !autoplayBlocked) return;

    const unlock = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-festive-control]")) {
        return;
      }
      const engine = engineRef.current;
      if (!engine || !prefsRef.current.musicEnabled) return;

      void engine.start().then((started) => {
        if (started) {
          setAudioRunning(true);
          setAutoplayBlocked(false);
        }
      });
    };

    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [mounted, prefs.musicEnabled, autoplayBlocked]);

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

  const isActivelyPlaying = prefs.musicEnabled && audioRunning;
  const isWaitingForTap = prefs.musicEnabled && autoplayBlocked;

  const handleToggleMusic = async () => {
    const engine = engineRef.current;
    if (!isActivelyPlaying) {
      updatePrefs({ musicEnabled: true });
      if (engine) {
        engine.setVolume(prefs.volume);
        engine.setTrack(prefs.trackId, false);
        const started = await engine.start();
        setAudioRunning(started);
        setAutoplayBlocked(!started);
      }
      return;
    }

    updatePrefs({ musicEnabled: false });
    engine?.pause();
    setAudioRunning(false);
    setAutoplayBlocked(false);
  };

  const handleSelectTrack = async (trackId: FestiveTrackId) => {
    const engine = engineRef.current;
    updatePrefs({ trackId, musicEnabled: true });
    if (engine) {
      engine.setTrack(trackId, true);
      engine.setVolume(prefs.volume);
      const started = await engine.start();
      setAudioRunning(started);
      setAutoplayBlocked(!started);
    }
  };

  const handleSwitchTrack = (direction: "prev" | "next") => {
    const nextId =
      direction === "next"
        ? getNextTrackId(prefs.trackId)
        : getPrevTrackId(prefs.trackId);
    void handleSelectTrack(nextId);
  };

  if (!mounted) return null;

  const activeTrack = getChristmasTrack(prefs.trackId);
  const volumePercent = Math.round(prefs.volume * 100);

  return (
    <>
      <SnowfallCanvas
        enabled={prefs.snowEnabled}
        intensity={prefs.snowIntensity}
      />

      <div
        ref={dockRef}
        data-festive-control="true"
        className="festive-dock"
      >
        {expanded && (
          <section
            aria-label="Điều khiển không khí Giáng Sinh"
            className="festive-popover"
          >
            <header className="festive-popover-head">
              <div className="flex items-center gap-2 min-w-0">
                <span className="festive-badge-icon" aria-hidden="true">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-wide text-slate-100 truncate">
                    Không Khí Giáng Sinh
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    Tuyết rơi &amp; nhạc hộp Giáng Sinh
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Thu gọn bảng Giáng Sinh"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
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
                    {activeTrack.title}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {activeTrack.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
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
                    aria-label={isActivelyPlaying ? "Tạm dừng nhạc Giáng Sinh" : "Phát nhạc Giáng Sinh"}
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
                  aria-label="Âm lượng nhạc Giáng Sinh"
                  onChange={(event) =>
                    updatePrefs({ volume: Number(event.target.value) / 100 })
                  }
                  className="h-1.5 flex-1 cursor-pointer accent-amber-400"
                />
                <span className="w-8 text-right font-mono text-[10px] text-slate-400">
                  {volumePercent}%
                </span>
              </div>

              <div className="mt-3 space-y-1">
                {CHRISTMAS_TRACKS.map((track) => {
                  const selected = track.id === prefs.trackId;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => void handleSelectTrack(track.id)}
                      className={`festive-track-row ${selected ? "is-active" : ""}`}
                    >
                      <Music2 className="h-3 w-3 shrink-0" />
                      <span className="truncate font-medium">{track.title}</span>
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
                  <Snowflake className="h-3.5 w-3.5 text-sky-300" />
                  Hiệu ứng tuyết rơi
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({ snowEnabled: !prefs.snowEnabled })
                  }
                  aria-pressed={prefs.snowEnabled}
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                    prefs.snowEnabled
                      ? "border-sky-400/40 bg-sky-400/15 text-sky-200"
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
                        ? "border-sky-400/45 bg-sky-400/15 text-sky-200"
                        : "border-white/10 bg-black/30 text-slate-400 hover:border-white/20 hover:text-slate-200"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        <div className="festive-pill">
          <button
            type="button"
            onClick={() => void handleToggleMusic()}
            title={
              isActivelyPlaying
                ? `Đang phát: ${activeTrack.title} (Nhấn để tắt)`
                : "Bật nhạc nền Giáng Sinh"
            }
            aria-label={
              isActivelyPlaying
                ? "Tắt nhạc nền Giáng Sinh"
                : "Bật nhạc nền Giáng Sinh"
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
            <span className="hidden sm:inline max-w-[110px] truncate text-[11px] font-semibold">
              {isActivelyPlaying ? activeTrack.title : "Nhạc Noel"}
            </span>
          </button>

          <span className="h-4 w-px bg-white/10" aria-hidden="true" />

          <button
            type="button"
            onClick={() => updatePrefs({ snowEnabled: !prefs.snowEnabled })}
            title={prefs.snowEnabled ? "Tắt hiệu ứng tuyết rơi" : "Bật hiệu ứng tuyết rơi"}
            aria-label={prefs.snowEnabled ? "Tắt hiệu ứng tuyết rơi" : "Bật hiệu ứng tuyết rơi"}
            aria-pressed={prefs.snowEnabled}
            className={`festive-pill-icon ${prefs.snowEnabled ? "is-snow-on" : ""}`}
          >
            <Snowflake className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            title="Tùy chỉnh tuyết rơi và nhạc Giáng Sinh"
            aria-label="Mở bảng tùy chỉnh Giáng Sinh"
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
