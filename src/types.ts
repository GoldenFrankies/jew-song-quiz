export interface Song {
  id: string;
  title: string;
  cleanTitle: string;
  artist: string;
  album: string;
  artworkUrl: string;
  previewUrl: string;
  releaseYear: number | null;
  genre: string;
}

export interface AutocompleteItem {
  id: string;
  title: string;
  cleanTitle: string;
  artist: string;
  releaseYear?: number | null;
}

export interface CategoryMeta {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  color: string;
  artistCount: number;
}

export interface RoomPlayer {
  id: string;
  name: string;
  avatar: string;
  score: number;
  streak: number;
  isHost: boolean;
  answeredThisRound: boolean;
  roundPoints: number;
  skippedThisRound: boolean;
}

export interface RoomSettings {
  category: string;
  artists: string[];
  era: string;
  rounds: number;
  roundDurationSec: number;
  accelerateOnFirstCorrect: boolean;
}

export interface RoomState {
  code: string;
  hostId: string;
  status: 'lobby' | 'loading' | 'playing' | 'reveal' | 'finished';
  settings: RoomSettings;
  currentRound: number;
  totalRounds: number;
  roundEndsAt: number | null;
  players: RoomPlayer[];
}

export type GameMode = 'classic' | 'rush60' | 'daily' | 'flash01';
