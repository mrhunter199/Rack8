export type BallType = 'solids' | 'stripes';

export type Timeframe = 'today' | 'week' | 'all';

export type Language = 'de' | 'en';

export type ThemeMode = 'dark' | 'light';

export type StorageBackend = 'firebase' | 'local';

export type SyncStatus = 'synced' | 'pending' | 'offline' | 'local_demo';

export interface RoomInfo {
  code: string;
  pin?: string;
  createdAtMs: number;
  updatedAtMs: number;
  ownerUid?: string;
}

export interface RecentRoom {
  code: string;
  hasPin: boolean;
  lastVisitedMs: number;
  backend: StorageBackend;
}

export interface Player {
  playerId: string;
  roomId: string;
  name: string;
  avatar?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface MatchRecord {
  matchId: string;
  roomId: string;
  winnerId: string;
  loserId: string;
  winnerBallType: BallType;
  loserBallsLeft: number; // 0..7
  isEightBallFoul: boolean;
  playedAt: number; // epoch ms
  createdAtMs: number;
  updatedAtMs: number;
  isDeleted?: boolean;
  hasPendingWrites?: boolean;
}

export interface ComputedMatch extends MatchRecord {
  eloDelta: number;
  winnerEloBefore: number;
  winnerEloAfter: number;
  loserEloBefore: number;
  loserEloAfter: number;
  loserBallType: BallType;
}

export interface HeadToHeadStat {
  opponentId: string;
  wins: number;
  losses: number;
  games: number;
  winRate: number; // 0..100
}

export type PlayerBadgeId =
  | 'solids_king'
  | 'stripes_king'
  | 'lucky_charm'
  | 'table_cleaner'
  | 'hot_streak';

export interface PlayerStats {
  playerId: string;
  name: string;
  avatar?: string;
  elo: number;
  eloDeltaNet: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  winRate: number; // 0..100
  solidsWins: number;
  solidsGames: number;
  solidsWinRate: number | null;
  stripesWins: number;
  stripesGames: number;
  stripesWinRate: number | null;
  avgBallsLeftOnLoss: number | null;
  foulWins: number;
  dominantWins: number;
  currentStreak: number; // positive for wins, negative for losses
  headToHead: HeadToHeadStat[];
  nemesis: HeadToHeadStat | null;
  favoriteVictim: HeadToHeadStat | null;
  badges: PlayerBadgeId[];
}

export interface RoomSummaryStats {
  totalMatches: number;
  solidsWins: number;
  stripesWins: number;
  solidsWinPct: number; // 0..100
  stripesWinPct: number; // 0..100
  avgLoserBallsLeft: number | null;
  foulWins: number;
  foulWinPct: number; // 0..100
}

export interface GlobalStats {
  totalMatches: number;
  solidsWins: number;
  stripesWins: number;
  updatedAtMs?: number;
}

export interface RoomAnalytics {
  leaderboard: PlayerStats[];
  statsByPlayerId: Record<string, PlayerStats>;
  computedMatches: ComputedMatch[]; // reverse-chronological (newest first)
  totalMatches: number;
  summary: RoomSummaryStats;
}

export interface RoomExportPayload {
  version: 1;
  exportedAt: string;
  roomCode: string;
  players: Array<{
    playerId: string;
    name: string;
    avatar?: string;
    createdAtMs?: number;
  }>;
  matches: Array<{
    matchId: string;
    winnerId: string;
    loserId: string;
    winnerBallType: BallType;
    loserBallsLeft: number;
    isEightBallFoul: boolean;
    playedAt: number;
  }>;
}

export interface MatchFormValues {
  winnerId: string;
  loserId: string;
  winnerBallType: BallType | null;
  loserBallsLeft: number;
  isEightBallFoul: boolean;
  playedAt: number;
}

export interface LastSavedMatchFeedback {
  matchId: string;
  winnerId: string;
  loserId: string;
  winnerName: string;
  loserName: string;
  eloDelta: number;
  winnerBallType: BallType;
  isEightBallFoul: boolean;
}
