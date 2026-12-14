import type { FestiveTrackId } from "./festive-preferences";
import { resolveFestiveTheme, type FestiveTheme } from "@/lib/festive-music";

interface MelodyEvent {
  /** Scientific pitch like "E5", "F#4", or null for rest */
  note: string | null;
  /** Duration in quarter-note beats */
  beats: number;
  /** Optional harmony chord notes triggered at this beat */
  chord?: string[];
  /** Optional warm bass note triggered at this beat */
  bass?: string;
}

export interface ChristmasTrack {
  id: FestiveTrackId;
  title: string;
  subtitle: string;
  theme: "christmas" | "new-year";
  bpm: number;
  events: MelodyEvent[];
}

export const CHRISTMAS_TRACKS: ChristmasTrack[] = [
  {
    id: "jingle-bells",
    title: "Jingle Bells",
    subtitle: "Chuông Ngân Vang",
    theme: "christmas",
    bpm: 118,
    events: [
      // Chorus
      { note: "E5", beats: 1, chord: ["E4", "G4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "E5", beats: 2, chord: ["C4", "G4"] },

      { note: "E5", beats: 1, chord: ["E4", "G4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "E5", beats: 2, chord: ["C4", "G4"] },

      { note: "E5", beats: 1, chord: ["E4", "G4"], bass: "C3" },
      { note: "G5", beats: 1 },
      { note: "C5", beats: 1.5, chord: ["E4", "G4"] },
      { note: "D5", beats: 0.5 },

      { note: "E5", beats: 4, chord: ["C4", "E4", "G4"], bass: "C3" },

      { note: "F5", beats: 1, chord: ["F4", "A4"], bass: "F3" },
      { note: "F5", beats: 1 },
      { note: "F5", beats: 1.5, chord: ["C4", "A4"] },
      { note: "F5", beats: 0.5 },

      { note: "F5", beats: 1, chord: ["E4", "G4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "E5", beats: 1, chord: ["C4", "G4"] },
      { note: "E5", beats: 0.5 },
      { note: "E5", beats: 0.5 },

      { note: "E5", beats: 1, chord: ["F#4", "A4"], bass: "D3" },
      { note: "D5", beats: 1 },
      { note: "D5", beats: 1, chord: ["D4", "A4"] },
      { note: "E5", beats: 1 },

      { note: "D5", beats: 2, chord: ["F4", "B4"], bass: "G2" },
      { note: "G5", beats: 2, chord: ["D4", "B4"] },

      { note: "E5", beats: 1, chord: ["E4", "G4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "E5", beats: 2, chord: ["C4", "G4"] },

      { note: "E5", beats: 1, chord: ["E4", "G4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "E5", beats: 2, chord: ["C4", "G4"] },

      { note: "E5", beats: 1, chord: ["E4", "G4"], bass: "C3" },
      { note: "G5", beats: 1 },
      { note: "C5", beats: 1.5, chord: ["E4", "G4"] },
      { note: "D5", beats: 0.5 },

      { note: "E5", beats: 4, chord: ["C4", "E4", "G4"], bass: "C3" },

      { note: "F5", beats: 1, chord: ["F4", "A4"], bass: "F3" },
      { note: "F5", beats: 1 },
      { note: "F5", beats: 1.5, chord: ["C4", "A4"] },
      { note: "F5", beats: 0.5 },

      { note: "F5", beats: 1, chord: ["E4", "G4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "E5", beats: 1, chord: ["C4", "G4"] },
      { note: "E5", beats: 0.5 },
      { note: "E5", beats: 0.5 },

      { note: "G5", beats: 1, chord: ["D4", "F4", "B4"], bass: "G2" },
      { note: "G5", beats: 1 },
      { note: "F5", beats: 1 },
      { note: "D5", beats: 1 },

      { note: "C5", beats: 4, chord: ["C4", "E4", "G4"], bass: "C3" },

      // Verse ("Dashing through the snow...")
      { note: "G4", beats: 1, chord: ["C4", "E4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "D5", beats: 1 },
      { note: "C5", beats: 1 },

      { note: "G4", beats: 3, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "G4", beats: 0.5 },
      { note: "G4", beats: 0.5 },

      { note: "G4", beats: 1, chord: ["C4", "E4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "D5", beats: 1 },
      { note: "C5", beats: 1 },

      { note: "A4", beats: 4, chord: ["C4", "F4", "A4"], bass: "F3" },

      { note: "A4", beats: 1, chord: ["D4", "F4"], bass: "D3" },
      { note: "F5", beats: 1 },
      { note: "E5", beats: 1 },
      { note: "D5", beats: 1 },

      { note: "B4", beats: 4, chord: ["D4", "G4", "B4"], bass: "G2" },

      { note: "G5", beats: 1, chord: ["D4", "F4", "B4"], bass: "G2" },
      { note: "G5", beats: 1 },
      { note: "F5", beats: 1 },
      { note: "D5", beats: 1 },

      { note: "E5", beats: 4, chord: ["C4", "E4", "G4"], bass: "C3" },

      { note: "G4", beats: 1, chord: ["C4", "E4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "D5", beats: 1 },
      { note: "C5", beats: 1 },

      { note: "G4", beats: 4, chord: ["C4", "E4", "G4"], bass: "C3" },

      { note: "G4", beats: 1, chord: ["C4", "E4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "D5", beats: 1 },
      { note: "C5", beats: 1 },

      { note: "A4", beats: 3, chord: ["C4", "F4", "A4"], bass: "F3" },
      { note: "A4", beats: 1 },

      { note: "A4", beats: 1, chord: ["D4", "F4"], bass: "D3" },
      { note: "F5", beats: 1 },
      { note: "E5", beats: 1 },
      { note: "D5", beats: 1 },

      { note: "G5", beats: 1, chord: ["D4", "F4", "B4"], bass: "G2" },
      { note: "G5", beats: 1 },
      { note: "G5", beats: 1 },
      { note: "G5", beats: 1 },

      { note: "A5", beats: 1, chord: ["D4", "F4", "B4"], bass: "G2" },
      { note: "G5", beats: 1 },
      { note: "F5", beats: 1 },
      { note: "D5", beats: 1 },

      { note: "C5", beats: 3, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: null, beats: 1 },
    ],
  },
  {
    id: "silent-night",
    title: "Silent Night",
    subtitle: "Đêm Thánh Vô Cùng",
    theme: "christmas",
    bpm: 84,
    events: [
      { note: "G4", beats: 1.5, chord: ["C4", "E4"], bass: "C3" },
      { note: "A4", beats: 0.5 },
      { note: "G4", beats: 1 },

      { note: "E4", beats: 3, chord: ["C4", "G4"], bass: "C3" },

      { note: "G4", beats: 1.5, chord: ["C4", "E4"], bass: "C3" },
      { note: "A4", beats: 0.5 },
      { note: "G4", beats: 1 },

      { note: "E4", beats: 3, chord: ["C4", "G4"], bass: "C3" },

      { note: "D5", beats: 2, chord: ["F4", "B4"], bass: "G2" },
      { note: "D5", beats: 1 },

      { note: "B4", beats: 3, chord: ["D4", "G4"], bass: "G2" },

      { note: "C5", beats: 2, chord: ["E4", "G4"], bass: "C3" },
      { note: "C5", beats: 1 },

      { note: "G4", beats: 3, chord: ["C4", "E4"], bass: "C3" },

      { note: "A4", beats: 2, chord: ["C4", "F4"], bass: "F3" },
      { note: "A4", beats: 1 },

      { note: "C5", beats: 1.5, chord: ["F4", "A4"], bass: "F3" },
      { note: "B4", beats: 0.5 },
      { note: "A4", beats: 1 },

      { note: "G4", beats: 1.5, chord: ["C4", "E4"], bass: "C3" },
      { note: "A4", beats: 0.5 },
      { note: "G4", beats: 1 },

      { note: "E4", beats: 3, chord: ["C4", "G4"], bass: "C3" },

      { note: "A4", beats: 2, chord: ["C4", "F4"], bass: "F3" },
      { note: "A4", beats: 1 },

      { note: "C5", beats: 1.5, chord: ["F4", "A4"], bass: "F3" },
      { note: "B4", beats: 0.5 },
      { note: "A4", beats: 1 },

      { note: "G4", beats: 1.5, chord: ["C4", "E4"], bass: "C3" },
      { note: "A4", beats: 0.5 },
      { note: "G4", beats: 1 },

      { note: "E4", beats: 3, chord: ["C4", "G4"], bass: "C3" },

      { note: "D5", beats: 2, chord: ["F4", "B4"], bass: "G2" },
      { note: "D5", beats: 1 },

      { note: "F5", beats: 1.5, chord: ["F4", "B4"], bass: "G2" },
      { note: "D5", beats: 0.5 },
      { note: "B4", beats: 1 },

      { note: "C5", beats: 3, chord: ["E4", "G4"], bass: "C3" },
      { note: "E5", beats: 3, chord: ["G4", "C5"], bass: "E3" },

      { note: "C5", beats: 1.5, chord: ["E4", "G4"], bass: "G2" },
      { note: "G4", beats: 0.5 },
      { note: "E4", beats: 1 },

      { note: "G4", beats: 1.5, chord: ["D4", "F4"], bass: "G2" },
      { note: "F4", beats: 0.5 },
      { note: "D4", beats: 1 },

      { note: "C4", beats: 3, chord: ["E4", "G4", "C5"], bass: "C3" },
      { note: null, beats: 3 },
    ],
  },
  {
    id: "merry-christmas",
    title: "We Wish You a Merry Christmas",
    subtitle: "Chúc Mừng Giáng Sinh",
    theme: "christmas",
    bpm: 128,
    events: [
      { note: "D4", beats: 1 },

      { note: "G4", beats: 1, chord: ["B3", "D4"], bass: "G2" },
      { note: "G4", beats: 0.5 },
      { note: "A4", beats: 0.5 },
      { note: "G4", beats: 0.5 },
      { note: "F#4", beats: 0.5 },

      { note: "E4", beats: 1, chord: ["C4", "G4"], bass: "C3" },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 1 },

      { note: "A4", beats: 1, chord: ["C#4", "G4"], bass: "A2" },
      { note: "A4", beats: 0.5 },
      { note: "B4", beats: 0.5 },
      { note: "A4", beats: 0.5 },
      { note: "G4", beats: 0.5 },

      { note: "F#4", beats: 1, chord: ["A3", "D4"], bass: "D3" },
      { note: "D4", beats: 1 },
      { note: "D4", beats: 1 },

      { note: "B4", beats: 1, chord: ["D#4", "A4"], bass: "B2" },
      { note: "B4", beats: 0.5 },
      { note: "C5", beats: 0.5 },
      { note: "B4", beats: 0.5 },
      { note: "A4", beats: 0.5 },

      { note: "G4", beats: 1, chord: ["B3", "E4"], bass: "E3" },
      { note: "E4", beats: 1 },
      { note: "D4", beats: 0.5 },
      { note: "D4", beats: 0.5 },

      { note: "E4", beats: 1, chord: ["C4", "G4"], bass: "C3" },
      { note: "A4", beats: 1, chord: ["C4", "F#4"], bass: "D3" },
      { note: "F#4", beats: 1 },

      { note: "G4", beats: 2, chord: ["B3", "D4", "G4"], bass: "G2" },
      { note: "D4", beats: 1 },

      // "Good tidings we bring..."
      { note: "G4", beats: 1, chord: ["B3", "D4"], bass: "G2" },
      { note: "G4", beats: 1 },
      { note: "G4", beats: 1 },

      { note: "F#4", beats: 2, chord: ["A3", "D4"], bass: "D3" },
      { note: "F#4", beats: 1 },

      { note: "G4", beats: 1, chord: ["B3", "E4"], bass: "E3" },
      { note: "F#4", beats: 1 },
      { note: "E4", beats: 1 },

      { note: "D4", beats: 2, chord: ["A3", "F#4"], bass: "D3" },
      { note: "A4", beats: 1 },

      { note: "B4", beats: 1, chord: ["D4", "G4"], bass: "G2" },
      { note: "A4", beats: 1 },
      { note: "G4", beats: 1 },

      { note: "D5", beats: 1, chord: ["F#4", "A4"], bass: "D3" },
      { note: "D4", beats: 1 },
      { note: "D4", beats: 0.5 },
      { note: "D4", beats: 0.5 },

      { note: "E4", beats: 1, chord: ["C4", "G4"], bass: "C3" },
      { note: "A4", beats: 1, chord: ["C4", "F#4"], bass: "D3" },
      { note: "F#4", beats: 1 },

      { note: "G4", beats: 3, chord: ["B3", "D4", "G4"], bass: "G2" },
      { note: null, beats: 1 },
    ],
  },
  {
    id: "deck-the-halls",
    title: "Deck the Halls",
    subtitle: "Trang Hoàng Đón Noel",
    theme: "christmas",
    bpm: 114,
    events: [
      { note: "G5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "F5", beats: 0.5 },
      { note: "E5", beats: 1 },
      { note: "D5", beats: 1 },

      { note: "C5", beats: 1, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "D5", beats: 1 },
      { note: "E5", beats: 1 },
      { note: "C5", beats: 1 },

      { note: "D5", beats: 0.5, chord: ["D4", "F4", "B4"], bass: "G2" },
      { note: "E5", beats: 0.5 },
      { note: "F5", beats: 0.5 },
      { note: "D5", beats: 0.5 },
      { note: "E5", beats: 1.5, chord: ["C4", "G4"], bass: "C3" },
      { note: "D5", beats: 0.5 },

      { note: "C5", beats: 1, chord: ["D4", "F4", "B4"], bass: "G2" },
      { note: "B4", beats: 1 },
      { note: "C5", beats: 2, chord: ["C4", "E4", "G4"], bass: "C3" },

      { note: "G5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "F5", beats: 0.5 },
      { note: "E5", beats: 1 },
      { note: "D5", beats: 1 },

      { note: "C5", beats: 1, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "D5", beats: 1 },
      { note: "E5", beats: 1 },
      { note: "C5", beats: 1 },

      { note: "D5", beats: 0.5, chord: ["D4", "F4", "B4"], bass: "G2" },
      { note: "E5", beats: 0.5 },
      { note: "F5", beats: 0.5 },
      { note: "D5", beats: 0.5 },
      { note: "E5", beats: 1.5, chord: ["C4", "G4"], bass: "C3" },
      { note: "D5", beats: 0.5 },

      { note: "C5", beats: 1, chord: ["D4", "F4", "B4"], bass: "G2" },
      { note: "B4", beats: 1 },
      { note: "C5", beats: 2, chord: ["C4", "E4", "G4"], bass: "C3" },

      // Bridge
      { note: "D5", beats: 1.5, chord: ["D4", "G4", "B4"], bass: "G2" },
      { note: "E5", beats: 0.5 },
      { note: "F5", beats: 1 },
      { note: "D5", beats: 1 },

      { note: "E5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "F5", beats: 0.5 },
      { note: "G5", beats: 1 },
      { note: "D5", beats: 1 },

      { note: "E5", beats: 0.5, chord: ["D4", "F#4", "A4"], bass: "D3" },
      { note: "F#5", beats: 0.5 },
      { note: "G5", beats: 1 },
      { note: "A5", beats: 0.5 },
      { note: "B5", beats: 0.5 },
      { note: "C6", beats: 1 },

      { note: "B5", beats: 1, chord: ["D4", "F#4", "A4"], bass: "D3" },
      { note: "A5", beats: 1 },
      { note: "G5", beats: 2, chord: ["D4", "G4", "B4"], bass: "G2" },

      // Finale
      { note: "G5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "F5", beats: 0.5 },
      { note: "E5", beats: 1 },
      { note: "D5", beats: 1 },

      { note: "C5", beats: 1, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "D5", beats: 1 },
      { note: "E5", beats: 1 },
      { note: "C5", beats: 1 },

      { note: "A5", beats: 0.5, chord: ["C4", "F4", "A4"], bass: "F3" },
      { note: "A5", beats: 0.5 },
      { note: "A5", beats: 0.5 },
      { note: "A5", beats: 0.5 },
      { note: "G5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "F5", beats: 0.5 },

      { note: "E5", beats: 1, chord: ["D4", "F4", "B4"], bass: "G2" },
      { note: "D5", beats: 1 },
      { note: "C5", beats: 2.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: null, beats: 1.5 },
    ],
  },
  {
    id: "auld-lang-syne",
    title: "Auld Lang Syne",
    subtitle: "Khúc Hát Giao Thừa",
    theme: "new-year",
    bpm: 92,
    events: [
      { note: "G4", beats: 1 },

      { note: "C5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "C5", beats: 0.5 },
      { note: "C5", beats: 1 },
      { note: "E5", beats: 1 },

      { note: "D5", beats: 1.5, chord: ["B3", "F4", "G4"], bass: "G2" },
      { note: "C5", beats: 0.5 },
      { note: "D5", beats: 1 },
      { note: "E5", beats: 0.5 },
      { note: "D5", beats: 0.5 },

      { note: "C5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "C5", beats: 0.5 },
      { note: "E5", beats: 1, chord: ["C4", "E4", "A4"], bass: "A2" },
      { note: "G5", beats: 1 },

      { note: "A5", beats: 3, chord: ["C4", "F4", "A4"], bass: "F3" },
      { note: "A5", beats: 1 },

      { note: "G5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "E5", beats: 0.5 },
      { note: "E5", beats: 1 },
      { note: "C5", beats: 1 },

      { note: "D5", beats: 1.5, chord: ["B3", "F4", "G4"], bass: "G2" },
      { note: "C5", beats: 0.5 },
      { note: "D5", beats: 1 },
      { note: "E5", beats: 0.5 },
      { note: "D5", beats: 0.5 },

      { note: "C5", beats: 1.5, chord: ["C4", "E4", "A4"], bass: "A2" },
      { note: "A4", beats: 0.5 },
      { note: "A4", beats: 1, chord: ["C4", "F4", "A4"], bass: "F3" },
      { note: "G4", beats: 1, chord: ["B3", "D4", "G4"], bass: "G2" },

      { note: "C5", beats: 3, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "A5", beats: 1 },

      // Chorus
      { note: "G5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "E5", beats: 0.5 },
      { note: "E5", beats: 1 },
      { note: "C5", beats: 1 },

      { note: "D5", beats: 1.5, chord: ["B3", "F4", "G4"], bass: "G2" },
      { note: "C5", beats: 0.5 },
      { note: "D5", beats: 1 },
      { note: "A5", beats: 1 },

      { note: "G5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "E5", beats: 0.5 },
      { note: "E5", beats: 1 },
      { note: "G5", beats: 1 },

      { note: "A5", beats: 3, chord: ["C4", "F4", "A4"], bass: "F3" },
      { note: "C6", beats: 1 },

      { note: "G5", beats: 1.5, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "E5", beats: 0.5 },
      { note: "E5", beats: 1 },
      { note: "C5", beats: 1 },

      { note: "D5", beats: 1.5, chord: ["B3", "F4", "G4"], bass: "G2" },
      { note: "C5", beats: 0.5 },
      { note: "D5", beats: 1 },
      { note: "E5", beats: 0.5 },
      { note: "D5", beats: 0.5 },

      { note: "C5", beats: 1.5, chord: ["C4", "E4", "A4"], bass: "A2" },
      { note: "A4", beats: 0.5 },
      { note: "A4", beats: 1, chord: ["C4", "F4", "A4"], bass: "F3" },
      { note: "G4", beats: 1, chord: ["B3", "D4", "G4"], bass: "G2" },

      { note: "C5", beats: 3, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: null, beats: 1 },
    ],
  },
  {
    id: "spring-blossom",
    title: "Spring Blossom",
    subtitle: "Chào Xuân Năm Mới",
    theme: "new-year",
    bpm: 112,
    events: [
      { note: "E5", beats: 1, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "G5", beats: 1 },
      { note: "A5", beats: 1 },
      { note: "G5", beats: 1 },

      { note: "E5", beats: 1.5, chord: ["C4", "E4", "A4"], bass: "A2" },
      { note: "D5", beats: 0.5 },
      { note: "C5", beats: 2 },

      { note: "D5", beats: 1, chord: ["D4", "F4", "A4"], bass: "D3" },
      { note: "E5", beats: 1 },
      { note: "G5", beats: 1.5, chord: ["B3", "D4", "G4"], bass: "G2" },
      { note: "E5", beats: 0.5 },

      { note: "D5", beats: 3, chord: ["B3", "D4", "G4"], bass: "G2" },
      { note: null, beats: 1 },

      { note: "E5", beats: 1, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "G5", beats: 1 },
      { note: "C6", beats: 1.5, chord: ["C4", "F4", "A4"], bass: "F3" },
      { note: "A5", beats: 0.5 },

      { note: "G5", beats: 1, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "E5", beats: 1 },
      { note: "D5", beats: 1, chord: ["B3", "D4", "G4"], bass: "G2" },
      { note: "E5", beats: 1 },

      { note: "G5", beats: 1, chord: ["C4", "E4", "A4"], bass: "A2" },
      { note: "E5", beats: 0.5 },
      { note: "D5", beats: 0.5 },
      { note: "C5", beats: 2, chord: ["C4", "E4", "G4"], bass: "C3" },

      { note: "D5", beats: 1, chord: ["D4", "F4", "A4"], bass: "F3" },
      { note: "E5", beats: 1 },
      { note: "G5", beats: 1, chord: ["B3", "D4", "G4"], bass: "G2" },
      { note: "A5", beats: 1 },

      { note: "C6", beats: 2, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "A5", beats: 1, chord: ["C4", "F4", "A4"], bass: "F3" },
      { note: "G5", beats: 1 },

      { note: "E5", beats: 1, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: "D5", beats: 1, chord: ["B3", "D4", "G4"], bass: "G2" },
      { note: "C5", beats: 3, chord: ["C4", "E4", "G4"], bass: "C3" },
      { note: null, beats: 1 },
    ],
  },
];

const SEMITONE_MAP: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
};

function noteToFreq(note: string): number {
  const match = /^([A-G][#b]?)(-?\d)$/.exec(note);
  if (!match) return 440;
  const semitone = SEMITONE_MAP[match[1]] ?? 0;
  const octave = Number.parseInt(match[2], 10);
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function getTracksForTheme(
  theme: FestiveTheme = "christmas",
): ChristmasTrack[] {
  const resolved = resolveFestiveTheme(theme);
  if (resolved === "new-year") {
    return CHRISTMAS_TRACKS.filter((track) => track.theme === "new-year");
  }
  return CHRISTMAS_TRACKS.filter((track) => track.theme === "christmas");
}

export function getChristmasTrack(trackId: FestiveTrackId): ChristmasTrack {
  return (
    CHRISTMAS_TRACKS.find((track) => track.id === trackId) ?? CHRISTMAS_TRACKS[0]
  );
}

export function getNextTrackId(
  currentId: FestiveTrackId,
  theme?: FestiveTheme,
): FestiveTrackId {
  const pool = theme ? getTracksForTheme(theme) : CHRISTMAS_TRACKS;
  const index = pool.findIndex((track) => track.id === currentId);
  const nextIndex = index >= 0 ? (index + 1) % pool.length : 0;
  return pool[nextIndex].id;
}

export function getPrevTrackId(
  currentId: FestiveTrackId,
  theme?: FestiveTheme,
): FestiveTrackId {
  const pool = theme ? getTracksForTheme(theme) : CHRISTMAS_TRACKS;
  const index = pool.findIndex((track) => track.id === currentId);
  const prevIndex =
    index >= 0 ? (index - 1 + pool.length) % pool.length : 0;
  return pool[prevIndex].id;
}

export function getRandomTrackId(
  excludeId?: FestiveTrackId,
  theme?: FestiveTheme,
  randomFn: () => number = Math.random,
): FestiveTrackId {
  const pool = theme ? getTracksForTheme(theme) : CHRISTMAS_TRACKS;
  if (pool.length <= 1) {
    return pool[0].id;
  }
  const candidates = excludeId
    ? pool.filter((track) => track.id !== excludeId)
    : pool;
  const list = candidates.length > 0 ? candidates : pool;
  const idx = Math.min(list.length - 1, Math.floor(randomFn() * list.length));
  return list[idx].id;
}

type AudioContextConstructor = typeof AudioContext;

function resolveAudioContext(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as Window &
    typeof globalThis & {
      webkitAudioContext?: AudioContextConstructor;
    };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Polyphonic Web Audio API Christmas music box + warm holiday pad engine.
 * Works 100% offline with zero external media dependencies.
 */
export class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private schedulerId: number | null = null;
  private theme: FestiveTheme = "christmas";
  private trackId: FestiveTrackId = "jingle-bells";
  private shuffle = true;
  private volume = 0.36;
  private isPlaying = false;
  private eventIndex = 0;
  private nextNoteTime = 0;
  private onTrackEnd?: (nextTrackId: FestiveTrackId) => void;

  constructor(onTrackEnd?: (nextTrackId: FestiveTrackId) => void) {
    this.onTrackEnd = onTrackEnd;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx = resolveAudioContext();
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.01;
      compressor.release.value = 0.2;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;

      const dryBus = ctx.createGain();
      dryBus.gain.value = 0.82;

      // Subtle warm hall echo for cozy music-box atmosphere
      const delayLeft = ctx.createDelay(1.0);
      delayLeft.delayTime.value = 0.27;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = "lowpass";
      delayFilter.frequency.value = 2400;
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.24;
      const wetBus = ctx.createGain();
      wetBus.gain.value = 0.34;

      dryBus.connect(compressor);
      wetBus.connect(delayLeft);
      delayLeft.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayLeft);
      delayFilter.connect(compressor);

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.dryBus = dryBus;
      this.wetBus = wetBus;
      return ctx;
    } catch {
      return null;
    }
  }

  public getIsRunning(): boolean {
    return this.isPlaying && this.ctx?.state === "running";
  }

  public setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.ctx && this.masterGain && this.isPlaying) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(
        Math.max(0.0001, this.volume * 0.65),
        now,
        0.06,
      );
    }
  }

  public setTheme(theme: FestiveTheme): void {
    this.theme = theme;
  }

  public setShuffle(enabled: boolean): void {
    this.shuffle = enabled;
  }

  public setTrack(trackId: FestiveTrackId, restart = true): void {
    const changed = this.trackId !== trackId;
    this.trackId = trackId;
    if (changed || restart) {
      this.eventIndex = 0;
      if (this.ctx && this.isPlaying) {
        this.nextNoteTime = this.ctx.currentTime + 0.08;
      }
    }
  }

  /**
   * Attempts to start or resume audio playback.
   * Returns true if AudioContext is running, false if blocked by browser autoplay policy.
   */
  public async start(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    const state: AudioContextState = ctx.state;
    if (state !== "running") {
      return false;
    }

    const wasPlaying = this.isPlaying;
    this.isPlaying = true;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(
      Math.max(0.0001, this.volume * 0.65),
      now,
      0.18,
    );

    if (!wasPlaying) {
      this.nextNoteTime = now + 0.1;
      this.startScheduler();
    }
    return true;
  }

  public pause(): void {
    this.isPlaying = false;
    this.stopScheduler();
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
  }

  public dispose(): void {
    this.stopScheduler();
    this.isPlaying = false;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.dryBus = null;
      this.wetBus = null;
    }
  }

  private startScheduler(): void {
    this.stopScheduler();
    if (typeof window === "undefined") return;
    this.schedulerId = window.setInterval(() => this.scheduleAhead(), 60);
    this.scheduleAhead();
  }

  private stopScheduler(): void {
    if (this.schedulerId !== null && typeof window !== "undefined") {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleAhead(): void {
    if (!this.isPlaying || !this.ctx || this.ctx.state !== "running") return;

    const track = getChristmasTrack(this.trackId);
    const secondsPerBeat = 60 / track.bpm;
    const lookaheadSec = 0.22;

    // Catch up cleanly if tab was backgrounded
    if (this.nextNoteTime < this.ctx.currentTime - 0.15) {
      this.nextNoteTime = this.ctx.currentTime + 0.06;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookaheadSec) {
      const event = track.events[this.eventIndex];
      if (!event) {
        const nextId = this.shuffle
          ? getRandomTrackId(this.trackId, this.theme)
          : getNextTrackId(this.trackId, this.theme);
        this.trackId = nextId;
        this.eventIndex = 0;
        this.nextNoteTime += 0.65;
        this.onTrackEnd?.(nextId);
        return;
      }

      const durationSec = event.beats * secondsPerBeat;
      if (event.note) {
        this.playCelestaNote(
          noteToFreq(event.note),
          this.nextNoteTime,
          Math.max(0.28, durationSec * 1.15),
        );
      }
      if (event.chord && event.chord.length > 0) {
        this.playWarmChord(
          event.chord.map(noteToFreq),
          this.nextNoteTime,
          Math.max(0.55, durationSec * 1.85),
        );
      }
      if (event.bass) {
        this.playBassNote(
          noteToFreq(event.bass),
          this.nextNoteTime,
          Math.max(0.5, durationSec * 1.75),
        );
      }

      this.nextNoteTime += durationSec;
      this.eventIndex += 1;
    }
  }

  /**
   * Bright, delicate celesta / music-box tone with gentle bell overtone.
   */
  private playCelestaNote(freq: number, startTime: number, duration: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return;
    const ctx = this.ctx;

    const oscFundamental = ctx.createOscillator();
    oscFundamental.type = "sine";
    oscFundamental.frequency.setValueAtTime(freq, startTime);

    const oscOvertone = ctx.createOscillator();
    oscOvertone.type = "triangle";
    oscOvertone.frequency.setValueAtTime(freq * 2, startTime);

    const oscShimmer = ctx.createOscillator();
    oscShimmer.type = "sine";
    oscShimmer.frequency.setValueAtTime(freq * 4, startTime);

    const fundamentalGain = ctx.createGain();
    const overtoneGain = ctx.createGain();
    const shimmerGain = ctx.createGain();

    const releaseTime = Math.min(1.6, Math.max(0.45, duration));

    fundamentalGain.gain.setValueAtTime(0.0001, startTime);
    fundamentalGain.gain.linearRampToValueAtTime(0.26, startTime + 0.012);
    fundamentalGain.gain.exponentialRampToValueAtTime(
      0.0008,
      startTime + releaseTime,
    );

    overtoneGain.gain.setValueAtTime(0.0001, startTime);
    overtoneGain.gain.linearRampToValueAtTime(0.075, startTime + 0.008);
    overtoneGain.gain.exponentialRampToValueAtTime(
      0.0005,
      startTime + releaseTime * 0.58,
    );

    shimmerGain.gain.setValueAtTime(0.0001, startTime);
    shimmerGain.gain.linearRampToValueAtTime(0.022, startTime + 0.005);
    shimmerGain.gain.exponentialRampToValueAtTime(
      0.0003,
      startTime + Math.min(0.22, releaseTime * 0.25),
    );

    oscFundamental.connect(fundamentalGain);
    oscOvertone.connect(overtoneGain);
    oscShimmer.connect(shimmerGain);

    fundamentalGain.connect(this.dryBus);
    fundamentalGain.connect(this.wetBus);
    overtoneGain.connect(this.dryBus);
    overtoneGain.connect(this.wetBus);
    shimmerGain.connect(this.wetBus);

    const stopAt = startTime + releaseTime + 0.05;
    oscFundamental.start(startTime);
    oscOvertone.start(startTime);
    oscShimmer.start(startTime);
    oscFundamental.stop(stopAt);
    oscOvertone.stop(stopAt);
    oscShimmer.stop(stopAt);
  }

  /**
   * Soft, lowpass-filtered holiday pad chord.
   */
  private playWarmChord(freqs: number[], startTime: number, duration: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return;
    const ctx = this.ctx;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1150, startTime);

    const chordGain = ctx.createGain();
    const peak = 0.095 / Math.max(1, Math.sqrt(freqs.length));
    const release = Math.min(2.2, Math.max(0.7, duration));

    chordGain.gain.setValueAtTime(0.0001, startTime);
    chordGain.gain.linearRampToValueAtTime(peak, startTime + 0.09);
    chordGain.gain.exponentialRampToValueAtTime(0.0006, startTime + release);

    filter.connect(chordGain);
    chordGain.connect(this.dryBus);
    chordGain.connect(this.wetBus);

    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, startTime);
      osc.connect(filter);
      osc.start(startTime);
      osc.stop(startTime + release + 0.05);
    }
  }

  /**
   * Warm rounded bass tone supporting the chord root.
   */
  private playBassNote(freq: number, startTime: number, duration: number): void {
    if (!this.ctx || !this.dryBus) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, startTime);

    const gain = ctx.createGain();
    const release = Math.min(1.9, Math.max(0.55, duration));

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.14, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0006, startTime + release);

    osc.connect(gain);
    gain.connect(this.dryBus);

    osc.start(startTime);
    osc.stop(startTime + release + 0.05);
  }
}
