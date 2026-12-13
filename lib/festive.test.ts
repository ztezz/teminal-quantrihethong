import assert from "node:assert/strict";
import test from "node:test";
import {
  CHRISTMAS_TRACKS,
  getChristmasTrack,
  getNextTrackId,
  getPrevTrackId,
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
  normalizeFestiveMusicConfig,
  parseYouTubeUrl,
} from "./festive-music";

test("provides valid Christmas tracks with playable beats and cycling navigation", () => {
  assert.equal(CHRISTMAS_TRACKS.length, 4);
  for (const track of CHRISTMAS_TRACKS) {
    assert.ok(track.title.length > 0);
    assert.ok(track.bpm >= 60 && track.bpm <= 180);
    assert.ok(track.events.length > 20);
    for (const event of track.events) {
      assert.ok(event.beats > 0);
    }
  }

  assert.equal(getChristmasTrack("silent-night").title, "Silent Night");
  assert.equal(getNextTrackId("jingle-bells"), "silent-night");
  assert.equal(getNextTrackId("deck-the-halls"), "jingle-bells");
  assert.equal(getPrevTrackId("jingle-bells"), "deck-the-halls");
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

test("normalizes festive albums, builds safe embed URLs, and resolves active album", () => {
  const normalized = normalizeFestiveMusicConfig({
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
  assert.ok(embed?.includes("origin=https%3A%2F%2Fnodeshell.example"));

  assert.equal(
    getActiveFestiveAlbum({ ...normalized, activeAlbumId: "album-empty" }),
    null,
  );
});
