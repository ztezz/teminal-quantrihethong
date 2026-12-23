import assert from "node:assert/strict";
import test from "node:test";
import {
  CHRISTMAS_TRACKS,
  getChristmasTrack,
  getNextTrackId,
  getPrevTrackId,
  getRandomTrackId,
  getTracksForTheme,
} from "./client/christmas-audio";
import {
  DEFAULT_FESTIVE_PREFERENCES,
  getFestivePreferences,
  getServerFestivePreferences,
  saveFestivePreferences,
} from "./client/festive-preferences";
import {
  buildYouTubeEmbedUrl,
  getActiveFestiveAlbum,
  getPlayableFestiveAlbums,
  normalizeFestiveMusicConfig,
  normalizeFestiveTheme,
  parseYouTubeUrl,
  pickRandomTrackIndex,
  resolveFestiveTheme,
  resolveTetPlaylistAlbum,
} from "./festive-music";

test("provides valid Christmas and New Year tracks with playable beats and cycling navigation", () => {
  assert.equal(CHRISTMAS_TRACKS.length, 6);
  assert.equal(getTracksForTheme("christmas").length, 4);
  assert.equal(getTracksForTheme("new-year").length, 2);

  for (const track of CHRISTMAS_TRACKS) {
    assert.ok(track.title.length > 0);
    assert.ok(track.bpm >= 60 && track.bpm <= 180);
    assert.ok(track.events.length > 20);
    for (const event of track.events) {
      assert.ok(event.beats > 0);
    }
  }

  assert.equal(getChristmasTrack("silent-night").title, "Silent Night");
  assert.equal(getChristmasTrack("auld-lang-syne").title, "Auld Lang Syne");
  assert.equal(getNextTrackId("jingle-bells", "christmas"), "silent-night");
  assert.equal(getNextTrackId("deck-the-halls", "christmas"), "jingle-bells");
  assert.equal(getPrevTrackId("jingle-bells", "christmas"), "deck-the-halls");
  assert.equal(getNextTrackId("auld-lang-syne", "new-year"), "spring-blossom");
  assert.equal(getNextTrackId("spring-blossom", "new-year"), "auld-lang-syne");
});

test("returns stable default preferences on server and clamps invalid values", () => {
  const serverPrefs = getServerFestivePreferences();
  assert.equal(serverPrefs, DEFAULT_FESTIVE_PREFERENCES);
  assert.equal(getFestivePreferences(), DEFAULT_FESTIVE_PREFERENCES);

  const clampedHigh = saveFestivePreferences({ volume: 2.5, snowIntensity: "heavy" });
  assert.equal(clampedHigh.volume, 1);
  assert.equal(clampedHigh.snowIntensity, "heavy");

  const clampedLow = saveFestivePreferences({ volume: -0.4, musicEnabled: false });
  assert.equal(clampedLow.volume, 0);
  assert.equal(clampedLow.musicEnabled, false);
});

test("parses YouTube video, short, music, and playlist URLs and rejects invalid hosts", () => {
  assert.deepEqual(parseYouTubeUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), {
    videoId: "dQw4w9WgXcQ",
    canonicalUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    kind: "video",
  });

  assert.deepEqual(parseYouTubeUrl("https://youtu.be/dQw4w9WgXcQ?t=12"), {
    videoId: "dQw4w9WgXcQ",
    canonicalUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    kind: "video",
  });

  assert.deepEqual(
    parseYouTubeUrl("https://www.youtube.com/playlist?list=PL1234567890abcdef"),
    {
      playlistId: "PL1234567890abcdef",
      canonicalUrl: "https://www.youtube.com/playlist?list=PL1234567890abcdef",
      kind: "playlist",
    },
  );

  assert.deepEqual(
    parseYouTubeUrl("https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1234567890abcdef"),
    {
      videoId: "dQw4w9WgXcQ",
      playlistId: "PL1234567890abcdef",
      canonicalUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1234567890abcdef",
      kind: "video",
    },
  );

  assert.equal(parseYouTubeUrl("https://evil.example.com/watch?v=dQw4w9WgXcQ"), null);
  assert.equal(parseYouTubeUrl("javascript:alert(1)"), null);
  assert.equal(parseYouTubeUrl("https://www.youtube.com/watch?v=short"), null);
});

test("normalizes festive theme, albums, builds safe embed URLs, and resolves active album", () => {
  assert.equal(normalizeFestiveTheme("new-year"), "new-year");
  assert.equal(normalizeFestiveTheme("auto"), "auto");
  assert.equal(normalizeFestiveTheme("none"), "none");
  assert.equal(normalizeFestiveTheme("invalid"), "christmas");

  // Auto-seasonal resolution using Vietnam GMT+7 solar & lunar dates
  assert.equal(resolveFestiveTheme("auto", new Date("2026-12-14T08:00:00+07:00")), "christmas");
  assert.equal(resolveFestiveTheme("auto", new Date("2026-12-30T10:00:00+07:00")), "new-year");
  assert.equal(resolveFestiveTheme("auto", new Date("2026-01-02T10:00:00+07:00")), "new-year");
  assert.equal(resolveFestiveTheme("auto", new Date("2026-02-17T10:00:00+07:00")), "new-year");
  assert.equal(resolveFestiveTheme("auto", new Date("2026-07-15T10:00:00+07:00")), "none");
  assert.equal(resolveFestiveTheme("christmas", new Date("2026-07-15T10:00:00+07:00")), "christmas");

  const normalized = normalizeFestiveMusicConfig({
    theme: "new-year",
    autoPlay: false,
    activeAlbumId: "album-noel",
    albums: [
      {
        id: "album-noel",
        name: "  Nhạc Noel Lo-fi  ",
        tracks: [
          {
            id: "t1",
            title: "Last Christmas",
            url: "https://youtu.be/dQw4w9WgXcQ",
          },
          {
            id: "bad",
            title: "Invalid",
            url: "https://example.com/not-youtube",
          },
        ],
      },
      {
        id: "album-empty",
        name: "Empty Album",
        tracks: [],
      },
    ],
  });

  assert.equal(normalized.theme, "new-year");
  assert.equal(normalized.autoPlay, false);
  assert.equal(normalizeFestiveMusicConfig({ albums: [] }).autoPlay, true);
  assert.equal(normalized.albums.length, 2);
  assert.equal(normalized.albums[0].name, "Nhạc Noel Lo-fi");
  assert.equal(normalized.albums[0].tracks.length, 1);
  assert.equal(normalized.activeAlbumId, "album-noel");

  const active = getActiveFestiveAlbum(normalized);
  assert.ok(active);
  assert.equal(active.id, "album-noel");

  const embed = buildYouTubeEmbedUrl(active.tracks[0], "https://nodeshell.example");
  assert.ok(embed?.startsWith("https://www.youtube.com/embed/dQw4w9WgXcQ?"));
  assert.ok(embed?.includes("enablejsapi=1"));
  assert.ok(embed?.includes("loop=1"));
  assert.ok(embed?.includes("origin=https%3A%2F%2Fnodeshell.example"));

  const multiTrackEmbed = buildYouTubeEmbedUrl(
    active.tracks[0],
    "https://nodeshell.example",
    { loopSingle: false },
  );
  assert.ok(multiTrackEmbed?.startsWith("https://www.youtube.com/embed/dQw4w9WgXcQ?"));
  assert.ok(!multiTrackEmbed?.includes("loop=1"));
  assert.ok(!multiTrackEmbed?.includes("playlist=dQw4w9WgXcQ"));

  assert.equal(pickRandomTrackIndex(1, 0), 0);
  assert.notEqual(pickRandomTrackIndex(4, 1, () => 0.35), 1);
  assert.notEqual(
    getRandomTrackId("jingle-bells", "christmas", () => 0),
    "jingle-bells",
  );
  assert.equal(DEFAULT_FESTIVE_PREFERENCES.shuffleEnabled, true);
  assert.equal(saveFestivePreferences({ shuffleEnabled: false }).shuffleEnabled, false);

  assert.equal(
    getActiveFestiveAlbum({ ...normalized, activeAlbumId: "album-empty" }),
    null,
  );
});

test("resolves playable Settings albums for Tet 2027 playlist with sensible priority", () => {
  const multiConfig = normalizeFestiveMusicConfig({
    theme: "new-year",
    autoPlay: true,
    activeAlbumId: "album-noel",
    albums: [
      {
        id: "album-empty",
        name: "Album Rỗng",
        tracks: [],
      },
      {
        id: "album-noel",
        name: "Nhạc Noel",
        tracks: [
          { id: "n1", title: "Last Christmas", url: "https://youtu.be/dQw4w9WgXcQ" },
        ],
      },
      {
        id: "album-tet",
        name: "Nhạc Tết Đinh Mùi 2027",
        tracks: [
          { id: "t1", title: "Ngày Tết Quê Em", url: "https://youtu.be/dQw4w9WgXcQ" },
          { id: "t2", title: "Đón Xuân", url: "https://youtu.be/oHg5SJYRHA0" },
        ],
      },
    ],
  });

  assert.deepEqual(
    getPlayableFestiveAlbums(multiConfig).map((album) => album.id),
    ["album-noel", "album-tet"],
  );

  // Default follows activeAlbumId from Settings when tetAlbumId is unset
  assert.equal(resolveTetPlaylistAlbum(multiConfig)?.id, "album-noel");

  // Dedicated tetAlbumId takes precedence over site-wide activeAlbumId
  const dedicatedTetConfig = normalizeFestiveMusicConfig({
    ...multiConfig,
    tetAlbumId: "album-tet",
  });
  assert.equal(dedicatedTetConfig.tetAlbumId, "album-tet");
  assert.equal(resolveTetPlaylistAlbum(dedicatedTetConfig)?.id, "album-tet");

  // Explicit preferred album ID still overrides dedicated tetAlbumId
  assert.equal(resolveTetPlaylistAlbum(dedicatedTetConfig, "album-noel")?.id, "album-noel");

  // Explicit null requests built-in fallback
  assert.equal(resolveTetPlaylistAlbum(multiConfig, null), null);
  assert.equal(resolveTetPlaylistAlbum(dedicatedTetConfig, null), null);

  // Invalid or empty tetAlbumId falls back cleanly
  assert.equal(
    normalizeFestiveMusicConfig({ ...multiConfig, tetAlbumId: "missing" }).tetAlbumId,
    null,
  );
  assert.equal(
    resolveTetPlaylistAlbum({ ...multiConfig, tetAlbumId: "album-empty" })?.id,
    "album-noel",
  );

  // When activeAlbumId is null in Settings, prefers Tet/Spring album, else first playable
  const noActiveConfig = { ...multiConfig, activeAlbumId: null };
  assert.equal(resolveTetPlaylistAlbum(noActiveConfig)?.id, "album-tet");

  const nonTetOnlyConfig = normalizeFestiveMusicConfig({
    theme: "christmas",
    activeAlbumId: null,
    albums: [
      {
        id: "album-chill",
        name: "Lo-fi Chill",
        tracks: [{ id: "c1", title: "Chill 1", url: "https://youtu.be/dQw4w9WgXcQ" }],
      },
    ],
  });
  assert.equal(resolveTetPlaylistAlbum(nonTetOnlyConfig)?.id, "album-chill");

  // No playable albums returns null (fallback to built-in)
  assert.equal(
    resolveTetPlaylistAlbum(normalizeFestiveMusicConfig({ albums: [] })),
    null,
  );
});
