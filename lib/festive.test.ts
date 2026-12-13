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
