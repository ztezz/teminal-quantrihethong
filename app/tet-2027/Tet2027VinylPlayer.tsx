"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ChevronDown,
  Disc3,
  Eye,
  EyeOff,
  Heart,
  ListMusic,
  Music2,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { Tet2027Theme } from "./Tet2027SceneBackdrop";
import styles from "./tet-2027.module.css";

// 52-bar natural tapered waveform profile matching both reference screenshots
const WAVEFORM_WEIGHTS: readonly number[] = [
  0.14, 0.18, 0.22, 0.16, 0.24, 0.28, 0.20, 0.26, 0.34, 0.42,
  0.28, 0.36, 0.56, 0.44, 0.72, 0.96, 0.62, 0.84, 0.52, 0.38,
  0.46, 0.34, 0.48, 0.64, 0.42, 0.30, 0.38, 0.52, 0.36, 0.28,
  0.24, 0.32, 0.26, 0.22, 0.28, 0.20, 0.24, 0.18, 0.22, 0.16,
  0.20, 0.16, 0.18, 0.14, 0.16, 0.14, 0.16, 0.13, 0.15, 0.13,
  0.12, 0.12,
];

function formatDuration(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export interface Tet2027PlaylistTrackItem {
  id: string;
  title: string;
  badge: string;
  isCurrent: boolean;
}

export interface Tet2027PlaylistAlbumOption {
  id: string;
  name: string;
  trackCount: number;
  isActiveInSettings: boolean;
}

export interface Tet2027VinylPlayerProps {
  theme: Tet2027Theme;
  trackTitle: string;
  trackSubtitle: string;
  isPlaying: boolean;
  animated: boolean;
  shuffleEnabled: boolean;
  repeatEnabled: boolean;
  liked: boolean;
  muted: boolean;
  volume: number;
  currentTimeSec: number;
  durationSec: number;
  canSeek: boolean;
  audioStatus: string | null;
  playlistLabel: string;
  playlistSource: "settings" | "builtin" | "local";
  playlistItems: Tet2027PlaylistTrackItem[];
  albums: Tet2027PlaylistAlbumOption[];
  selectedAlbumId: string | null;
  canToggleYouTubeVideo: boolean;
  showYouTubeVideo: boolean;
  autoHidden?: boolean;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onToggleLike: () => void;
  onToggleMute: () => void;
  onVolumeChange: (nextVolume: number) => void;
  onSeek: (nextSeconds: number) => void;
  onSelectTrack: (index: number) => void;
  onSelectAlbum: (albumId: string | null) => void;
  onToggleYouTubeVideo: () => void;
}

export function Tet2027VinylPlayer({
  theme,
  trackTitle,
  trackSubtitle,
  isPlaying,
  animated,
  shuffleEnabled,
  repeatEnabled,
  liked,
  muted,
  volume,
  currentTimeSec,
  durationSec,
  canSeek,
  audioStatus,
  playlistLabel,
  playlistSource,
  playlistItems,
  albums,
  selectedAlbumId,
  canToggleYouTubeVideo,
  showYouTubeVideo,
  autoHidden = false,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onToggleShuffle,
  onToggleRepeat,
  onToggleLike,
  onToggleMute,
  onVolumeChange,
  onSeek,
  onSelectTrack,
  onSelectAlbum,
  onToggleYouTubeVideo,
}: Tet2027VinylPlayerProps) {
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const playlistPanelId = useId();

  useEffect(() => {
    if (!playlistOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        sectionRef.current &&
        !sectionRef.current.contains(event.target as Node)
      ) {
        setPlaylistOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPlaylistOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [playlistOpen]);

  const safeDuration = Math.max(1, durationSec);
  const hasKnownDuration = Number.isFinite(durationSec) && durationSec > 0;
  const progressRatio = hasKnownDuration
    ? Math.max(0, Math.min(1, currentTimeSec / safeDuration))
    : 0;
  const progressPercent = `${(progressRatio * 100).toFixed(2)}%`;

  return (
    <section
      ref={sectionRef}
      className={`${styles.vinylSection} ${
        theme === "blue" ? styles.vinylSectionBlue : styles.vinylSectionRed
      } ${minimized ? styles.vinylSectionMinimized : ""} ${
        autoHidden ? styles.vinylSectionHidden : ""
      }`}
      aria-label="Trình phát nhạc Xuân Đinh Mùi 2027"
    >
      {/* Floating Playlist Drawer anchored cleanly above the corner dock */}
      {playlistOpen && (
        <div
          id={playlistPanelId}
          className={`${styles.playlistPopover} ${
            theme === "blue"
              ? styles.playlistPopoverBlue
              : styles.playlistPopoverRed
          }`}
          role="region"
          aria-label="Danh sách phát nhạc Tết 2027"
        >
          <div className={styles.playlistHeader}>
            <div className={styles.playlistTitleWrap}>
              {playlistSource === "settings" ? (
                <Disc3 className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              ) : (
                <Music2 className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              )}
              <span className={styles.playlistTitle}>{playlistLabel}</span>
              <span className={styles.playlistSourceBadge}>
                {playlistSource === "settings"
                  ? "Từ Cài đặt"
                  : playlistSource === "local"
                    ? "Từ máy"
                    : "Mặc định"}
              </span>
            </div>

            <div className={styles.playlistHeaderActions}>
              {canToggleYouTubeVideo && (
                <button
                  type="button"
                  onClick={onToggleYouTubeVideo}
                  className={styles.playlistIconBtn}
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
                  aria-pressed={showYouTubeVideo}
                >
                  {showYouTubeVideo ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPlaylistOpen(false)}
                className={styles.playlistIconBtn}
                aria-label="Đóng danh sách nhạc"
                title="Đóng"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {albums.length > 0 && (
            <div
              className={styles.playlistAlbumRow}
              role="group"
              aria-label="Chọn album từ Cài đặt"
            >
              {albums.map((album) => {
                const isSelected = selectedAlbumId === album.id;
                return (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => onSelectAlbum(album.id)}
                    aria-pressed={isSelected}
                    className={`${styles.playlistAlbumPill} ${
                      isSelected ? styles.playlistAlbumPillActive : ""
                    }`}
                  >
                    <span className={styles.playlistAlbumName}>{album.name}</span>
                    <span className={styles.playlistAlbumCount}>
                      {album.trackCount}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => onSelectAlbum(null)}
                aria-pressed={selectedAlbumId === null}
                className={`${styles.playlistAlbumPill} ${
                  selectedAlbumId === null ? styles.playlistAlbumPillActive : ""
                }`}
              >
                <span className={styles.playlistAlbumName}>Nhạc mặc định</span>
              </button>
            </div>
          )}

          <div className={styles.playlistTrackList}>
            {playlistItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTrack(idx)}
                aria-current={item.isCurrent ? "true" : undefined}
                className={`${styles.playlistTrackBtn} ${
                  item.isCurrent ? styles.playlistTrackBtnActive : ""
                }`}
              >
                <span className={styles.playlistTrackIndex} aria-hidden="true">
                  {item.isCurrent && isPlaying ? (
                    <span className={styles.playlistEq}>
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : (
                    String(idx + 1).padStart(2, "0")
                  )}
                </span>
                <span className={styles.playlistTrackTitle}>{item.title}</span>
                <span className={styles.playlistTrackBadge}>{item.badge}</span>
              </button>
            ))}
          </div>

          {albums.length === 0 && (
            <p className={styles.playlistEmptyHint}>
              Chưa có album YouTube trong Cài đặt — đang dùng nhạc Xuân mặc định.
            </p>
          )}
        </div>
      )}

      {/* Left: Compact Spinning Vinyl Record + Metallic Gold Tonearm */}
      <div className={styles.vinylStage}>
        <button
          type="button"
          onClick={minimized ? () => setMinimized(false) : onTogglePlay}
          aria-label={
            minimized
              ? "Mở rộng thanh phát nhạc"
              : isPlaying
                ? "Tạm dừng đĩa nhạc Xuân"
                : "Phát đĩa nhạc Xuân"
          }
          title={
            minimized
              ? `Mở thanh phát nhạc · ${trackTitle}`
              : isPlaying
                ? "Tạm dừng"
                : "Phát nhạc"
          }
          className={styles.vinylButton}
        >
          <span className={styles.vinylHalo} aria-hidden="true" />

          <span
            className={`${styles.vinylDisc} ${
              isPlaying && animated ? styles.vinylDiscSpinning : ""
            }`}
            aria-hidden="true"
          >
            {/* Concentric glossy grooves & light sheen */}
            <span className={styles.vinylGrooves} />
            <span className={styles.vinylSheen} />

            {/* Center circular Tet 2027 art label */}
            <span
              className={`${styles.vinylLabel} ${
                theme === "blue" ? styles.vinylLabelBlue : styles.vinylLabelRed
              }`}
            >
              <span className={styles.vinylLabelTitle}>Tết</span>
              <span className={styles.vinylLabelYear}>2027</span>
              <span className={styles.vinylSpindle} />
            </span>
          </span>
        </button>

        {/* Metallic Gold Tonearm pivoting smoothly onto the record when playing */}
        <svg
          viewBox="0 0 44 102"
          fill="none"
          aria-hidden="true"
          className={`${styles.tonearm} ${
            isPlaying ? styles.tonearmActive : styles.tonearmParked
          }`}
        >
          <defs>
            <linearGradient id="tonearm-gold" x1="22" y1="0" x2="22" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fff3b8" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          {/* Pivot gimbal mount */}
          <circle cx="29" cy="14" r="7.5" fill="url(#tonearm-gold)" />
          <circle cx="29" cy="14" r="3.2" fill="#451a03" />
          {/* Curved metallic arm */}
          <path
            d="M29 18 L27 68 L14 88"
            stroke="url(#tonearm-gold)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Cartridge headshell */}
          <path
            d="M16 83 L10 92 L15 95 L21 86 Z"
            fill="url(#tonearm-gold)"
          />
        </svg>
      </div>

      {/* Right: Compact Track Info, Mini Scrubber & Transport Row */}
      {!minimized && (
      <div className={styles.vinylInfo}>
        <div className={styles.vinylHeader}>
          <p className={styles.vinylNowPlaying} title={trackSubtitle}>
            <span>{trackTitle}</span>
          </p>
          <button
            type="button"
            onClick={() => {
              setPlaylistOpen(false);
              setMinimized(true);
            }}
            aria-label="Thu gọn thanh phát nhạc vào góc"
            title="Thu gọn"
            className={styles.vinylMinimizeBtn}
          >
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* 52-bar Animated Golden Waveform */}
        <div className={styles.waveformRow} aria-hidden="true">
          {WAVEFORM_WEIGHTS.map((weight, idx) => {
            const passed = idx / WAVEFORM_WEIGHTS.length <= progressRatio;
            return (
              <span
                key={idx}
                className={`${styles.waveBar} ${
                  passed ? styles.waveBarPlayed : ""
                } ${isPlaying && animated ? styles.waveBarLive : ""}`}
                style={
                  {
                    "--bar-h": `${Math.max(18, Math.round(weight * 100))}%`,
                    "--bar-delay": `${((idx * 73) % 11) * -0.11}s`,
                    "--bar-dur": `${0.68 + ((idx * 37) % 7) * 0.1}s`,
                  } as CSSProperties
                }
              />
            );
          })}
        </div>

        {/* Golden Progress Bar + Time Readout */}
        <div className={styles.scrubberRow}>
          <div className={styles.scrubberTrackWrap}>
            <div className={styles.scrubberTrack}>
              <div
                className={styles.scrubberFill}
                style={{ width: progressPercent }}
              />
              <span
                className={styles.scrubberThumb}
                style={{ left: progressPercent }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={1}
              value={Math.min(safeDuration, Math.floor(currentTimeSec))}
              disabled={!canSeek}
              onChange={(event) => onSeek(Number(event.target.value))}
              aria-label="Tiến độ bài hát"
              className={styles.scrubberInput}
            />
          </div>
          <span className={styles.timeReadout}>
            {formatDuration(currentTimeSec)} /{" "}
            {hasKnownDuration ? formatDuration(durationSec) : "--:--"}
          </span>
        </div>

        {/* Exact 6-Button Gold Transport Row + Compact Volume & Playlist */}
        <div className={styles.transportRow}>
          <div className={styles.transportPrimary}>
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label="Phát ngẫu nhiên"
              aria-pressed={shuffleEnabled}
              className={`${styles.transportBtn} ${
                shuffleEnabled ? styles.transportBtnActive : ""
              }`}
              title="Phát ngẫu nhiên"
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onPrevTrack}
              aria-label="Bài trước"
              className={styles.transportBtn}
              title="Bài trước"
            >
              <SkipBack className="h-4 w-4 fill-current" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? "Tạm dừng nhạc" : "Phát nhạc"}
              className={styles.transportPlayBtn}
              title={isPlaying ? "Tạm dừng" : "Phát nhạc"}
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
              ) : (
                <Play className="h-5 w-5 translate-x-0.5 fill-current" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onNextTrack}
              aria-label="Bài tiếp theo"
              className={styles.transportBtn}
              title="Bài tiếp theo"
            >
              <SkipForward className="h-4 w-4 fill-current" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleRepeat}
              aria-label="Lặp lại bài hiện tại"
              aria-pressed={repeatEnabled}
              className={`${styles.transportBtn} ${
                repeatEnabled ? styles.transportBtnActive : ""
              }`}
              title={
                repeatEnabled
                  ? "Đang lặp lại bài hiện tại"
                  : "Lặp lại bài hiện tại"
              }
            >
              <Repeat className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleLike}
              aria-label={liked ? "Bỏ yêu thích" : "Yêu thích và bắn pháo hoa"}
              aria-pressed={liked}
              className={`${styles.transportBtn} ${
                liked ? styles.transportHeartActive : ""
              }`}
              title="Yêu thích"
            >
              <Heart
                className={`h-4 w-4 ${liked ? "fill-current" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className={styles.transportExtras}>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted || volume === 0 ? "Bật tiếng" : "Tắt tiếng"}
              className={styles.transportMiniBtn}
              title={muted || volume === 0 ? "Bật tiếng" : "Tắt tiếng"}
            >
              {muted || volume === 0 ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(event) => onVolumeChange(Number(event.target.value))}
              aria-label="Âm lượng nhạc Xuân"
              className={styles.miniVolumeSlider}
            />

            <button
              type="button"
              onClick={() => setPlaylistOpen((prev) => !prev)}
              aria-expanded={playlistOpen}
              aria-controls={playlistPanelId}
              className={`${styles.playlistTriggerBtn} ${
                playlistOpen ? styles.playlistTriggerBtnActive : ""
              }`}
              title={`Mở danh sách phát (${playlistItems.length} bài)`}
            >
              <ListMusic className="h-3 w-3" aria-hidden="true" />
              <span>{playlistItems.length}</span>
            </button>
          </div>
        </div>

        {audioStatus && (
          <p className={styles.audioNotice} role="status">
            {audioStatus}
          </p>
        )}
      </div>
      )}
    </section>
  );
}
