"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Disc3,
  ExternalLink,
  ListMusic,
  Moon,
  Music2,
  PartyPopper,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Snowflake,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import {
  fetchAdminFestiveMusicConfig,
  saveAdminFestiveMusicConfig,
} from "@/lib/client/festive-music-client";
import { saveFestivePreferences } from "@/lib/client/festive-preferences";
import {
  MAX_FESTIVE_ALBUMS,
  MAX_TRACKS_PER_ALBUM,
  parseYouTubeUrl,
  resolveFestiveTheme,
  type FestiveMusicAlbum,
  type FestiveMusicConfig,
  type FestiveTheme,
} from "@/lib/festive-music";

const THEME_OPTIONS: Array<{
  value: FestiveTheme;
  label: string;
  description: string;
}> = [
  {
    value: "christmas",
    label: "Giáng Sinh (Noel)",
    description: "Tuyết rơi tương tác, cực quang & nhạc Noel",
  },
  {
    value: "new-year",
    label: "Năm Mới (Tết & Giao Thừa)",
    description: "Pháo hoa, cây mai/đào, lì xì bay ngang & nhạc xuân",
  },
  {
    value: "auto",
    label: "Tự động theo mùa",
    description: "Tháng 12 bật Noel, dịp Giao thừa & Tết Âm lịch bật Năm Mới, ngày thường tắt",
  },
  {
    value: "none",
    label: "Mặc định (Tắt lễ hội)",
    description: "Giao diện tiêu chuẩn, không hiệu ứng và không phát nhạc nền",
  },
];

function createLocalId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export function FestiveMusicSettingsCard() {
  const [config, setConfig] = useState<FestiveMusicConfig>({
    theme: "christmas",
    autoPlay: true,
    activeAlbumId: null,
    tetAlbumId: null,
    albums: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [storageSource, setStorageSource] = useState<"server" | "local">("server");
  const [feedback, setFeedback] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);

  const [newAlbumName, setNewAlbumName] = useState("");
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [editingAlbumId, setEditingAlbumId] = useState<string | null>(null);
  const [editingAlbumName, setEditingAlbumName] = useState("");
  const [trackUrlDraft, setTrackUrlDraft] = useState("");
  const [trackTitleDraft, setTrackTitleDraft] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const result = await fetchAdminFestiveMusicConfig();
        if (!active) return;
        setConfig(result.config);
        setStorageSource(result.source);
        setSelectedAlbumId(
          result.config.activeAlbumId ?? result.config.albums[0]?.id ?? null,
        );
        if (result.warning) {
          setFeedback({ type: "warning", text: result.warning });
        }
      } catch (error) {
        if (!active) return;
        setFeedback({
          type: "error",
          text:
            error instanceof Error
              ? error.message
              : "Không thể tải danh sách album nhạc nền.",
        });
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const persistConfig = async (
    nextConfig: FestiveMusicConfig,
    successText: string,
  ) => {
    setSaving(true);
    setFeedback(null);
    try {
      const result = await saveAdminFestiveMusicConfig(nextConfig);
      setConfig(result.config);
      setStorageSource(result.savedTo);
      setFeedback(
        result.warning
          ? { type: "warning", text: `${successText} (${result.warning})` }
          : { type: "success", text: successText },
      );
      return result.config;
    } catch (error) {
      setFeedback({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Không thể lưu cấu hình album nhạc nền.",
      });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAlbum = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = newAlbumName.trim();
    if (!trimmedName || saving) return;
    if (config.albums.length >= MAX_FESTIVE_ALBUMS) {
      setFeedback({
        type: "error",
        text: `Chỉ hỗ trợ tối đa ${MAX_FESTIVE_ALBUMS} album.`,
      });
      return;
    }

    const newAlbum: FestiveMusicAlbum = {
      id: createLocalId("album"),
      name: trimmedName.slice(0, 80),
      tracks: [],
      createdAt: new Date().toISOString(),
    };
    const nextConfig: FestiveMusicConfig = {
      ...config,
      albums: [...config.albums, newAlbum],
    };
    const saved = await persistConfig(
      nextConfig,
      `Đã tạo album "${newAlbum.name}". Hãy thêm link YouTube vào album này.`,
    );
    if (saved) {
      setNewAlbumName("");
      setSelectedAlbumId(newAlbum.id);
    }
  };

  const handleSelectTheme = async (theme: FestiveTheme) => {
    if (saving || config.theme === theme) return;
    if (theme === "christmas") {
      saveFestivePreferences({ snowEnabled: true, trackId: "jingle-bells" });
    } else if (theme === "new-year") {
      saveFestivePreferences({ snowEnabled: true, trackId: "auld-lang-syne" });
    }
    const label =
      theme === "new-year"
        ? "Năm Mới (Tết & Giao Thừa)"
        : theme === "christmas"
          ? "Giáng Sinh (Noel)"
          : "Mặc định";
    await persistConfig(
      { ...config, theme },
      `Đã chuyển chủ đề toàn trang web sang "${label}".`,
    );
  };

  const handleToggleAutoPlay = async (nextAutoPlay: boolean) => {
    if (saving || config.autoPlay === nextAutoPlay) return;
    if (nextAutoPlay) {
      saveFestivePreferences({ musicEnabled: true });
    }
    await persistConfig(
      { ...config, autoPlay: nextAutoPlay },
      nextAutoPlay
        ? "Đã bật tự động phát nhạc nền khi người dùng mở trang web."
        : "Đã tắt tự động phát nhạc nền khi mở trang web (người dùng tự bấm phát).",
    );
  };

  const handleSelectActiveAlbum = async (albumId: string | null) => {
    if (saving) return;
    if (albumId !== null) {
      const target = config.albums.find((item) => item.id === albumId);
      if (!target) return;
      if (target.tracks.length === 0) {
        setSelectedAlbumId(albumId);
        setFeedback({
          type: "warning",
          text: `Album "${target.name}" chưa có bài nào. Hãy thêm ít nhất 1 link YouTube trước khi phát.`,
        });
        return;
      }
      saveFestivePreferences({ musicEnabled: true });
      await persistConfig(
        { ...config, activeAlbumId: albumId },
        `Đã chọn phát album "${target.name}" cho toàn trang web.`,
      );
      return;
    }

    await persistConfig(
      { ...config, activeAlbumId: null },
      "Đã chuyển về nhạc hộp Giáng Sinh mặc định cho toàn trang web.",
    );
  };

  const handleSelectTetAlbum = async (albumId: string | null) => {
    if (saving) return;
    if (albumId !== null) {
      const target = config.albums.find((item) => item.id === albumId);
      if (!target) return;
      if (target.tracks.length === 0) {
        setSelectedAlbumId(albumId);
        setFeedback({
          type: "warning",
          text: `Album "${target.name}" chưa có bài nào. Hãy thêm ít nhất 1 link YouTube trước khi gán cho trang Tết 2027.`,
        });
        return;
      }
      await persistConfig(
        { ...config, tetAlbumId: albumId },
        `Đã đặt album "${target.name}" làm danh sách phát riêng cho trang Tết 2027 (/tet-2027).`,
      );
      return;
    }

    await persistConfig(
      { ...config, tetAlbumId: null },
      "Trang Tết 2027 (/tet-2027) đã chuyển về dùng chung nguồn nhạc toàn web.",
    );
  };

  const handleDeleteAlbum = async (album: FestiveMusicAlbum) => {
    if (saving) return;
    const remaining = config.albums.filter((item) => item.id !== album.id);
    const nextActive =
      config.activeAlbumId === album.id ? null : config.activeAlbumId;
    const nextTet =
      config.tetAlbumId === album.id ? null : (config.tetAlbumId ?? null);
    const saved = await persistConfig(
      { ...config, activeAlbumId: nextActive, tetAlbumId: nextTet, albums: remaining },
      `Đã xóa album "${album.name}".`,
    );
    if (saved && selectedAlbumId === album.id) {
      setSelectedAlbumId(saved.activeAlbumId ?? saved.albums[0]?.id ?? null);
    }
  };

  const handleRenameAlbum = async (albumId: string) => {
    const trimmed = editingAlbumName.trim();
    if (!trimmed || saving) return;
    const nextAlbums = config.albums.map((album) =>
      album.id === albumId ? { ...album, name: trimmed.slice(0, 80) } : album,
    );
    const saved = await persistConfig(
      { ...config, albums: nextAlbums },
      `Đã đổi tên album thành "${trimmed}".`,
    );
    if (saved) {
      setEditingAlbumId(null);
      setEditingAlbumName("");
    }
  };

  const handleAddTrack = async (event: FormEvent, album: FestiveMusicAlbum) => {
    event.preventDefault();
    if (saving) return;
    const parsed = parseYouTubeUrl(trackUrlDraft);
    if (!parsed) {
      setFeedback({
        type: "error",
        text: "Link YouTube không hợp lệ. Hãy dùng link youtube.com/watch?v=..., youtu.be/..., shorts/... hoặc playlist?list=...",
      });
      return;
    }
    if (album.tracks.length >= MAX_TRACKS_PER_ALBUM) {
      setFeedback({
        type: "error",
        text: `Mỗi album chỉ hỗ trợ tối đa ${MAX_TRACKS_PER_ALBUM} link YouTube.`,
      });
      return;
    }

    const fallbackTitle = parsed.videoId
      ? `YouTube · ${parsed.videoId}`
      : `YouTube Playlist (${album.tracks.length + 1})`;
    const title = trackTitleDraft.trim().slice(0, 120) || fallbackTitle;

    const nextAlbums = config.albums.map((item) =>
      item.id === album.id
        ? {
            ...item,
            tracks: [
              ...item.tracks,
              {
                id: createLocalId("track"),
                title,
                url: parsed.canonicalUrl,
                ...(parsed.videoId ? { videoId: parsed.videoId } : {}),
                ...(parsed.playlistId ? { playlistId: parsed.playlistId } : {}),
              },
            ],
          }
        : item,
    );

    const saved = await persistConfig(
      { ...config, albums: nextAlbums },
      `Đã thêm "${title}" vào album "${album.name}".`,
    );
    if (saved) {
      setTrackUrlDraft("");
      setTrackTitleDraft("");
    }
  };

  const handleRemoveTrack = async (album: FestiveMusicAlbum, trackId: string) => {
    if (saving) return;
    const nextAlbums = config.albums.map((item) =>
      item.id === album.id
        ? { ...item, tracks: item.tracks.filter((track) => track.id !== trackId) }
        : item,
    );
    const updatedAlbum = nextAlbums.find((item) => item.id === album.id);
    const isNowEmpty = !updatedAlbum || updatedAlbum.tracks.length === 0;
    const nextActive =
      config.activeAlbumId === album.id && isNowEmpty
        ? null
        : config.activeAlbumId;
    const nextTet =
      config.tetAlbumId === album.id && isNowEmpty
        ? null
        : (config.tetAlbumId ?? null);

    await persistConfig(
      { ...config, activeAlbumId: nextActive, tetAlbumId: nextTet, albums: nextAlbums },
      `Đã gỡ bài khỏi album "${album.name}".`,
    );
  };

  const handleMoveTrack = async (
    album: FestiveMusicAlbum,
    index: number,
    direction: -1 | 1,
  ) => {
    const targetIndex = index + direction;
    if (saving || targetIndex < 0 || targetIndex >= album.tracks.length) return;
    const reordered = [...album.tracks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    const nextAlbums = config.albums.map((item) =>
      item.id === album.id ? { ...item, tracks: reordered } : item,
    );
    await persistConfig(
      { ...config, albums: nextAlbums },
      `Đã cập nhật thứ tự phát của album "${album.name}".`,
    );
  };

  const activeAlbum = config.albums.find(
    (album) => album.id === config.activeAlbumId && album.tracks.length > 0,
  );
  const tetDedicatedAlbum = config.albums.find(
    (album) => album.id === config.tetAlbumId && album.tracks.length > 0,
  );
  const selectedAlbum =
    config.albums.find((album) => album.id === selectedAlbumId) ??
    config.albums[0] ??
    null;

  return (
    <div className="app-panel p-4 sm:p-6 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="rounded-lg border border-amber-400/25 bg-amber-400/10 p-2 text-amber-300 shrink-0">
            <ListMusic className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-bold text-white uppercase tracking-wider">
              Chủ Đề Lễ Hội &amp; Album Nhạc YouTube
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Chọn chủ đề toàn trang web (Giáng Sinh / Năm Mới / Tự động theo mùa / Mặc định), tạo nhiều album từ link YouTube và chọn album phát chung cho web.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          {storageSource === "local" && (
            <span className="rounded border border-amber-500/25 bg-amber-500/10 px-2 py-1 text-[10px] font-mono text-amber-300">
              Lưu cục bộ
            </span>
          )}
          <span
            className={`rounded border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
              config.theme === "new-year"
                ? "border-rose-500/35 bg-gradient-to-r from-rose-500/15 to-amber-500/15 text-amber-200"
                : config.theme === "christmas"
                  ? "border-sky-500/30 bg-sky-500/12 text-sky-200"
                  : config.theme === "auto"
                    ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-200"
                    : "border-white/15 bg-white/5 text-slate-400"
            }`}
          >
            {loading
              ? "Đang tải..."
              : config.theme === "new-year"
                ? "Chủ đề: Năm Mới"
                : config.theme === "christmas"
                  ? "Chủ đề: Giáng Sinh"
                  : config.theme === "auto"
                    ? `Tự động (${
                        resolveFestiveTheme("auto") === "christmas"
                          ? "Giáng Sinh"
                          : resolveFestiveTheme("auto") === "new-year"
                            ? "Năm Mới"
                            : "Ngày thường"
                      })`
                    : "Chủ đề: Mặc định"}
          </span>
        </div>
      </div>

      {/* Site-wide festive theme selector */}
      <div className="glass-nested rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            Chủ đề lễ hội hiển thị trên toàn trang web
          </p>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            Áp dụng cho trang đăng nhập, dashboard &amp; /share
          </span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {THEME_OPTIONS.map((option) => {
            const selected = config.theme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                disabled={loading || saving}
                onClick={() => void handleSelectTheme(option.value)}
                className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition cursor-pointer disabled:opacity-50 ${
                  selected && option.value === "new-year"
                    ? "border-amber-400/55 bg-amber-500/15 text-[var(--text-primary)] shadow-[0_0_20px_rgba(245,158,11,0.12)]"
                    : selected && option.value === "christmas"
                      ? "border-sky-400/55 bg-sky-500/15 text-[var(--text-primary)] shadow-[0_0_20px_rgba(56,189,248,0.12)]"
                      : selected && option.value === "auto"
                        ? "border-emerald-400/55 bg-emerald-500/15 text-[var(--text-primary)] shadow-[0_0_20px_rgba(16,185,129,0.12)]"
                        : selected
                          ? "border-[var(--ios-accent)] bg-[var(--glass-nested-hover)] text-[var(--text-primary)]"
                          : "border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                    {option.value === "christmas" ? (
                      <Snowflake className="h-3.5 w-3.5 text-sky-400" />
                    ) : option.value === "new-year" ? (
                      <PartyPopper className="h-3.5 w-3.5 text-amber-400" />
                    ) : option.value === "auto" ? (
                      <CalendarDays className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Moon className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    )}
                    <span>{option.label}</span>
                  </span>
                  {selected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 border-t border-[var(--glass-hairline)] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 min-w-0">
            <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Tự động phát nhạc khi vào web
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                {config.autoPlay
                  ? "Tự phát ngay khi mở web; nếu trình duyệt chặn autoplay, nhạc sẽ tự bật ở lần chạm/bấm đầu tiên."
                  : "Nhạc nền sẽ ở trạng thái tạm dừng cho đến khi người dùng chủ động bấm nút phát."}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading || saving || config.theme === "none"}
            onClick={() => void handleToggleAutoPlay(!config.autoPlay)}
            aria-pressed={config.autoPlay}
            className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
              config.autoPlay
                ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                : "border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)]"
            }`}
          >
            {config.autoPlay ? "Đang bật tự động phát" : "Đang tắt tự động phát"}
          </button>
        </div>
      </div>

      {/* Active playback source selector */}
      <div className="glass-nested rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            Chọn nguồn nhạc đang phát cho web
          </p>
          {saving && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-amber-300">
              <RefreshCw className="h-3 w-3 animate-spin" />
              Đang lưu...
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading || saving}
            onClick={() => void handleSelectActiveAlbum(null)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
              !activeAlbum
                ? "border-sky-400/50 bg-sky-500/15 text-sky-200"
                : "border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Music2 className="h-3.5 w-3.5" />
            <span>
              {config.theme === "new-year"
                ? "Nhạc hộp Năm Mới mặc định"
                : "Nhạc hộp Giáng Sinh mặc định"}
            </span>
            {!activeAlbum && <Check className="h-3.5 w-3.5 text-sky-300" />}
          </button>

          {config.albums.map((album) => {
            const isActive = config.activeAlbumId === album.id && album.tracks.length > 0;
            return (
              <button
                key={album.id}
                type="button"
                disabled={loading || saving}
                onClick={() => {
                  setSelectedAlbumId(album.id);
                  void handleSelectActiveAlbum(album.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                  isActive
                    ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                    : "border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Disc3 className={`h-3.5 w-3.5 ${isActive ? "animate-spin" : ""}`} />
                <span className="max-w-[160px] truncate">{album.name}</span>
                <span className="rounded border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {album.tracks.length}
                </span>
                {isActive && <Check className="h-3.5 w-3.5 text-amber-300" />}
              </button>
            );
          })}
        </div>

        {/* Dedicated playlist override for /tet-2027 */}
        <div className="border-t border-[var(--glass-hairline)] pt-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <PartyPopper className="h-3.5 w-3.5 text-rose-400" />
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Danh sách phát riêng cho trang Tết 2027 (/tet-2027)
              </p>
            </div>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              {tetDedicatedAlbum
                ? `Đang dùng riêng: ${tetDedicatedAlbum.name}`
                : "Đang theo nguồn nhạc chung"}
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Chọn một album riêng cho trang đếm ngược Tết Đinh Mùi 2027 mà không làm thay đổi nhạc nền chung của toàn web.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading || saving}
              onClick={() => void handleSelectTetAlbum(null)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                !tetDedicatedAlbum
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                  : "border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Music2 className="h-3.5 w-3.5" />
              <span>Theo nguồn nhạc chung (tự động)</span>
              {!tetDedicatedAlbum && <Check className="h-3.5 w-3.5 text-emerald-300" />}
            </button>

            {config.albums.map((album) => {
              const isTetActive = config.tetAlbumId === album.id && album.tracks.length > 0;
              return (
                <button
                  key={`tet-${album.id}`}
                  type="button"
                  disabled={loading || saving}
                  onClick={() => {
                    setSelectedAlbumId(album.id);
                    void handleSelectTetAlbum(album.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                    isTetActive
                      ? "border-rose-400/55 bg-rose-500/15 text-rose-200"
                      : "border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <PartyPopper className="h-3.5 w-3.5" />
                  <span className="max-w-[160px] truncate">{album.name}</span>
                  <span className="rounded border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    {album.tracks.length}
                  </span>
                  {isTetActive && <Check className="h-3.5 w-3.5 text-rose-300" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Create new album */}
      <form onSubmit={(event) => void handleCreateAlbum(event)} className="flex flex-col gap-2.5 sm:flex-row">
        <input
          type="text"
          value={newAlbumName}
          onChange={(event) => setNewAlbumName(event.target.value)}
          placeholder="Tên album mới (vd: Nhạc Noel Lo-fi, Acoustic Giáng Sinh...)"
          maxLength={80}
          className="glass-input flex-1 min-w-0 px-3 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={saving || !newAlbumName.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Tạo album mới</span>
        </button>
      </form>

      {/* Album tabs + detail editor */}
      {config.albums.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-1">
              Danh sách album ({config.albums.length})
            </p>
            {config.albums.map((album) => {
              const isSelected = selectedAlbum?.id === album.id;
              const isActive = config.activeAlbumId === album.id && album.tracks.length > 0;
              const isTetActive = config.tetAlbumId === album.id && album.tracks.length > 0;
              return (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => {
                    setSelectedAlbumId(album.id);
                    setEditingAlbumId(null);
                  }}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-xs transition cursor-pointer ${
                    isSelected
                      ? "border-sky-400/50 bg-sky-500/12 text-[var(--text-primary)]"
                      : "border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] text-[var(--text-secondary)] hover:bg-[var(--glass-nested-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{album.name}</span>
                    <span className="mt-0.5 block font-mono text-[10px] text-[var(--text-muted)]">
                      {album.tracks.length} link
                      {isActive ? " · Đang phát" : ""}
                      {isTetActive ? " · Tết 2027" : ""}
                    </span>
                  </span>
                  {(isActive || isTetActive) && (
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        isActive ? "bg-amber-400" : "bg-rose-400"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {selectedAlbum && (
            <div className="glass-nested rounded-xl p-4 space-y-4 min-w-0 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--glass-hairline)] pb-3">
                {editingAlbumId === selectedAlbum.id ? (
                  <div className="flex flex-1 items-center gap-2 min-w-0">
                    <input
                      type="text"
                      value={editingAlbumName}
                      onChange={(event) => setEditingAlbumName(event.target.value)}
                      maxLength={80}
                      className="glass-input flex-1 min-w-0 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={saving || !editingAlbumName.trim()}
                      onClick={() => void handleRenameAlbum(selectedAlbum.id)}
                      className="rounded border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300"
                    >
                      Lưu
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingAlbumId(null)}
                      aria-label="Hủy đổi tên album"
                      className="rounded border border-white/10 p-1.5 text-slate-400 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 min-w-0">
                    <h4 className="text-sm font-bold text-white truncate">
                      {selectedAlbum.name}
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAlbumId(selectedAlbum.id);
                        setEditingAlbumName(selectedAlbum.name);
                      }}
                      aria-label={`Đổi tên album ${selectedAlbum.name}`}
                      className="rounded p-1 text-slate-500 hover:bg-white/10 hover:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={saving || selectedAlbum.tracks.length === 0 || config.activeAlbumId === selectedAlbum.id}
                    onClick={() => void handleSelectActiveAlbum(selectedAlbum.id)}
                    className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                      config.activeAlbumId === selectedAlbum.id && selectedAlbum.tracks.length > 0
                        ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
                        : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                    }`}
                  >
                    {config.activeAlbumId === selectedAlbum.id && selectedAlbum.tracks.length > 0 ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Đang phát cho web</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>Chọn phát cho web</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDeleteAlbum(selectedAlbum)}
                    aria-label={`Xóa album ${selectedAlbum.name}`}
                    className="inline-flex items-center gap-1 rounded border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Xóa</span>
                  </button>
                </div>
              </div>

              {/* Add YouTube link to selected album */}
              <form
                onSubmit={(event) => void handleAddTrack(event, selectedAlbum)}
                className="grid gap-2 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_auto]"
              >
                <input
                  type="url"
                  required
                  value={trackUrlDraft}
                  onChange={(event) => setTrackUrlDraft(event.target.value)}
                  placeholder="Dán link YouTube (watch?v=..., youtu.be/..., playlist?list=...)"
                  className="glass-input w-full min-w-0 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={trackTitleDraft}
                  onChange={(event) => setTrackTitleDraft(event.target.value)}
                  placeholder="Tên bài hát (tùy chọn)"
                  maxLength={120}
                  className="glass-input w-full min-w-0 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={saving || !trackUrlDraft.trim()}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Thêm</span>
                </button>
              </form>

              {/* Track list */}
              {selectedAlbum.tracks.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--glass-hairline)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                  Album này chưa có link YouTube nào. Hãy dán link YouTube ở phía trên để thêm bài hát hoặc playlist.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {selectedAlbum.tracks.map((track, index) => (
                    <div
                      key={track.id}
                      className="flex items-center gap-2.5 rounded-lg border border-[var(--glass-hairline)] bg-[var(--glass-nested-bg)] px-3 py-2"
                    >
                      <span className="w-5 text-center font-mono text-[10px] text-[var(--text-muted)] shrink-0">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {track.title}
                          </p>
                          <span className="rounded border border-[var(--glass-hairline)] bg-[var(--glass-nested-hover)] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[var(--text-muted)] shrink-0">
                            {track.videoId ? "Video" : "Playlist"}
                          </span>
                        </div>
                        <p className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                          {track.url}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={track.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Mở ${track.title} trên YouTube`}
                          className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-sky-300"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          disabled={saving || index === 0}
                          onClick={() => void handleMoveTrack(selectedAlbum, index, -1)}
                          aria-label={`Đưa ${track.title} lên`}
                          className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={saving || index === selectedAlbum.tracks.length - 1}
                          onClick={() => void handleMoveTrack(selectedAlbum, index, 1)}
                          aria-label={`Đưa ${track.title} xuống`}
                          className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleRemoveTrack(selectedAlbum, track.id)}
                          aria-label={`Xóa ${track.title}`}
                          className="rounded p-1.5 text-rose-400/80 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-white/10 px-4 py-5 text-center text-xs text-slate-500">
          Chưa có album YouTube nào. Hãy tạo album đầu tiên ở trên, thêm các link nhạc Giáng Sinh YouTube rồi bấm <strong>Chọn phát cho web</strong>.
        </p>
      )}

      {feedback && (
        <p
          role={feedback.type === "error" ? "alert" : "status"}
          className={`rounded border px-3 py-2 text-xs ${
            feedback.type === "success"
              ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-300"
              : feedback.type === "warning"
                ? "border-amber-500/25 bg-amber-500/10 text-amber-200"
                : "border-rose-500/20 bg-rose-500/5 text-rose-300"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
