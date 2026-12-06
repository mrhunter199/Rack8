import type {
  BallType,
  ComputedMatch,
  HeadToHeadStat,
  MatchRecord,
  Player,
  PlayerBadgeId,
  PlayerStats,
  RoomAnalytics,
  RoomExportPayload,
  RoomSummaryStats,
  Timeframe,
} from '../types';

export const BASE_ELO = 1000;
export const K_FACTOR = 32;
export const MIN_H2H_MATCHES = 3;
export const MAX_PLAYER_NAME_LENGTH = 32;
export const MAX_AVATAR_LENGTH = 8;
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMPORT_PLAYERS = 150;
export const MAX_IMPORT_MATCHES = 500;

const CONTROL_AND_BIDI_TEST_REGEX = /[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/;
const CONTROL_AND_BIDI_REPLACE_REGEX = /[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;
const RESERVED_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const STABLE_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export const CURATED_AVATARS = [
  '🎱',
  '🦊',
  '🔥',
  '⚡',
  '🦈',
  '🎯',
  '👑',
  '😎',
  '🦁',
  '🍀',
] as const;

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9-]{2,24}$/.test(code);
}

export function isValidPin(pin: string): boolean {
  return /^[0-9]{4}$/.test(pin);
}

export function isValidStableId(id: string): boolean {
  return (
    typeof id === 'string' &&
    STABLE_ID_REGEX.test(id) &&
    !RESERVED_OBJECT_KEYS.has(id)
  );
}

export function sanitizePlayerName(raw: string): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.replace(CONTROL_AND_BIDI_REPLACE_REGEX, '').trim();
  return cleaned.slice(0, MAX_PLAYER_NAME_LENGTH);
}

export function isValidPlayerName(name: string): boolean {
  if (typeof name !== 'string') return false;
  if (CONTROL_AND_BIDI_TEST_REGEX.test(name)) return false;
  const trimmed = name.trim();
  return trimmed.length >= 1 && trimmed.length <= MAX_PLAYER_NAME_LENGTH;
}

export function normalizeAvatar(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.replace(CONTROL_AND_BIDI_REPLACE_REGEX, '').trim();
  if (!trimmed) return '';
  // Cap safely within MAX_AVATAR_LENGTH UTF-16 code units without splitting surrogate pairs
  let out = '';
  for (const ch of Array.from(trimmed)) {
    if (out.length + ch.length > MAX_AVATAR_LENGTH) break;
    out += ch;
  }
  return out;
}

export function isValidAvatar(avatar: string): boolean {
  return (
    typeof avatar === 'string' &&
    !CONTROL_AND_BIDI_TEST_REGEX.test(avatar) &&
    avatar.length <= MAX_AVATAR_LENGTH
  );
}

export function getPlayerInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return Array.from(parts[0])[0]?.toUpperCase() || '?';
  }
  const first = Array.from(parts[0])[0] || '';
  const second = Array.from(parts[parts.length - 1])[0] || '';
  return `${first}${second}`.toUpperCase();
}

export function getOppositeBallType(ballType: BallType): BallType {
  return ballType === 'solids' ? 'stripes' : 'solids';
}

export function generateStableId(prefix: 'p' | 'm'): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${ts}_${rand}`;
}

/**
 * Calculates the Elo delta awarded to the winner (and subtracted from the loser).
 * - Standard Elo formula with K = 32
 * - Dominant win bonus for 5+ remaining balls on the loser's side (when not an 8-ball foul):
 *     5 balls: +15%, 6 balls: +22%, 7 balls: +30%
 * - Lucky 8-ball foul win: halved points (0.5x), no dominance bonus
 * - Minimum change of 1 point so every match moves the needle
 */
export function calculateMatchEloDelta(
  winnerElo: number,
  loserElo: number,
  loserBallsLeft: number,
  isEightBallFoul: boolean
): number {
  const clampedBalls = Math.max(0, Math.min(7, Math.round(loserBallsLeft)));
  const expectedWinner = 1 / (1 + Math.pow(10, (loserElo - winnerElo) / 400));
  let delta = K_FACTOR * (1 - expectedWinner);

  if (isEightBallFoul) {
    delta *= 0.5;
  } else if (clampedBalls >= 5) {
    const bonusMultiplier =
      clampedBalls === 5 ? 1.15 : clampedBalls === 6 ? 1.22 : 1.3;
    delta *= bonusMultiplier;
  }

  return Math.max(1, Math.round(delta));
}

export function getTimeframeStartMs(timeframe: Timeframe, nowMs = Date.now()): number | null {
  if (timeframe === 'all') return null;
  if (timeframe === 'week') {
    return nowMs - 7 * 24 * 60 * 60 * 1000;
  }
  const d = new Date(nowMs);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function filterMatchesByTimeframe(
  matches: MatchRecord[],
  timeframe: Timeframe,
  nowMs = Date.now()
): MatchRecord[] {
  const active = matches.filter((m) => !m.isDeleted);
  const startMs = getTimeframeStartMs(timeframe, nowMs);
  if (startMs === null) return active;
  return active.filter((m) => m.playedAt >= startMs);
}

interface InternalPlayerAcc {
  playerId: string;
  name: string;
  avatar?: string;
  elo: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  solidsWins: number;
  solidsGames: number;
  stripesWins: number;
  stripesGames: number;
  lossBallsSum: number;
  foulWins: number;
  dominantWins: number;
  currentStreak: number;
  h2h: Record<string, { wins: number; losses: number }>;
}

function createAccumulator(playerId: string, name: string, avatar?: string): InternalPlayerAcc {
  const cleanAvatar = normalizeAvatar(avatar);
  return {
    playerId,
    name,
    ...(cleanAvatar ? { avatar: cleanAvatar } : {}),
    elo: BASE_ELO,
    matchesPlayed: 0,
    wins: 0,
    losses: 0,
    solidsWins: 0,
    solidsGames: 0,
    stripesWins: 0,
    stripesGames: 0,
    lossBallsSum: 0,
    foulWins: 0,
    dominantWins: 0,
    currentStreak: 0,
    h2h: Object.create(null) as Record<string, { wins: number; losses: number }>,
  };
}

export function computeRoomAnalytics(
  players: Player[],
  matches: MatchRecord[],
  timeframe: Timeframe,
  nowMs = Date.now()
): RoomAnalytics {
  const accMap = new Map<string, InternalPlayerAcc>();

  for (const p of players) {
    accMap.set(p.playerId, createAccumulator(p.playerId, p.name, p.avatar));
  }

  const filtered = filterMatchesByTimeframe(matches, timeframe, nowMs);

  // Strict chronological order for deterministic Elo replay
  const chronological = [...filtered].sort((a, b) => {
    if (a.playedAt !== b.playedAt) return a.playedAt - b.playedAt;
    if (a.createdAtMs !== b.createdAtMs) return a.createdAtMs - b.createdAtMs;
    return a.matchId.localeCompare(b.matchId);
  });

  const computedChronological: ComputedMatch[] = [];

  for (const m of chronological) {
    if (m.winnerId === m.loserId) continue;

    let winner = accMap.get(m.winnerId);
    if (!winner) {
      winner = createAccumulator(m.winnerId, m.winnerId);
      accMap.set(m.winnerId, winner);
    }

    let loser = accMap.get(m.loserId);
    if (!loser) {
      loser = createAccumulator(m.loserId, m.loserId);
      accMap.set(m.loserId, loser);
    }

    const winnerEloBefore = winner.elo;
    const loserEloBefore = loser.elo;
    const eloDelta = calculateMatchEloDelta(
      winnerEloBefore,
      loserEloBefore,
      m.loserBallsLeft,
      m.isEightBallFoul
    );

    winner.elo += eloDelta;
    loser.elo -= eloDelta;

    const loserBallType = getOppositeBallType(m.winnerBallType);

    winner.matchesPlayed += 1;
    winner.wins += 1;
    winner.currentStreak = winner.currentStreak > 0 ? winner.currentStreak + 1 : 1;

    loser.matchesPlayed += 1;
    loser.losses += 1;
    loser.lossBallsSum += Math.max(0, Math.min(7, m.loserBallsLeft));
    loser.currentStreak = loser.currentStreak < 0 ? loser.currentStreak - 1 : -1;

    if (m.winnerBallType === 'solids') {
      winner.solidsGames += 1;
      winner.solidsWins += 1;
      loser.stripesGames += 1;
    } else {
      winner.stripesGames += 1;
      winner.stripesWins += 1;
      loser.solidsGames += 1;
    }

    if (m.isEightBallFoul) {
      winner.foulWins += 1;
    } else if (m.loserBallsLeft >= 5) {
      winner.dominantWins += 1;
    }

    if (!winner.h2h[loser.playerId]) {
      winner.h2h[loser.playerId] = { wins: 0, losses: 0 };
    }
    winner.h2h[loser.playerId].wins += 1;

    if (!loser.h2h[winner.playerId]) {
      loser.h2h[winner.playerId] = { wins: 0, losses: 0 };
    }
    loser.h2h[winner.playerId].losses += 1;

    computedChronological.push({
      ...m,
      eloDelta,
      winnerEloBefore,
      winnerEloAfter: winner.elo,
      loserEloBefore,
      loserEloAfter: loser.elo,
      loserBallType,
    });
  }

  const statsByPlayerId: Record<string, PlayerStats> = Object.create(null);
  const leaderboard: PlayerStats[] = [];

  for (const acc of accMap.values()) {
    const winRate =
      acc.matchesPlayed > 0 ? Math.round((acc.wins / acc.matchesPlayed) * 100) : 0;
    const solidsWinRate =
      acc.solidsGames > 0 ? Math.round((acc.solidsWins / acc.solidsGames) * 100) : null;
    const stripesWinRate =
      acc.stripesGames > 0 ? Math.round((acc.stripesWins / acc.stripesGames) * 100) : null;
    const avgBallsLeftOnLoss =
      acc.losses > 0 ? Math.round((acc.lossBallsSum / acc.losses) * 10) / 10 : null;

    const headToHead: HeadToHeadStat[] = Object.entries(acc.h2h)
      .map(([opponentId, rec]) => {
        const games = rec.wins + rec.losses;
        return {
          opponentId,
          wins: rec.wins,
          losses: rec.losses,
          games,
          winRate: games > 0 ? Math.round((rec.wins / games) * 100) : 0,
        };
      })
      .sort((a, b) => b.games - a.games || b.winRate - a.winRate);

    const eligibleH2H = headToHead.filter((h) => h.games >= MIN_H2H_MATCHES);

    let nemesis: HeadToHeadStat | null = null;
    let favoriteVictim: HeadToHeadStat | null = null;

    if (eligibleH2H.length === 1) {
      const single = eligibleH2H[0];
      if (single.winRate < 50) {
        nemesis = single;
      } else if (single.winRate > 50) {
        favoriteVictim = single;
      } else {
        // Exactly 50% with only one rival — neither nemesis nor victim yet
        nemesis = null;
        favoriteVictim = null;
      }
    } else if (eligibleH2H.length >= 2) {
      const sortedLow = [...eligibleH2H].sort(
        (a, b) => a.winRate - b.winRate || b.losses - a.losses || b.games - a.games
      );
      const sortedHigh = [...eligibleH2H].sort(
        (a, b) => b.winRate - a.winRate || b.wins - a.wins || b.games - a.games
      );
      nemesis = sortedLow[0];
      favoriteVictim =
        sortedHigh.find((h) => h.opponentId !== nemesis!.opponentId) ?? sortedHigh[0];
    }

    const badges: PlayerBadgeId[] = [];
    if (
      acc.solidsGames >= 3 &&
      solidsWinRate !== null &&
      solidsWinRate >= 65 &&
      (stripesWinRate === null || solidsWinRate >= stripesWinRate)
    ) {
      badges.push('solids_king');
    }
    if (
      acc.stripesGames >= 3 &&
      stripesWinRate !== null &&
      stripesWinRate >= 65 &&
      (solidsWinRate === null || stripesWinRate > solidsWinRate)
    ) {
      badges.push('stripes_king');
    }
    if (acc.foulWins >= 2 || (acc.wins >= 2 && acc.foulWins / acc.wins >= 0.35)) {
      badges.push('lucky_charm');
    }
    if (acc.dominantWins >= 2) {
      badges.push('table_cleaner');
    }
    if (acc.currentStreak >= 3) {
      badges.push('hot_streak');
    }

    const stat: PlayerStats = {
      playerId: acc.playerId,
      name: acc.name,
      ...(acc.avatar ? { avatar: acc.avatar } : {}),
      elo: acc.elo,
      eloDeltaNet: acc.elo - BASE_ELO,
      matchesPlayed: acc.matchesPlayed,
      wins: acc.wins,
      losses: acc.losses,
      winRate,
      solidsWins: acc.solidsWins,
      solidsGames: acc.solidsGames,
      solidsWinRate,
      stripesWins: acc.stripesWins,
      stripesGames: acc.stripesGames,
      stripesWinRate,
      avgBallsLeftOnLoss,
      foulWins: acc.foulWins,
      dominantWins: acc.dominantWins,
      currentStreak: acc.currentStreak,
      headToHead,
      nemesis,
      favoriteVictim,
      badges,
    };

    statsByPlayerId[stat.playerId] = stat;
    leaderboard.push(stat);
  }

  // Players with matches in this timeframe rank above inactive players (unless all inactive)
  leaderboard.sort((a, b) => {
    const aActive = a.matchesPlayed > 0 ? 1 : 0;
    const bActive = b.matchesPlayed > 0 ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    if (b.elo !== a.elo) return b.elo - a.elo;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return a.name.localeCompare(b.name);
  });

  const totalMatches = computedChronological.length;
  let solidsWins = 0;
  let stripesWins = 0;
  let totalLoserBallsLeft = 0;
  let foulWins = 0;

  for (const m of computedChronological) {
    if (m.winnerBallType === 'solids') solidsWins += 1;
    else stripesWins += 1;
    totalLoserBallsLeft += m.loserBallsLeft;
    if (m.isEightBallFoul) foulWins += 1;
  }

  const solidsWinPct = totalMatches > 0 ? Math.round((solidsWins / totalMatches) * 100) : 0;
  const stripesWinPct = totalMatches > 0 ? 100 - solidsWinPct : 0;
  const avgLoserBallsLeft =
    totalMatches > 0 ? Math.round((totalLoserBallsLeft / totalMatches) * 10) / 10 : null;
  const foulWinPct = totalMatches > 0 ? Math.round((foulWins / totalMatches) * 100) : 0;

  const summary: RoomSummaryStats = {
    totalMatches,
    solidsWins,
    stripesWins,
    solidsWinPct,
    stripesWinPct,
    avgLoserBallsLeft,
    foulWins,
    foulWinPct,
  };

  return {
    leaderboard,
    statsByPlayerId,
    computedMatches: computedChronological.reverse(),
    totalMatches,
    summary,
  };
}

export function buildRoomExportPayload(
  roomCode: string,
  players: Player[],
  matches: MatchRecord[]
): RoomExportPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    roomCode,
    players: players.map((p) => {
      const cleanAvatar = normalizeAvatar(p.avatar);
      return {
        playerId: p.playerId,
        name: p.name,
        ...(cleanAvatar ? { avatar: cleanAvatar } : {}),
        createdAtMs: p.createdAtMs,
      };
    }),
    matches: matches
      .filter((m) => !m.isDeleted)
      .map((m) => ({
        matchId: m.matchId,
        winnerId: m.winnerId,
        loserId: m.loserId,
        winnerBallType: m.winnerBallType,
        loserBallsLeft: m.loserBallsLeft,
        isEightBallFoul: m.isEightBallFoul,
        playedAt: m.playedAt,
      })),
  };
}

export function parseRoomImportPayload(rawJson: string): {
  ok: true;
  data: RoomExportPayload;
} | {
  ok: false;
  error: string;
} {
  try {
    if (typeof rawJson !== 'string' || rawJson.length === 0 || rawJson.length > MAX_IMPORT_BYTES) {
      return { ok: false, error: 'PAYLOAD_TOO_LARGE' };
    }
    const parsed: unknown = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'INVALID_JSON_ROOT' };
    }
    const obj = parsed as Record<string, unknown>;
    if (obj.version !== undefined && obj.version !== 1) {
      return { ok: false, error: 'UNSUPPORTED_VERSION' };
    }
    if (!Array.isArray(obj.players) || !Array.isArray(obj.matches)) {
      return { ok: false, error: 'MISSING_ARRAYS' };
    }
    if (obj.players.length > MAX_IMPORT_PLAYERS || obj.matches.length > MAX_IMPORT_MATCHES) {
      return { ok: false, error: 'TOO_MANY_RECORDS' };
    }

    const maxAllowedTimestamp = Date.now() + 365 * 24 * 60 * 60 * 1000;
    const players: RoomExportPayload['players'] = [];
    const seenPlayerIds = new Set<string>();

    for (const item of obj.players) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return { ok: false, error: 'INVALID_PLAYER' };
      }
      const p = item as Record<string, unknown>;
      if (typeof p.playerId !== 'string' || !isValidStableId(p.playerId)) {
        return { ok: false, error: 'INVALID_PLAYER_ID' };
      }
      if (typeof p.name !== 'string' || !isValidPlayerName(p.name)) {
        return { ok: false, error: 'INVALID_PLAYER_NAME' };
      }
      let cleanAvatar = '';
      if (p.avatar !== undefined && p.avatar !== null) {
        if (typeof p.avatar !== 'string' || !isValidAvatar(p.avatar.trim())) {
          return { ok: false, error: 'INVALID_PLAYER_AVATAR' };
        }
        cleanAvatar = normalizeAvatar(p.avatar);
      }
      if (!seenPlayerIds.has(p.playerId)) {
        seenPlayerIds.add(p.playerId);
        players.push({
          playerId: p.playerId,
          name: sanitizePlayerName(p.name),
          ...(cleanAvatar ? { avatar: cleanAvatar } : {}),
          createdAtMs:
            typeof p.createdAtMs === 'number' &&
            Number.isFinite(p.createdAtMs) &&
            p.createdAtMs > 0 &&
            p.createdAtMs <= maxAllowedTimestamp
              ? Math.round(p.createdAtMs)
              : Date.now(),
        });
      }
    }

    const matches: RoomExportPayload['matches'] = [];
    const seenMatchIds = new Set<string>();

    for (const item of obj.matches) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return { ok: false, error: 'INVALID_MATCH' };
      }
      const m = item as Record<string, unknown>;
      if (typeof m.matchId !== 'string' || !isValidStableId(m.matchId)) {
        return { ok: false, error: 'INVALID_MATCH_ID' };
      }
      if (
        typeof m.winnerId !== 'string' ||
        !isValidStableId(m.winnerId) ||
        typeof m.loserId !== 'string' ||
        !isValidStableId(m.loserId) ||
        m.winnerId === m.loserId
      ) {
        return { ok: false, error: 'INVALID_MATCH_PLAYERS' };
      }
      if (m.winnerBallType !== 'solids' && m.winnerBallType !== 'stripes') {
        return { ok: false, error: 'INVALID_BALL_TYPE' };
      }
      if (
        typeof m.loserBallsLeft !== 'number' ||
        !Number.isInteger(m.loserBallsLeft) ||
        m.loserBallsLeft < 0 ||
        m.loserBallsLeft > 7
      ) {
        return { ok: false, error: 'INVALID_BALLS_LEFT' };
      }
      if (typeof m.isEightBallFoul !== 'boolean') {
        return { ok: false, error: 'INVALID_FOUL_FLAG' };
      }
      if (
        typeof m.playedAt !== 'number' ||
        !Number.isFinite(m.playedAt) ||
        m.playedAt <= 0 ||
        m.playedAt > maxAllowedTimestamp
      ) {
        return { ok: false, error: 'INVALID_TIMESTAMP' };
      }
      if (!seenMatchIds.has(m.matchId)) {
        seenMatchIds.add(m.matchId);
        matches.push({
          matchId: m.matchId,
          winnerId: m.winnerId,
          loserId: m.loserId,
          winnerBallType: m.winnerBallType,
          loserBallsLeft: m.loserBallsLeft,
          isEightBallFoul: m.isEightBallFoul,
          playedAt: Math.round(m.playedAt),
        });
      }
    }

    return {
      ok: true,
      data: {
        version: 1,
        exportedAt:
          typeof obj.exportedAt === 'string' && obj.exportedAt.length <= 64
            ? obj.exportedAt
            : new Date().toISOString(),
        roomCode: typeof obj.roomCode === 'string' ? normalizeRoomCode(obj.roomCode) : '',
        players,
        matches,
      },
    };
  } catch {
    return { ok: false, error: 'JSON_PARSE_ERROR' };
  }
}
