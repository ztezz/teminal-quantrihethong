import { LunarCalendar } from "@dqcai/vn-lunar";

export type FestiveTheme = "christmas" | "new-year" | "auto" | "none";
export type ResolvedFestiveTheme = Exclude<FestiveTheme, "auto">;

export interface FestiveMusicTrack {
  id: string;
  title: string;
  url: string;
  videoId?: string;
  playlistId?: string;
}

export interface FestiveMusicAlbum {
  id: string;
  name: string;
  tracks: FestiveMusicTrack[];
  createdAt: string;
}

export interface FestiveMusicConfig {
  theme: FestiveTheme;
  autoPlay: boolean;
  activeAlbumId: string | null;
  tetAlbumId?: string | null;
  albums: FestiveMusicAlbum[];
}

export interface ParsedYouTubeLink {
  videoId?: string;
  playlistId?: string;
  canonicalUrl: string;
  kind: "video" | "playlist";
}

export const MAX_FESTIVE_ALBUMS = 30;
export const MAX_TRACKS_PER_ALBUM = 50;
export const FESTIVE_SERVER_CONFIG_EVENT = "nodeshell:festive-server-config-change";

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{10,64}$/;

export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeLink | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    parsed = new URL(withProtocol);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  let rawVideoId: string | null = null;
  const rawPlaylistId = parsed.searchParams.get("list");

  if (host === "youtu.be" || host === "www.youtu.be") {
    rawVideoId = segments[0] ?? null;
  } else if (segments[0] === "watch" || segments.length === 0) {
    rawVideoId = parsed.searchParams.get("v");
  } else if (
    segments[0] === "embed" ||
    segments[0] === "shorts" ||
    segments[0] === "live" ||
    segments[0] === "v"
  ) {
    if (segments[1] && segments[1] !== "videoseries") {
      rawVideoId = segments[1];
    }
  }

  const videoId =
    rawVideoId && VIDEO_ID_RE.test(rawVideoId) ? rawVideoId : undefined;
  const playlistId =
    rawPlaylistId && PLAYLIST_ID_RE.test(rawPlaylistId)
      ? rawPlaylistId
      : undefined;

  if (!videoId && !playlistId) {
    return null;
  }

  if (videoId && playlistId) {
    return {
      videoId,
      playlistId,
      canonicalUrl: `https://www.youtube.com/watch?v=${videoId}&list=${playlistId}`,
      kind: "video",
    };
  }

  if (videoId) {
    return {
      videoId,
      canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
      kind: "video",
    };
  }

  return {
    playlistId,
    canonicalUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
    kind: "playlist",
  };
}

export function pickRandomTrackIndex(
  total: number,
  excludeIndex?: number,
  randomFn: () => number = Math.random,
): number {
  if (total <= 1) return 0;
  if (
    typeof excludeIndex === "number" &&
    excludeIndex >= 0 &&
    excludeIndex < total
  ) {
    const offset = Math.min(total - 2, Math.floor(randomFn() * (total - 1)));
    return offset >= excludeIndex ? offset + 1 : offset;
  }
  return Math.min(total - 1, Math.floor(randomFn() * total));
}

export function buildYouTubeEmbedUrl(
  track: Pick<FestiveMusicTrack, "videoId" | "playlistId">,
  origin?: string,
  options?: { loopSingle?: boolean },
): string | null {
  const loopSingle = options?.loopSingle ?? true;
  const params = new URLSearchParams({
    enablejsapi: "1",
    autoplay: "1",
    controls: "1",
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
  });

  if (origin && /^https?:\/\//i.test(origin)) {
    params.set("origin", origin);
  }

  if (track.videoId && VIDEO_ID_RE.test(track.videoId)) {
    if (track.playlistId && PLAYLIST_ID_RE.test(track.playlistId)) {
      params.set("list", track.playlistId);
      if (loopSingle) {
        params.set("loop", "1");
      }
    } else if (loopSingle) {
      params.set("loop", "1");
      params.set("playlist", track.videoId);
    }
    return `https://www.youtube.com/embed/${track.videoId}?${params.toString()}`;
  }

  if (track.playlistId && PLAYLIST_ID_RE.test(track.playlistId)) {
    params.set("listType", "playlist");
    params.set("list", track.playlistId);
    if (loopSingle) {
      params.set("loop", "1");
    }
    return `https://www.youtube.com/embed/videoseries?${params.toString()}`;
  }

  return null;
}

function sanitizeId(value: unknown, fallbackPrefix: string, index: number): string {
  if (typeof value === "string") {
    const cleaned = value.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
    if (cleaned.length >= 2) return cleaned;
  }
  return `${fallbackPrefix}-${index + 1}`;
}

const VALID_THEMES = new Set<FestiveTheme>(["christmas", "new-year", "auto", "none"]);

const vnDatePartsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function resolveFestiveTheme(
  theme: FestiveTheme,
  now: Date = new Date(),
): ResolvedFestiveTheme {
  if (theme !== "auto") {
    return theme;
  }

  const parts = vnDatePartsFormatter.formatToParts(now);
  const readPart = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  const solarDay = readPart("day");
  const solarMonth = readPart("month");
  const solarYear = readPart("year");

  // Christmas season: Solar Dec 1 - Dec 26
  if (solarMonth === 12 && solarDay >= 1 && solarDay <= 26) {
    return "christmas";
  }

  // Solar New Year window: Dec 27 - Jan 5
  if ((solarMonth === 12 && solarDay >= 27) || (solarMonth === 1 && solarDay <= 5)) {
    return "new-year";
  }

  // Lunar Tet window (Vietnam GMT+7): Lunar month 12 (from 20th) through month 1 (up to 15th)
  if (solarYear > 1900 && solarMonth >= 1 && solarMonth <= 12 && solarDay >= 1) {
    try {
      const lunar = LunarCalendar.fromSolar(solarDay, solarMonth, solarYear).lunarDate;
      if (
        (lunar.month === 12 && lunar.day >= 20) ||
        (lunar.month === 1 && !lunar.leap && lunar.day <= 15)
      ) {
        return "new-year";
      }
    } catch {
      // Fallback safely if date is outside calendar table
    }
  }

  return "none";
}

export function normalizeFestiveTheme(
  value: unknown,
  fallback: FestiveTheme = "christmas",
): FestiveTheme {
  return VALID_THEMES.has(value as FestiveTheme)
    ? (value as FestiveTheme)
    : fallback;
}

export function normalizeFestiveMusicConfig(input: unknown): FestiveMusicConfig {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      theme: "christmas",
      autoPlay: true,
      activeAlbumId: null,
      tetAlbumId: null,
      albums: [],
    };
  }

  const record = input as Record<string, unknown>;
  const theme = normalizeFestiveTheme(record.theme, "christmas");
  const autoPlay = typeof record.autoPlay === "boolean" ? record.autoPlay : true;
  const rawAlbums = Array.isArray(record.albums) ? record.albums : [];
  const albums: FestiveMusicAlbum[] = [];
  const seenAlbumIds = new Set<string>();

  for (let i = 0; i < rawAlbums.length && albums.length < MAX_FESTIVE_ALBUMS; i += 1) {
    const rawAlbum = rawAlbums[i];
    if (!rawAlbum || typeof rawAlbum !== "object" || Array.isArray(rawAlbum)) {
      continue;
    }
    const albumObj = rawAlbum as Record<string, unknown>;
    const name = typeof albumObj.name === "string" ? albumObj.name.trim().slice(0, 80) : "";
    if (!name) continue;

    let id = sanitizeId(albumObj.id, "album", i);
    while (seenAlbumIds.has(id)) {
      id = `${id}-${albums.length + 1}`;
    }
    seenAlbumIds.add(id);

    const rawTracks = Array.isArray(albumObj.tracks) ? albumObj.tracks : [];
    const tracks: FestiveMusicTrack[] = [];
    const seenTrackIds = new Set<string>();

    for (let j = 0; j < rawTracks.length && tracks.length < MAX_TRACKS_PER_ALBUM; j += 1) {
      const rawTrack = rawTracks[j];
      if (!rawTrack || typeof rawTrack !== "object" || Array.isArray(rawTrack)) {
        continue;
      }
      const trackObj = rawTrack as Record<string, unknown>;
      const rawUrl = typeof trackObj.url === "string" ? trackObj.url : "";
      const parsed = parseYouTubeUrl(rawUrl);
      if (!parsed) continue;

      let trackId = sanitizeId(trackObj.id, "track", j);
      while (seenTrackIds.has(trackId)) {
        trackId = `${trackId}-${tracks.length + 1}`;
      }
      seenTrackIds.add(trackId);

      const defaultTitle = parsed.videoId
        ? `YouTube · ${parsed.videoId}`
        : `YouTube Playlist`;
      const rawTitle =
        typeof trackObj.title === "string" ? trackObj.title.trim().slice(0, 120) : "";

      tracks.push({
        id: trackId,
        title: rawTitle || defaultTitle,
        url: parsed.canonicalUrl,
        ...(parsed.videoId ? { videoId: parsed.videoId } : {}),
        ...(parsed.playlistId ? { playlistId: parsed.playlistId } : {}),
      });
    }

    const createdAt =
      typeof albumObj.createdAt === "string" && !Number.isNaN(Date.parse(albumObj.createdAt))
        ? albumObj.createdAt
        : new Date().toISOString();

    albums.push({
      id,
      name,
      tracks,
      createdAt,
    });
  }

  const requestedActive =
    typeof record.activeAlbumId === "string" && seenAlbumIds.has(record.activeAlbumId)
      ? record.activeAlbumId
      : null;

  const requestedTetAlbum =
    typeof record.tetAlbumId === "string" && seenAlbumIds.has(record.tetAlbumId)
      ? record.tetAlbumId
      : null;

  return {
    theme,
    autoPlay,
    activeAlbumId: requestedActive,
    tetAlbumId: requestedTetAlbum,
    albums,
  };
}

export function getActiveFestiveAlbum(
  config: FestiveMusicConfig | null | undefined,
): FestiveMusicAlbum | null {
  if (!config || !config.activeAlbumId) return null;
  const album = config.albums.find((item) => item.id === config.activeAlbumId);
  if (!album || album.tracks.length === 0) return null;
  return album;
}

export function getTetFestiveAlbum(
  config: FestiveMusicConfig | null | undefined,
): FestiveMusicAlbum | null {
  if (!config || !config.tetAlbumId) return null;
  const album = config.albums.find((item) => item.id === config.tetAlbumId);
  if (!album || album.tracks.length === 0) return null;
  return album;
}

export function getPlayableFestiveAlbums(
  config: FestiveMusicConfig | null | undefined,
): FestiveMusicAlbum[] {
  if (!config || !Array.isArray(config.albums)) return [];
  return config.albums.filter((album) => album.tracks.length > 0);
}

const TET_ALBUM_NAME_RE = /t[eế]t|xu[aâ]n|n[aă]m\s*m[oớ]i|new\s*year|2027/i;

/**
 * Resolves which Settings album should power the Tet 2027 playlist:
 * - `preferredAlbumId === null`: explicitly use built-in fallback tracks
 * - `preferredAlbumId` string: use that playable album if it still exists
 * - `preferredAlbumId === undefined`: prefer the dedicated Tet 2027 album configured in Settings,
 *   then the site-wide active album, then a Tet/Spring-named playable album, otherwise the first playable album.
 */
export function resolveTetPlaylistAlbum(
  config: FestiveMusicConfig | null | undefined,
  preferredAlbumId?: string | null,
): FestiveMusicAlbum | null {
  const playableAlbums = getPlayableFestiveAlbums(config);
  if (playableAlbums.length === 0) return null;

  if (preferredAlbumId === null) {
    return null;
  }

  if (typeof preferredAlbumId === "string") {
    const chosen = playableAlbums.find((album) => album.id === preferredAlbumId);
    if (chosen) return chosen;
  }

  const dedicatedTet = getTetFestiveAlbum(config);
  if (dedicatedTet) return dedicatedTet;

  const active = getActiveFestiveAlbum(config);
  if (active) return active;

  const tetAlbum = playableAlbums.find((album) =>
    TET_ALBUM_NAME_RE.test(album.name),
  );
  return tetAlbum ?? playableAlbums[0] ?? null;
}
