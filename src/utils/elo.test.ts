import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_ELO,
  buildRoomExportPayload,
  calculateMatchEloDelta,
  computeRoomAnalytics,
  filterMatchesByTimeframe,
  getOppositeBallType,
  getPlayerInitials,
  isValidAvatar,
  isValidPin,
  isValidPlayerName,
  isValidRoomCode,
  isValidStableId,
  MAX_IMPORT_PLAYERS,
  normalizeAvatar,
  normalizeRoomCode,
  parseRoomImportPayload,
  sanitizePlayerName,
} from './elo';
import type { MatchRecord, Player } from '../types';

test('room code normalization and validation', () => {
  assert.equal(normalizeRoomCode('  kassel 8  '), 'KASSEL-8');
  assert.equal(normalizeRoomCode('club_#1!'), 'CLUB1');
  assert.equal(isValidRoomCode('KASSEL-8'), true);
  assert.equal(isValidRoomCode('A'), false);
  assert.equal(isValidPin('1470'), true);
  assert.equal(isValidPin('147'), false);
  assert.equal(isValidPin('14ab'), false);
});

test('ball type helper returns opposite group', () => {
  assert.equal(getOppositeBallType('solids'), 'stripes');
  assert.equal(getOppositeBallType('stripes'), 'solids');
});

test('Elo delta respects skill gap, dominance bonus, and halved 8-ball foul wins', () => {
  // Equal Elo, regular win (0 balls left): K=32 * 0.5 = 16
  assert.equal(calculateMatchEloDelta(1000, 1000, 0, false), 16);

  // Dominant win (5 balls left): 16 * 1.15 = 18.4 -> 18
  assert.equal(calculateMatchEloDelta(1000, 1000, 5, false), 18);

  // Clean sweep (7 balls left): 16 * 1.30 = 20.8 -> 21
  assert.equal(calculateMatchEloDelta(1000, 1000, 7, false), 21);

  // 8-ball foul win: halved points even if 6 balls remain (no dominance bonus)
  assert.equal(calculateMatchEloDelta(1000, 1000, 6, true), 8);

  // Upset win awards more points than favorite win
  const upsetDelta = calculateMatchEloDelta(900, 1150, 2, false);
  const favoriteDelta = calculateMatchEloDelta(1150, 900, 2, false);
  assert.ok(upsetDelta > 20);
  assert.ok(favoriteDelta < 10);
});

test('chronological analytics computes Elo, color winrates, H2H nemesis/victim, avg balls left, and badges', () => {
  const players: Player[] = [
    { playerId: 'p1', roomId: 'KASSEL-8', name: 'Max', createdAtMs: 1, updatedAtMs: 1 },
    { playerId: 'p2', roomId: 'KASSEL-8', name: 'Lena', createdAtMs: 2, updatedAtMs: 2 },
    { playerId: 'p3', roomId: 'KASSEL-8', name: 'Tom', createdAtMs: 3, updatedAtMs: 3 },
  ];

  const baseTime = new Date('2026-12-06T12:00:00Z').getTime();
  const matches: MatchRecord[] = [
    // Max beats Lena 3 times (Solids), twice dominantly
    {
      matchId: 'm1',
      roomId: 'KASSEL-8',
      winnerId: 'p1',
      loserId: 'p2',
      winnerBallType: 'solids',
      loserBallsLeft: 5,
      isEightBallFoul: false,
      playedAt: baseTime + 1000,
      createdAtMs: baseTime + 1000,
      updatedAtMs: baseTime + 1000,
    },
    {
      matchId: 'm2',
      roomId: 'KASSEL-8',
      winnerId: 'p1',
      loserId: 'p2',
      winnerBallType: 'solids',
      loserBallsLeft: 6,
      isEightBallFoul: false,
      playedAt: baseTime + 2000,
      createdAtMs: baseTime + 2000,
      updatedAtMs: baseTime + 2000,
    },
    {
      matchId: 'm3',
      roomId: 'KASSEL-8',
      winnerId: 'p1',
      loserId: 'p2',
      winnerBallType: 'solids',
      loserBallsLeft: 1,
      isEightBallFoul: false,
      playedAt: baseTime + 3000,
      createdAtMs: baseTime + 3000,
      updatedAtMs: baseTime + 3000,
    },
    // Tom beats Max 3 times (Stripes), twice by 8-ball foul
    {
      matchId: 'm4',
      roomId: 'KASSEL-8',
      winnerId: 'p3',
      loserId: 'p1',
      winnerBallType: 'stripes',
      loserBallsLeft: 4,
      isEightBallFoul: true,
      playedAt: baseTime + 4000,
      createdAtMs: baseTime + 4000,
      updatedAtMs: baseTime + 4000,
    },
    {
      matchId: 'm5',
      roomId: 'KASSEL-8',
      winnerId: 'p3',
      loserId: 'p1',
      winnerBallType: 'stripes',
      loserBallsLeft: 2,
      isEightBallFoul: true,
      playedAt: baseTime + 5000,
      createdAtMs: baseTime + 5000,
      updatedAtMs: baseTime + 5000,
    },
    {
      matchId: 'm6',
      roomId: 'KASSEL-8',
      winnerId: 'p3',
      loserId: 'p1',
      winnerBallType: 'stripes',
      loserBallsLeft: 3,
      isEightBallFoul: false,
      playedAt: baseTime + 6000,
      createdAtMs: baseTime + 6000,
      updatedAtMs: baseTime + 6000,
    },
    // Soft-deleted match must be ignored
    {
      matchId: 'm7',
      roomId: 'KASSEL-8',
      winnerId: 'p2',
      loserId: 'p3',
      winnerBallType: 'solids',
      loserBallsLeft: 7,
      isEightBallFoul: false,
      playedAt: baseTime + 7000,
      createdAtMs: baseTime + 7000,
      updatedAtMs: baseTime + 7000,
      isDeleted: true,
    },
  ];

  const analytics = computeRoomAnalytics(players, matches, 'all', baseTime + 10000);
  assert.equal(analytics.totalMatches, 6);

  // Total Elo across all players is strictly conserved (zero-sum)
  const totalElo = analytics.leaderboard.reduce((sum, p) => sum + p.elo, 0);
  assert.equal(totalElo, players.length * BASE_ELO);

  const maxStats = analytics.statsByPlayerId.p1;
  assert.equal(maxStats.wins, 3);
  assert.equal(maxStats.losses, 3);
  // Max played Solids in all 6 matches (won 3 as solids, lost 3 when Tom won as stripes -> Max was solids)
  assert.equal(maxStats.solidsGames, 6);
  assert.equal(maxStats.solidsWins, 3);
  assert.equal(maxStats.solidsWinRate, 50);
  assert.equal(maxStats.stripesGames, 0);
  assert.equal(maxStats.stripesWinRate, null);
  assert.equal(maxStats.avgBallsLeftOnLoss, 3); // (4 + 2 + 3) / 3 = 3
  assert.equal(maxStats.nemesis?.opponentId, 'p3');
  assert.equal(maxStats.favoriteVictim?.opponentId, 'p2');
  assert.ok(maxStats.badges.includes('table_cleaner'));

  const tomStats = analytics.statsByPlayerId.p3;
  assert.equal(tomStats.stripesWinRate, 100);
  assert.ok(tomStats.badges.includes('stripes_king'));
  assert.ok(tomStats.badges.includes('lucky_charm'));
  assert.ok(tomStats.badges.includes('hot_streak'));
});

test('timeframe filter isolates today, last 7 days, and all-time matches', () => {
  const now = new Date('2026-12-06T18:00:00').getTime();
  const makeMatch = (id: string, playedAt: number): MatchRecord => ({
    matchId: id,
    roomId: 'TEST',
    winnerId: 'p1',
    loserId: 'p2',
    winnerBallType: 'solids',
    loserBallsLeft: 2,
    isEightBallFoul: false,
    playedAt,
    createdAtMs: playedAt,
    updatedAtMs: playedAt,
  });

  const matches = [
    makeMatch('today', now - 2 * 60 * 60 * 1000), // 2h ago
    makeMatch('week', now - 3 * 24 * 60 * 60 * 1000), // 3 days ago
    makeMatch('old', now - 20 * 24 * 60 * 60 * 1000), // 20 days ago
  ];

  assert.equal(filterMatchesByTimeframe(matches, 'today', now).length, 1);
  assert.equal(filterMatchesByTimeframe(matches, 'week', now).length, 2);
  assert.equal(filterMatchesByTimeframe(matches, 'all', now).length, 3);
});

test('JSON backup export and import validation handles valid and invalid payloads', () => {
  const players: Player[] = [
    { playerId: 'p_1', roomId: 'KASSEL-8', name: 'Alex', createdAtMs: 100, updatedAtMs: 100 },
    { playerId: 'p_2', roomId: 'KASSEL-8', name: 'Mia', createdAtMs: 100, updatedAtMs: 100 },
  ];
  const matches: MatchRecord[] = [
    {
      matchId: 'm_1',
      roomId: 'KASSEL-8',
      winnerId: 'p_1',
      loserId: 'p_2',
      winnerBallType: 'stripes',
      loserBallsLeft: 3,
      isEightBallFoul: false,
      playedAt: 1700000000000,
      createdAtMs: 1700000000000,
      updatedAtMs: 1700000000000,
    },
  ];

  const payload = buildRoomExportPayload('KASSEL-8', players, matches);
  const parsed = parseRoomImportPayload(JSON.stringify(payload));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.players.length, 2);
    assert.equal(parsed.data.matches.length, 1);
  }

  // Rejects self-match
  const badSelf = parseRoomImportPayload(
    JSON.stringify({
      players: [{ playerId: 'p_1', name: 'Alex' }],
      matches: [
        {
          matchId: 'm_bad',
          winnerId: 'p_1',
          loserId: 'p_1',
          winnerBallType: 'solids',
          loserBallsLeft: 2,
          isEightBallFoul: false,
          playedAt: 1700000000000,
        },
      ],
    })
  );
  assert.equal(badSelf.ok, false);

  // Rejects ballsLeft > 7
  const badBalls = parseRoomImportPayload(
    JSON.stringify({
      players: [],
      matches: [
        {
          matchId: 'm_bad2',
          winnerId: 'p_1',
          loserId: 'p_2',
          winnerBallType: 'solids',
          loserBallsLeft: 9,
          isEightBallFoul: false,
          playedAt: 1700000000000,
        },
      ],
    })
  );
  assert.equal(badBalls.ok, false);
});

test('emoji avatar normalization, validation, and initials fallback', () => {
  assert.equal(normalizeAvatar('  🎱  '), '🎱');
  assert.equal(normalizeAvatar(''), '');
  assert.equal(normalizeAvatar(undefined), '');
  assert.equal(isValidAvatar('🦊'), true);
  assert.equal(isValidAvatar(''), true);
  assert.equal(isValidAvatar('123456789'), false);

  // Caps at 8 UTF-16 code units without breaking surrogate pairs
  const capped = normalizeAvatar('🎱🦊🔥⚡🦈');
  assert.ok(capped.length <= 8);
  assert.equal(isValidAvatar(capped), true);

  assert.equal(getPlayerInitials('Max'), 'M');
  assert.equal(getPlayerInitials('Jonas K.'), 'JK');
  assert.equal(getPlayerInitials('  sara   meier '), 'SM');
  assert.equal(getPlayerInitials(''), '?');
});

test('analytics and JSON backup preserve optional player avatars and reject invalid avatars', () => {
  const players: Player[] = [
    {
      playerId: 'p_1',
      roomId: 'KASSEL-8',
      name: 'Alex',
      avatar: '🦈',
      createdAtMs: 100,
      updatedAtMs: 100,
    },
    {
      playerId: 'p_2',
      roomId: 'KASSEL-8',
      name: 'Mia',
      createdAtMs: 100,
      updatedAtMs: 100,
    },
  ];
  const analytics = computeRoomAnalytics(players, [], 'all');
  assert.equal(analytics.statsByPlayerId.p_1.avatar, '🦈');
  assert.equal(analytics.statsByPlayerId.p_2.avatar, undefined);

  const exported = buildRoomExportPayload('KASSEL-8', players, []);
  assert.equal(exported.players[0].avatar, '🦈');
  assert.equal('avatar' in exported.players[1], false);

  const parsed = parseRoomImportPayload(JSON.stringify(exported));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.players[0].avatar, '🦈');
    assert.equal(parsed.data.players[1].avatar, undefined);
  }

  const badAvatar = parseRoomImportPayload(
    JSON.stringify({
      players: [{ playerId: 'p_1', name: 'Alex', avatar: 'waytoolongavatar' }],
      matches: [],
    })
  );
  assert.equal(badAvatar.ok, false);
});

test('room summary stats compute solids/stripes split, avg remaining balls, foul share, and empty state', () => {
  const players: Player[] = [
    { playerId: 'p1', roomId: 'BREAK-08', name: 'Max', createdAtMs: 1, updatedAtMs: 1 },
    { playerId: 'p2', roomId: 'BREAK-08', name: 'Lena', createdAtMs: 2, updatedAtMs: 2 },
  ];

  // Empty state
  const empty = computeRoomAnalytics(players, [], 'all');
  assert.equal(empty.summary.totalMatches, 0);
  assert.equal(empty.summary.solidsWins, 0);
  assert.equal(empty.summary.stripesWins, 0);
  assert.equal(empty.summary.solidsWinPct, 0);
  assert.equal(empty.summary.stripesWinPct, 0);
  assert.equal(empty.summary.avgLoserBallsLeft, null);
  assert.equal(empty.summary.foulWins, 0);
  assert.equal(empty.summary.foulWinPct, 0);

  // 3 matches: 2 solids, 1 stripes; balls left = 5, 2, 2 -> avg 3.0; 1 foul -> 33%
  const baseTime = new Date('2026-12-06T12:00:00Z').getTime();
  const matches: MatchRecord[] = [
    {
      matchId: 'm1',
      roomId: 'BREAK-08',
      winnerId: 'p1',
      loserId: 'p2',
      winnerBallType: 'solids',
      loserBallsLeft: 5,
      isEightBallFoul: false,
      playedAt: baseTime + 1000,
      createdAtMs: baseTime + 1000,
      updatedAtMs: baseTime + 1000,
    },
    {
      matchId: 'm2',
      roomId: 'BREAK-08',
      winnerId: 'p2',
      loserId: 'p1',
      winnerBallType: 'stripes',
      loserBallsLeft: 2,
      isEightBallFoul: true,
      playedAt: baseTime + 2000,
      createdAtMs: baseTime + 2000,
      updatedAtMs: baseTime + 2000,
    },
    {
      matchId: 'm3',
      roomId: 'BREAK-08',
      winnerId: 'p1',
      loserId: 'p2',
      winnerBallType: 'solids',
      loserBallsLeft: 2,
      isEightBallFoul: false,
      playedAt: baseTime + 3000,
      createdAtMs: baseTime + 3000,
      updatedAtMs: baseTime + 3000,
    },
  ];

  const analytics = computeRoomAnalytics(players, matches, 'all', baseTime + 5000);
  assert.equal(analytics.summary.totalMatches, 3);
  assert.equal(analytics.summary.solidsWins, 2);
  assert.equal(analytics.summary.stripesWins, 1);
  assert.equal(analytics.summary.solidsWinPct, 67);
  assert.equal(analytics.summary.stripesWinPct, 33);
  assert.equal(analytics.summary.solidsWinPct + analytics.summary.stripesWinPct, 100);
  assert.equal(analytics.summary.avgLoserBallsLeft, 3);
  assert.equal(analytics.summary.foulWins, 1);
  assert.equal(analytics.summary.foulWinPct, 33);
});

test('security hardening blocks prototype keys, control characters, unsupported versions, and oversized imports', () => {
  assert.equal(isValidStableId('p_valid_1'), true);
  assert.equal(isValidStableId('__proto__'), false);
  assert.equal(isValidStableId('constructor'), false);
  assert.equal(isValidStableId('prototype'), false);

  // Control and bidi override characters rejected in validation and stripped in sanitizers
  assert.equal(isValidPlayerName('Max\u0000'), false);
  assert.equal(isValidPlayerName('Max\u202E'), false);
  assert.equal(sanitizePlayerName('  Max\u202E\n '), 'Max');
  assert.equal(normalizeAvatar('\u202E🎱\u0007'), '🎱');

  // Prototype-pollution playerId rejected in JSON import
  const protoImport = parseRoomImportPayload(
    JSON.stringify({
      version: 1,
      players: [{ playerId: '__proto__', name: 'Attacker' }],
      matches: [],
    })
  );
  assert.equal(protoImport.ok, false);

  // Unsupported schema version rejected
  const badVersion = parseRoomImportPayload(
    JSON.stringify({
      version: 99,
      players: [],
      matches: [],
    })
  );
  assert.equal(badVersion.ok, false);

  // Exceeding max player import cap rejected
  const tooManyPlayers = Array.from({ length: MAX_IMPORT_PLAYERS + 1 }, (_, i) => ({
    playerId: `p_${i}`,
    name: `Player ${i}`,
  }));
  const capRes = parseRoomImportPayload(
    JSON.stringify({ version: 1, players: tooManyPlayers, matches: [] })
  );
  assert.equal(capRes.ok, false);
});



