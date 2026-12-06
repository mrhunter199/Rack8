import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  BallType,
  GlobalStats,
  MatchRecord,
  Player,
  RecentRoom,
  RoomExportPayload,
  RoomInfo,
  StorageBackend,
} from '../types';
import {
  generateStableId,
  isValidPin,
  isValidPlayerName,
  isValidRoomCode,
  isValidStableId,
  normalizeAvatar,
  normalizeRoomCode,
  sanitizePlayerName,
} from '../utils/elo';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const LEGACY_LOCAL_PINS_KEY = 'rack8_room_pins';
const SESSION_PINS_KEY = 'rack8_session_pins';
const RECENT_ROOMS_KEY = 'rack8_recent_rooms';
const LOCAL_ROOMS_PREFIX = 'rack8_local_room_';
const LOCAL_DEMO_ROOM_CODE = 'BREAK-08';
const LOCAL_DEMO_PIN = '1470';

// --- Ephemeral Tab-Scoped PIN Cache (sessionStorage only; never stored in localStorage) ---

function purgeLegacyLocalStoragePins(): void {
  try {
    if (localStorage.getItem(LEGACY_LOCAL_PINS_KEY) !== null) {
      localStorage.removeItem(LEGACY_LOCAL_PINS_KEY);
    }
  } catch {
    // Ignore storage access restrictions
  }
}

export function getSavedPin(roomCode: string): string | null {
  purgeLegacyLocalStoragePins();
  try {
    const raw = sessionStorage.getItem(SESSION_PINS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, unknown>;
    if (!map || typeof map !== 'object' || Array.isArray(map)) return null;
    const normalized = normalizeRoomCode(roomCode);
    if (!Object.prototype.hasOwnProperty.call(map, normalized)) return null;
    const pin = map[normalized];
    return typeof pin === 'string' && isValidPin(pin) ? pin : null;
  } catch {
    return null;
  }
}

export function savePinForRoom(roomCode: string, pin: string): void {
  purgeLegacyLocalStoragePins();
  if (!isValidPin(pin)) return;
  try {
    const normalized = normalizeRoomCode(roomCode);
    if (!isValidRoomCode(normalized)) return;
    const raw = sessionStorage.getItem(SESSION_PINS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    const map: Record<string, string> =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    map[normalized] = pin;
    sessionStorage.setItem(SESSION_PINS_KEY, JSON.stringify(map));
    updateRecentRoomPinFlag(normalized, true);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPinForRoom(roomCode: string): void {
  purgeLegacyLocalStoragePins();
  try {
    const normalized = normalizeRoomCode(roomCode);
    const raw = sessionStorage.getItem(SESSION_PINS_KEY);
    if (raw) {
      const map = JSON.parse(raw) as Record<string, string>;
      if (map && typeof map === 'object' && !Array.isArray(map)) {
        delete map[normalized];
        sessionStorage.setItem(SESSION_PINS_KEY, JSON.stringify(map));
      }
    }
    updateRecentRoomPinFlag(normalized, false);
  } catch {
    // Ignore
  }
}

function isDemoRecentEntry(code: string, backend: StorageBackend): boolean {
  return normalizeRoomCode(code) === LOCAL_DEMO_ROOM_CODE && backend === 'local';
}

export function getRecentRooms(): RecentRoom[] {
  purgeLegacyLocalStoragePins();
  try {
    const raw = localStorage.getItem(RECENT_ROOMS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as RecentRoom[];
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (r) =>
          r &&
          typeof r.code === 'string' &&
          isValidRoomCode(r.code) &&
          !isDemoRecentEntry(r.code, r.backend)
      )
      .map((r) => ({
        ...r,
        hasPin: Boolean(getSavedPin(r.code) || (r.backend === 'firebase' && r.hasPin)),
      }))
      .sort((a, b) => b.lastVisitedMs - a.lastVisitedMs)
      .slice(0, 8);
  } catch {
    return [];
  }
}

export function recordRecentRoom(code: string, hasPin: boolean, backend: StorageBackend): void {
  try {
    const normalized = normalizeRoomCode(code);
    if (isDemoRecentEntry(normalized, backend)) return;
    const existing = getRecentRooms().filter((r) => r.code !== normalized);
    const updated: RecentRoom[] = [
      { code: normalized, hasPin, lastVisitedMs: Date.now(), backend },
      ...existing,
    ].slice(0, 8);
    localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

function updateRecentRoomPinFlag(code: string, hasPin: boolean): void {
  try {
    const existing = getRecentRooms();
    const updated = existing.map((r) => (r.code === code ? { ...r, hasPin } : r));
    localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

export function removeRecentRoom(code: string): void {
  try {
    const normalized = normalizeRoomCode(code);
    clearPinForRoom(normalized);
    const existing = getRecentRooms().filter((r) => r.code !== normalized);
    localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(existing));
  } catch {
    // Ignore
  }
}

// --- LocalStorage Fallback Room Engine ---

interface LocalRoomStore {
  room: RoomInfo;
  pin: string;
  players: Player[];
  matches: MatchRecord[];
}

const localListeners = new Map<string, Set<() => void>>();

function notifyLocalRoom(code: string): void {
  const set = localListeners.get(code);
  if (set) {
    set.forEach((cb) => cb());
  }
}

function readLocalRoom(code: string): LocalRoomStore | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_ROOMS_PREFIX}${normalizeRoomCode(code)}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalRoomStore & { room: RoomInfo & { pin?: string } };
    // Backward compatibility with stores created before pin moved to top-level secret
    const pin = parsed.pin || parsed.room?.pin || '';
    return {
      ...parsed,
      pin,
    };
  } catch {
    return null;
  }
}

function writeLocalRoom(store: LocalRoomStore): void {
  try {
    localStorage.setItem(
      `${LOCAL_ROOMS_PREFIX}${normalizeRoomCode(store.room.code)}`,
      JSON.stringify(store)
    );
    notifyLocalRoom(store.room.code);
  } catch {
    // Ignore
  }
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function isPermissionDeniedError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : String(err);
  return code === 'permission-denied' || msg.toLowerCase().includes('insufficient permissions');
}

export class RoomError extends Error {
  code:
    | 'INVALID_CODE'
    | 'INVALID_PIN'
    | 'ROOM_EXISTS'
    | 'ROOM_NOT_FOUND'
    | 'WRONG_PIN'
    | 'UNKNOWN';

  constructor(code: RoomError['code'], message?: string) {
    super(message || code);
    this.code = code;
  }
}

export function seedLocalDemoRoom(): { room: RoomInfo; pin: string } {
  const code = LOCAL_DEMO_ROOM_CODE;
  const existing = readLocalRoom(code);
  if (existing) {
    savePinForRoom(code, existing.pin);
    recordRecentRoom(code, true, 'local');
    return { room: existing.room, pin: existing.pin };
  }

  const now = Date.now();
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  const players: Player[] = [
    {
      playerId: 'p_demo_max',
      roomId: code,
      name: 'Max',
      avatar: '🎱',
      createdAtMs: now - 10 * day,
      updatedAtMs: now - 10 * day,
    },
    {
      playerId: 'p_demo_lena',
      roomId: code,
      name: 'Lena',
      createdAtMs: now - 10 * day,
      updatedAtMs: now - 10 * day,
    },
    {
      playerId: 'p_demo_jonas',
      roomId: code,
      name: 'Jonas',
      createdAtMs: now - 9 * day,
      updatedAtMs: now - 9 * day,
    },
    {
      playerId: 'p_demo_sara',
      roomId: code,
      name: 'Sara',
      avatar: '🔥',
      createdAtMs: now - 8 * day,
      updatedAtMs: now - 8 * day,
    },
  ];

  const matches: MatchRecord[] = [
    {
      matchId: 'm_demo_1',
      roomId: code,
      winnerId: 'p_demo_max',
      loserId: 'p_demo_lena',
      winnerBallType: 'solids',
      loserBallsLeft: 5,
      isEightBallFoul: false,
      playedAt: now - 9 * day,
      createdAtMs: now - 9 * day,
      updatedAtMs: now - 9 * day,
    },
    {
      matchId: 'm_demo_2',
      roomId: code,
      winnerId: 'p_demo_lena',
      loserId: 'p_demo_jonas',
      winnerBallType: 'stripes',
      loserBallsLeft: 2,
      isEightBallFoul: false,
      playedAt: now - 5 * day,
      createdAtMs: now - 5 * day,
      updatedAtMs: now - 5 * day,
    },
    {
      matchId: 'm_demo_3',
      roomId: code,
      winnerId: 'p_demo_max',
      loserId: 'p_demo_lena',
      winnerBallType: 'solids',
      loserBallsLeft: 6,
      isEightBallFoul: false,
      playedAt: now - 4 * day,
      createdAtMs: now - 4 * day,
      updatedAtMs: now - 4 * day,
    },
    {
      matchId: 'm_demo_4',
      roomId: code,
      winnerId: 'p_demo_sara',
      loserId: 'p_demo_max',
      winnerBallType: 'stripes',
      loserBallsLeft: 3,
      isEightBallFoul: false,
      playedAt: now - 3 * day,
      createdAtMs: now - 3 * day,
      updatedAtMs: now - 3 * day,
    },
    {
      matchId: 'm_demo_5',
      roomId: code,
      winnerId: 'p_demo_sara',
      loserId: 'p_demo_max',
      winnerBallType: 'stripes',
      loserBallsLeft: 4,
      isEightBallFoul: true,
      playedAt: now - 2 * day,
      createdAtMs: now - 2 * day,
      updatedAtMs: now - 2 * day,
    },
    {
      matchId: 'm_demo_6',
      roomId: code,
      winnerId: 'p_demo_max',
      loserId: 'p_demo_lena',
      winnerBallType: 'solids',
      loserBallsLeft: 1,
      isEightBallFoul: false,
      playedAt: now - 3 * hour,
      createdAtMs: now - 3 * hour,
      updatedAtMs: now - 3 * hour,
    },
    {
      matchId: 'm_demo_7',
      roomId: code,
      winnerId: 'p_demo_sara',
      loserId: 'p_demo_max',
      winnerBallType: 'stripes',
      loserBallsLeft: 2,
      isEightBallFoul: true,
      playedAt: now - 2 * hour,
      createdAtMs: now - 2 * hour,
      updatedAtMs: now - 2 * hour,
    },
    {
      matchId: 'm_demo_8',
      roomId: code,
      winnerId: 'p_demo_jonas',
      loserId: 'p_demo_lena',
      winnerBallType: 'solids',
      loserBallsLeft: 5,
      isEightBallFoul: false,
      playedAt: now - 1 * hour,
      createdAtMs: now - 1 * hour,
      updatedAtMs: now - 1 * hour,
    },
  ];

  const room: RoomInfo = {
    code,
    createdAtMs: now - 10 * day,
    updatedAtMs: now - 1 * hour,
  };

  writeLocalRoom({ room, pin: LOCAL_DEMO_PIN, players, matches });
  savePinForRoom(code, LOCAL_DEMO_PIN);
  recordRecentRoom(code, true, 'local');
  return { room, pin: LOCAL_DEMO_PIN };
}

// --- Unified Room Operations (Firebase or Local Fallback) ---

export async function createRoom(
  backend: StorageBackend,
  rawCode: string,
  pin: string
): Promise<RoomInfo> {
  const code = normalizeRoomCode(rawCode);
  if (!isValidRoomCode(code)) throw new RoomError('INVALID_CODE');
  if (!isValidPin(pin)) throw new RoomError('INVALID_PIN');

  if (backend === 'local' || !db || !auth?.currentUser) {
    if (readLocalRoom(code)) {
      throw new RoomError('ROOM_EXISTS');
    }
    const now = Date.now();
    const room: RoomInfo = { code, createdAtMs: now, updatedAtMs: now };
    writeLocalRoom({ room, pin, players: [], matches: [] });
    savePinForRoom(code, pin);
    recordRecentRoom(code, true, 'local');
    return room;
  }

  const roomPath = `rooms/${code}`;
  const roomRef = doc(db, 'rooms', code);

  try {
    const existingSnap = await getDoc(roomRef);
    if (existingSnap.exists()) {
      throw new RoomError('ROOM_EXISTS');
    }
  } catch (err) {
    if (err instanceof RoomError) throw err;
    handleFirestoreError(err, OperationType.GET, roomPath);
  }

  const uid = auth.currentUser.uid;
  const secretRef = doc(db, 'rooms', code, 'secrets', 'config');
  const sessionRef = doc(db, 'rooms', code, 'sessions', uid);

  // Atomically create public room doc (without PIN), hidden secrets/config (with PIN), and creator session
  try {
    const batch = writeBatch(db);
    batch.set(roomRef, {
      code,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(secretRef, {
      roomId: code,
      pin,
      ownerUid: uid,
      createdAt: serverTimestamp(),
    });
    batch.set(sessionRef, {
      uid,
      roomId: code,
      pin,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, roomPath);
  }

  savePinForRoom(code, pin);
  recordRecentRoom(code, true, 'firebase');
  const now = Date.now();
  return { code, createdAtMs: now, updatedAtMs: now, ownerUid: uid };
}

export async function fetchRoom(
  backend: StorageBackend,
  rawCode: string
): Promise<{ room: RoomInfo; resolvedBackend: StorageBackend } | null> {
  const code = normalizeRoomCode(rawCode);
  if (!isValidRoomCode(code)) return null;

  if (backend === 'local' || !db || !auth?.currentUser) {
    const local = readLocalRoom(code);
    return local ? { room: local.room, resolvedBackend: 'local' } : null;
  }

  const roomPath = `rooms/${code}`;
  try {
    const snap = await getDoc(doc(db, 'rooms', code));
    if (!snap.exists()) {
      // Only fall back to local storage for the built-in offline demo room
      if (code === LOCAL_DEMO_ROOM_CODE) {
        const local = readLocalRoom(code);
        if (local) return { room: local.room, resolvedBackend: 'local' };
      }
      return null;
    }
    const data = snap.data();
    return {
      room: {
        code: String(data.code || code),
        ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
        createdAtMs: timestampToMs(data.createdAt),
        updatedAtMs: timestampToMs(data.updatedAt),
      },
      resolvedBackend: 'firebase',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, roomPath);
  }
}

/**
 * Verifies a 4-digit PIN without exposing it in public room documents.
 * - In Local mode: compares against the local secret pin.
 * - In Firebase mode: attempts a PIN-validated write to rooms/{roomId}/sessions/{uid}.
 *   Firestore security rules verify incoming().pin against rooms/{roomId}/secrets/config server-side.
 */
export async function verifyAndSaveRoomPin(
  backend: StorageBackend,
  room: RoomInfo,
  candidatePin: string
): Promise<boolean> {
  if (!isValidPin(candidatePin)) {
    return false;
  }

  if (backend === 'local' || !db || !auth?.currentUser) {
    const store = readLocalRoom(room.code);
    if (!store || store.pin !== candidatePin) {
      return false;
    }
    savePinForRoom(room.code, candidatePin);
    return true;
  }

  const uid = auth.currentUser.uid;
  const sessionPath = `rooms/${room.code}/sessions/${uid}`;
  try {
    await setDoc(doc(db, 'rooms', room.code, 'sessions', uid), {
      uid,
      roomId: room.code,
      pin: candidatePin,
      updatedAt: serverTimestamp(),
    });
    savePinForRoom(room.code, candidatePin);
    return true;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return false;
    }
    handleFirestoreError(err, OperationType.WRITE, sessionPath);
  }
}

/**
 * Restores a previously server-verified PIN session from Firestore
 * (`rooms/{roomId}/sessions/{uid}`) for the currently authenticated anonymous UID,
 * avoiding any plaintext PIN persistence in localStorage.
 */
export async function restoreVerifiedSessionPin(
  backend: StorageBackend,
  roomCode: string
): Promise<string | null> {
  const code = normalizeRoomCode(roomCode);
  if (!isValidRoomCode(code)) return null;

  const tabPin = getSavedPin(code);
  if (tabPin) return tabPin;

  if (backend !== 'firebase' || !db || !auth?.currentUser) {
    return null;
  }

  try {
    const snap = await getDoc(doc(db, 'rooms', code, 'sessions', auth.currentUser.uid));
    if (!snap.exists()) return null;
    const pin = snap.data()?.pin;
    if (typeof pin === 'string' && isValidPin(pin)) {
      savePinForRoom(code, pin);
      return pin;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Revokes write access both locally (sessionStorage) and server-side
 * by deleting the user's own `rooms/{roomId}/sessions/{uid}` document.
 */
export async function revokeRoomSession(
  backend: StorageBackend,
  roomCode: string
): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  clearPinForRoom(code);

  if (backend !== 'firebase' || !db || !auth?.currentUser || !isValidRoomCode(code)) {
    return;
  }

  try {
    await deleteDoc(doc(db, 'rooms', code, 'sessions', auth.currentUser.uid));
  } catch {
    // Session may already be absent or offline; local session state is cleared regardless
  }
}

/**
 * Reads the single aggregated global statistics document (`stats/global`).
 * Returns zeros gracefully in local mode, offline without cache, or before the first match.
 */
export async function fetchGlobalStats(backend: StorageBackend): Promise<GlobalStats> {
  const empty: GlobalStats = { totalMatches: 0, solidsWins: 0, stripesWins: 0 };
  if (backend === 'local' || !db || !auth?.currentUser) {
    return empty;
  }

  try {
    const snap = await getDoc(doc(db, 'stats', 'global'));
    if (!snap.exists()) return empty;
    const data = snap.data();
    const solidsWins =
      typeof data.solidsWins === 'number' && Number.isFinite(data.solidsWins) && data.solidsWins >= 0
        ? Math.floor(data.solidsWins)
        : 0;
    const stripesWins =
      typeof data.stripesWins === 'number' &&
      Number.isFinite(data.stripesWins) &&
      data.stripesWins >= 0
        ? Math.floor(data.stripesWins)
        : 0;
    const totalMatches =
      typeof data.totalMatches === 'number' &&
      Number.isFinite(data.totalMatches) &&
      data.totalMatches >= 0
        ? Math.floor(data.totalMatches)
        : solidsWins + stripesWins;
    return {
      totalMatches,
      solidsWins,
      stripesWins,
      updatedAtMs: data.updatedAt ? timestampToMs(data.updatedAt) : undefined,
    };
  } catch (err) {
    console.warn('Could not read stats/global:', err);
    return empty;
  }
}

export interface RoomSubscriptionCallbacks {
  onPlayers: (players: Player[], hasPendingWrites: boolean) => void;
  onMatches: (matches: MatchRecord[], hasPendingWrites: boolean) => void;
  onError: (err: Error) => void;
}

export function subscribeRoomData(
  backend: StorageBackend,
  roomCode: string,
  callbacks: RoomSubscriptionCallbacks
): () => void {
  const code = normalizeRoomCode(roomCode);

  if (backend === 'local' || !db || !auth?.currentUser) {
    const emit = () => {
      const store = readLocalRoom(code);
      if (!store) return;
      callbacks.onPlayers(store.players, false);
      callbacks.onMatches(
        store.matches.filter((m) => !m.isDeleted),
        false
      );
    };
    emit();

    let set = localListeners.get(code);
    if (!set) {
      set = new Set();
      localListeners.set(code, set);
    }
    set.add(emit);

    const onStorage = (e: StorageEvent) => {
      if (e.key === `${LOCAL_ROOMS_PREFIX}${code}`) emit();
    };
    window.addEventListener('storage', onStorage);

    return () => {
      set?.delete(emit);
      window.removeEventListener('storage', onStorage);
    };
  }

  const playersPath = `rooms/${code}/players`;
  const matchesPath = `rooms/${code}/matches`;

  const playersQuery = query(
    collection(db, 'rooms', code, 'players'),
    where('roomId', '==', code),
    limit(150)
  );
  const matchesQuery = query(
    collection(db, 'rooms', code, 'matches'),
    where('roomId', '==', code),
    limit(500)
  );

  const unsubPlayers = onSnapshot(
    playersQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      const players: Player[] = snapshot.docs.map((d) => {
        const data = d.data();
        const cleanAvatar = normalizeAvatar(typeof data.avatar === 'string' ? data.avatar : '');
        return {
          playerId: String(data.playerId || d.id),
          roomId: code,
          name: String(data.name || ''),
          ...(cleanAvatar ? { avatar: cleanAvatar } : {}),
          createdAtMs: timestampToMs(data.createdAt),
          updatedAtMs: timestampToMs(data.updatedAt),
        };
      });
      callbacks.onPlayers(players, snapshot.metadata.hasPendingWrites);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, playersPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const unsubMatches = onSnapshot(
    matchesQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      const matches: MatchRecord[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            matchId: String(data.matchId || d.id),
            roomId: code,
            winnerId: String(data.winnerId || ''),
            loserId: String(data.loserId || ''),
            winnerBallType: (data.winnerBallType === 'stripes' ? 'stripes' : 'solids') as BallType,
            loserBallsLeft: typeof data.loserBallsLeft === 'number' ? data.loserBallsLeft : 0,
            isEightBallFoul: Boolean(data.isEightBallFoul),
            playedAt: typeof data.playedAt === 'number' ? data.playedAt : Date.now(),
            createdAtMs: timestampToMs(data.createdAt),
            updatedAtMs: timestampToMs(data.updatedAt),
            isDeleted: Boolean(data.isDeleted),
            hasPendingWrites: d.metadata.hasPendingWrites,
          };
        })
        .filter((m) => !m.isDeleted);
      callbacks.onMatches(matches, snapshot.metadata.hasPendingWrites);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, matchesPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  return () => {
    unsubPlayers();
    unsubMatches();
  };
}

export async function createPlayer(
  backend: StorageBackend,
  roomCode: string,
  pin: string,
  rawName: string,
  rawAvatar?: string
): Promise<Player> {
  const code = normalizeRoomCode(roomCode);
  if (!isValidRoomCode(code)) throw new RoomError('INVALID_CODE');
  const name = sanitizePlayerName(rawName);
  const avatar = normalizeAvatar(rawAvatar);
  if (!isValidPlayerName(name)) throw new Error('Invalid player name');
  if (!isValidPin(pin)) throw new RoomError('INVALID_PIN');

  const playerId = generateStableId('p');
  const now = Date.now();
  const player: Player = {
    playerId,
    roomId: code,
    name,
    ...(avatar ? { avatar } : {}),
    createdAtMs: now,
    updatedAtMs: now,
  };

  if (backend === 'local' || !db || !auth?.currentUser) {
    const store = readLocalRoom(code);
    if (!store) throw new RoomError('ROOM_NOT_FOUND');
    if (store.pin !== pin) throw new RoomError('WRONG_PIN');
    store.players = [...store.players, player];
    store.room.updatedAtMs = now;
    writeLocalRoom(store);
    return player;
  }

  const path = `rooms/${code}/players/${playerId}`;
  try {
    await setDoc(doc(db, 'rooms', code, 'players', playerId), {
      playerId,
      roomId: code,
      name,
      ...(avatar ? { avatar } : {}),
      createdByUid: auth.currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
  return player;
}

export async function updatePlayer(
  backend: StorageBackend,
  roomCode: string,
  pin: string,
  playerId: string,
  rawNewName: string,
  rawAvatar?: string
): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  if (!isValidRoomCode(code)) throw new RoomError('INVALID_CODE');
  if (!isValidStableId(playerId)) throw new Error('Invalid player ID');
  const name = sanitizePlayerName(rawNewName);
  const avatar = normalizeAvatar(rawAvatar);
  if (!isValidPlayerName(name)) throw new Error('Invalid player name');
  if (!isValidPin(pin)) throw new RoomError('INVALID_PIN');

  if (backend === 'local' || !db || !auth?.currentUser) {
    const store = readLocalRoom(code);
    if (!store) throw new RoomError('ROOM_NOT_FOUND');
    if (store.pin !== pin) throw new RoomError('WRONG_PIN');
    const now = Date.now();
    store.players = store.players.map((p) => {
      if (p.playerId !== playerId) return p;
      const updated: Player = {
        playerId: p.playerId,
        roomId: p.roomId,
        name,
        createdAtMs: p.createdAtMs,
        updatedAtMs: now,
      };
      if (avatar) updated.avatar = avatar;
      return updated;
    });
    store.room.updatedAtMs = now;
    writeLocalRoom(store);
    return;
  }

  const path = `rooms/${code}/players/${playerId}`;
  try {
    await updateDoc(doc(db, 'rooms', code, 'players', playerId), {
      name,
      avatar,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createMatch(
  backend: StorageBackend,
  roomCode: string,
  pin: string,
  input: {
    winnerId: string;
    loserId: string;
    winnerBallType: BallType;
    loserBallsLeft: number;
    isEightBallFoul: boolean;
    playedAt?: number;
  }
): Promise<MatchRecord> {
  const code = normalizeRoomCode(roomCode);
  if (!isValidRoomCode(code)) throw new RoomError('INVALID_CODE');
  if (!isValidPin(pin)) throw new RoomError('INVALID_PIN');
  if (!isValidStableId(input.winnerId) || !isValidStableId(input.loserId)) {
    throw new Error('Invalid player ID');
  }
  if (input.winnerId === input.loserId) throw new Error('Winner and loser must differ');
  if (input.winnerBallType !== 'solids' && input.winnerBallType !== 'stripes') {
    throw new Error('Invalid ball type');
  }

  const matchId = generateStableId('m');
  const now = Date.now();
  const playedAt = input.playedAt && input.playedAt > 0 ? Math.round(input.playedAt) : now;
  const loserBallsLeft = Math.max(0, Math.min(7, Math.round(input.loserBallsLeft)));

  const record: MatchRecord = {
    matchId,
    roomId: code,
    winnerId: input.winnerId,
    loserId: input.loserId,
    winnerBallType: input.winnerBallType,
    loserBallsLeft,
    isEightBallFoul: Boolean(input.isEightBallFoul),
    playedAt,
    createdAtMs: now,
    updatedAtMs: now,
    isDeleted: false,
  };

  if (backend === 'local' || !db || !auth?.currentUser) {
    const store = readLocalRoom(code);
    if (!store) throw new RoomError('ROOM_NOT_FOUND');
    if (store.pin !== pin) throw new RoomError('WRONG_PIN');
    store.matches = [...store.matches, record];
    store.room.updatedAtMs = now;
    writeLocalRoom(store);
    return record;
  }

  const path = `rooms/${code}/matches/${matchId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'rooms', code, 'matches', matchId), {
      matchId,
      roomId: code,
      winnerId: record.winnerId,
      loserId: record.loserId,
      winnerBallType: record.winnerBallType,
      loserBallsLeft: record.loserBallsLeft,
      isEightBallFoul: record.isEightBallFoul,
      playedAt: record.playedAt,
      isDeleted: false,
      createdByUid: auth.currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    // Atomically increment global counter in the same batch (Firebase mode only)
    batch.set(
      doc(db, 'stats', 'global'),
      {
        totalMatches: increment(1),
        solidsWins: increment(record.winnerBallType === 'solids' ? 1 : 0),
        stripesWins: increment(record.winnerBallType === 'stripes' ? 1 : 0),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
  return record;
}

export async function updateMatch(
  backend: StorageBackend,
  roomCode: string,
  pin: string,
  matchId: string,
  patch: {
    winnerId: string;
    loserId: string;
    winnerBallType: BallType;
    loserBallsLeft: number;
    isEightBallFoul: boolean;
    playedAt: number;
    previousWinnerBallType?: BallType;
  }
): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  if (!isValidRoomCode(code)) throw new RoomError('INVALID_CODE');
  if (!isValidPin(pin)) throw new RoomError('INVALID_PIN');
  if (
    !isValidStableId(matchId) ||
    !isValidStableId(patch.winnerId) ||
    !isValidStableId(patch.loserId)
  ) {
    throw new Error('Invalid match or player ID');
  }
  if (patch.winnerId === patch.loserId) throw new Error('Winner and loser must differ');
  if (patch.winnerBallType !== 'solids' && patch.winnerBallType !== 'stripes') {
    throw new Error('Invalid ball type');
  }

  const loserBallsLeft = Math.max(0, Math.min(7, Math.round(patch.loserBallsLeft)));
  const playedAt = Math.round(patch.playedAt);

  if (backend === 'local' || !db || !auth?.currentUser) {
    const store = readLocalRoom(code);
    if (!store) throw new RoomError('ROOM_NOT_FOUND');
    if (store.pin !== pin) throw new RoomError('WRONG_PIN');
    const now = Date.now();
    store.matches = store.matches.map((m) =>
      m.matchId === matchId
        ? {
            ...m,
            winnerId: patch.winnerId,
            loserId: patch.loserId,
            winnerBallType: patch.winnerBallType,
            loserBallsLeft,
            isEightBallFoul: Boolean(patch.isEightBallFoul),
            playedAt,
            updatedAtMs: now,
          }
        : m
    );
    store.room.updatedAtMs = now;
    writeLocalRoom(store);
    return;
  }

  const path = `rooms/${code}/matches/${matchId}`;
  const matchRef = doc(db, 'rooms', code, 'matches', matchId);
  const matchUpdatePayload = {
    winnerId: patch.winnerId,
    loserId: patch.loserId,
    winnerBallType: patch.winnerBallType,
    loserBallsLeft,
    isEightBallFoul: Boolean(patch.isEightBallFoul),
    playedAt,
    updatedAt: serverTimestamp(),
  };

  const colorFlipped =
    patch.previousWinnerBallType !== undefined &&
    patch.previousWinnerBallType !== patch.winnerBallType;

  try {
    if (colorFlipped) {
      const statsRef = doc(db, 'stats', 'global');
      let canSwapGlobal = false;
      try {
        const statsSnap = await getDoc(statsRef);
        if (statsSnap.exists()) {
          const data = statsSnap.data();
          const prevField =
            patch.previousWinnerBallType === 'solids' ? 'solidsWins' : 'stripesWins';
          const prevCount = typeof data[prevField] === 'number' ? data[prevField] : 0;
          if (prevCount >= 1) {
            canSwapGlobal = true;
          }
        }
      } catch {
        // Offline without cached stats/global: still allow match edit to succeed
        canSwapGlobal = false;
      }

      if (canSwapGlobal) {
        const batch = writeBatch(db);
        batch.update(matchRef, matchUpdatePayload);
        batch.update(statsRef, {
          solidsWins: increment(patch.winnerBallType === 'solids' ? 1 : -1),
          stripesWins: increment(patch.winnerBallType === 'stripes' ? 1 : -1),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return;
      }
    }

    await updateDoc(matchRef, matchUpdatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMatch(
  backend: StorageBackend,
  roomCode: string,
  pin: string,
  matchId: string,
  winnerBallType?: BallType
): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  if (!isValidRoomCode(code)) throw new RoomError('INVALID_CODE');
  if (!isValidPin(pin)) throw new RoomError('INVALID_PIN');
  if (!isValidStableId(matchId)) throw new Error('Invalid match ID');

  if (backend === 'local' || !db || !auth?.currentUser) {
    const store = readLocalRoom(code);
    if (!store) throw new RoomError('ROOM_NOT_FOUND');
    if (store.pin !== pin) throw new RoomError('WRONG_PIN');
    store.matches = store.matches.map((m) =>
      m.matchId === matchId ? { ...m, isDeleted: true, updatedAtMs: Date.now() } : m
    );
    writeLocalRoom(store);
    return;
  }

  // Session-verified soft delete works reliably offline without exposing room PIN
  const path = `rooms/${code}/matches/${matchId}`;
  const matchRef = doc(db, 'rooms', code, 'matches', matchId);
  try {
    if (winnerBallType) {
      const statsRef = doc(db, 'stats', 'global');
      let canDecrementGlobal = false;
      try {
        const statsSnap = await getDoc(statsRef);
        if (statsSnap.exists()) {
          const data = statsSnap.data();
          const total = typeof data.totalMatches === 'number' ? data.totalMatches : 0;
          const colorField = winnerBallType === 'solids' ? 'solidsWins' : 'stripesWins';
          const colorCount = typeof data[colorField] === 'number' ? data[colorField] : 0;
          if (total >= 1 && colorCount >= 1) {
            canDecrementGlobal = true;
          }
        }
      } catch {
        // Offline without cached stats/global: still allow match soft-delete to succeed
        canDecrementGlobal = false;
      }

      if (canDecrementGlobal) {
        const batch = writeBatch(db);
        batch.update(matchRef, {
          isDeleted: true,
          updatedAt: serverTimestamp(),
        });
        batch.update(statsRef, {
          totalMatches: increment(-1),
          ...(winnerBallType === 'solids'
            ? { solidsWins: increment(-1) }
            : { stripesWins: increment(-1) }),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return;
      }
    }

    await updateDoc(matchRef, {
      isDeleted: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function importRoomBackup(
  backend: StorageBackend,
  roomCode: string,
  pin: string,
  payload: RoomExportPayload
): Promise<{ importedPlayers: number; importedMatches: number }> {
  const code = normalizeRoomCode(roomCode);
  if (!isValidRoomCode(code)) throw new RoomError('INVALID_CODE');
  if (!isValidPin(pin)) throw new RoomError('INVALID_PIN');

  const now = Date.now();

  if (backend === 'local' || !db || !auth?.currentUser) {
    const store = readLocalRoom(code);
    if (!store) throw new RoomError('ROOM_NOT_FOUND');
    if (store.pin !== pin) throw new RoomError('WRONG_PIN');

    const playerMap = new Map(store.players.map((p) => [p.playerId, p]));
    for (const p of payload.players) {
      const cleanAvatar = normalizeAvatar(p.avatar);
      playerMap.set(p.playerId, {
        playerId: p.playerId,
        roomId: code,
        name: p.name,
        ...(cleanAvatar ? { avatar: cleanAvatar } : {}),
        createdAtMs: p.createdAtMs || now,
        updatedAtMs: now,
      });
    }

    const matchMap = new Map(store.matches.map((m) => [m.matchId, m]));
    for (const m of payload.matches) {
      matchMap.set(m.matchId, {
        matchId: m.matchId,
        roomId: code,
        winnerId: m.winnerId,
        loserId: m.loserId,
        winnerBallType: m.winnerBallType,
        loserBallsLeft: m.loserBallsLeft,
        isEightBallFoul: m.isEightBallFoul,
        playedAt: m.playedAt,
        createdAtMs: m.playedAt,
        updatedAtMs: now,
        isDeleted: false,
      });
    }

    store.players = Array.from(playerMap.values());
    store.matches = Array.from(matchMap.values());
    store.room.updatedAtMs = now;
    writeLocalRoom(store);
    return {
      importedPlayers: payload.players.length,
      importedMatches: payload.matches.length,
    };
  }

  const firestoreDb = db;
  const uid = auth.currentUser.uid;
  const path = `rooms/${code}`;
  try {
    let batch = writeBatch(firestoreDb);
    let count = 0;

    const flush = async () => {
      if (count > 0) {
        await batch.commit();
        batch = writeBatch(firestoreDb);
        count = 0;
      }
    };

    for (const p of payload.players) {
      const cleanAvatar = normalizeAvatar(p.avatar);
      const ref = doc(firestoreDb, 'rooms', code, 'players', p.playerId);
      batch.set(ref, {
        playerId: p.playerId,
        roomId: code,
        name: p.name,
        ...(cleanAvatar ? { avatar: cleanAvatar } : {}),
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
      if (count >= 400) await flush();
    }

    for (const m of payload.matches) {
      const ref = doc(firestoreDb, 'rooms', code, 'matches', m.matchId);
      batch.set(ref, {
        matchId: m.matchId,
        roomId: code,
        winnerId: m.winnerId,
        loserId: m.loserId,
        winnerBallType: m.winnerBallType,
        loserBallsLeft: m.loserBallsLeft,
        isEightBallFoul: m.isEightBallFoul,
        playedAt: m.playedAt,
        isDeleted: false,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
      if (count >= 400) await flush();
    }

    await flush();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }

  return {
    importedPlayers: payload.players.length,
    importedMatches: payload.matches.length,
  };
}
