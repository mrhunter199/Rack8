import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  BallType,
  ComputedMatch,
  GlobalStats,
  Language,
  LastSavedMatchFeedback,
  MatchRecord,
  Player,
  RecentRoom,
  RoomExportPayload,
  RoomInfo,
  StorageBackend,
  SyncStatus,
  ThemeMode,
  Timeframe,
} from './types';
import { detectInitialLanguage, TRANSLATIONS } from './i18n/translations';
import {
  BASE_ELO,
  calculateMatchEloDelta,
  computeRoomAnalytics,
  isValidPin,
  isValidRoomCode,
  normalizeRoomCode,
} from './utils/elo';
import { ensureFirebaseReady, type FirebaseFallbackReason } from './services/firebase';
import {
  clearPinForRoom,
  createMatch,
  createPlayer,
  createRoom,
  deleteMatch,
  fetchGlobalStats,
  fetchRoom,
  getRecentRooms,
  importRoomBackup,
  recordRecentRoom,
  removeRecentRoom,
  restoreVerifiedSessionPin,
  revokeRoomSession,
  RoomError,
  seedLocalDemoRoom,
  subscribeRoomData,
  updateMatch,
  updatePlayer,
  verifyAndSaveRoomPin,
} from './services/roomStorage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { Header } from './components/Header';
import { StartScreen } from './components/StartScreen';
import { RoomDashboard } from './components/RoomDashboard';
import { MatchModal } from './components/MatchModal';
import { PlayerDetailModal } from './components/PlayerDetailModal';
import { RulesModal } from './components/RulesModal';
import { UnlockPinModal } from './components/UnlockPinModal';
import { RoomMenuModal } from './components/RoomMenuModal';
import { PwaUpdatePrompt } from './components/PwaUpdatePrompt';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('rack8_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [lang, setLang] = useState<Language>(detectInitialLanguage);
  const t = TRANSLATIONS[lang];

  const isOnline = useOnlineStatus();

  const [bootReady, setBootReady] = useState(false);
  const [defaultBackend, setDefaultBackend] = useState<StorageBackend>('local');
  const [fallbackReason, setFallbackReason] = useState<FirebaseFallbackReason | undefined>(
    undefined
  );
  const [fallbackCode, setFallbackCode] = useState<string | undefined>(undefined);

  // Active room state
  const [activeRoom, setActiveRoom] = useState<RoomInfo | null>(null);
  const [activeBackend, setActiveBackend] = useState<StorageBackend>('local');
  const [unlockedPin, setUnlockedPin] = useState<string | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [playersPending, setPlayersPending] = useState(false);
  const [matchesPending, setMatchesPending] = useState(false);
  const [recentRooms, setRecentRooms] = useState<RecentRoom[]>(() => getRecentRooms());
  const [globalStats, setGlobalStats] = useState<GlobalStats>({
    totalMatches: 0,
    solidsWins: 0,
    stripesWins: 0,
  });

  // View & modal state
  const [timeframe, setTimeframe] = useState<Timeframe>('all');
  const [showRules, setShowRules] = useState(false);
  const [showRoomMenu, setShowRoomMenu] = useState(false);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [editingMatch, setEditingMatch] = useState<MatchRecord | null>(null);
  const [rematchPreset, setRematchPreset] = useState<{
    playerAId: string;
    playerBId: string;
  } | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [lastSavedFeedback, setLastSavedFeedback] =
    useState<LastSavedMatchFeedback | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);

  // Sync theme to <html class="dark"> and <meta name="theme-color">
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('rack8_theme', theme);
    } catch {
      // Ignore
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0D1311' : '#F5F4EF');
    }
  }, [theme]);

  // Sync language to <html lang="..."> and localStorage
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('rack8_lang', lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  const updateUrlRoomParam = useCallback((roomCode: string | null) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('pin');
      url.searchParams.delete('autostart');
      if (roomCode) {
        url.searchParams.set('room', roomCode);
      } else {
        url.searchParams.delete('room');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API restrictions
    }
  }, []);

  const enterRoom = useCallback(
    async (room: RoomInfo, backend: StorageBackend, candidatePin?: string | null) => {
      let validPin: string | null = null;
      const pinToTry =
        candidatePin || (await restoreVerifiedSessionPin(backend, room.code));
      if (pinToTry) {
        const verified = await verifyAndSaveRoomPin(backend, room, pinToTry);
        if (verified) {
          validPin = pinToTry;
        } else {
          clearPinForRoom(room.code);
        }
      }

      recordRecentRoom(room.code, Boolean(validPin), backend);
      setRecentRooms(getRecentRooms());
      setActiveRoom(room);
      setActiveBackend(backend);
      setUnlockedPin(validPin);
      setLastSavedFeedback(null);
      setUrlError(null);
      updateUrlRoomParam(room.code);
    },
    [updateUrlRoomParam]
  );

  // Boot Firebase invisible Anonymous Auth & parse initial URL query params (?room=&pin= or ?autostart=1)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const boot = await ensureFirebaseReady();
      if (cancelled) return;
      setDefaultBackend(boot.backend);
      setFallbackReason(boot.fallbackReason);
      setFallbackCode(boot.errorCode);

      const params = new URLSearchParams(window.location.search);
      const rawRoom = params.get('room');
      const rawPin = params.get('pin');
      const autostart = params.get('autostart');

      if (autostart === '1' && !rawRoom) {
        const { room: demoRoom, pin: demoPin } = seedLocalDemoRoom();
        await enterRoom(demoRoom, 'local', demoPin);
      } else if (rawRoom) {
        const code = normalizeRoomCode(rawRoom);
        if (isValidRoomCode(code)) {
          try {
            let result = await fetchRoom(boot.backend, code);
            if (!result && code === 'BREAK-08') {
              // Auto-seed demo room when directly linking to BREAK-08 in local demo mode
              const seeded = seedLocalDemoRoom();
              result = { room: seeded.room, resolvedBackend: 'local' };
            }
            if (result && !cancelled) {
              const urlPin = rawPin && isValidPin(rawPin) ? rawPin : null;
              await enterRoom(result.room, result.resolvedBackend, urlPin);
            } else if (!cancelled) {
              updateUrlRoomParam(null);
              setUrlError(TRANSLATIONS[detectInitialLanguage()].start.errorRoomNotFound);
            }
          } catch {
            if (!cancelled) {
              updateUrlRoomParam(null);
              setUrlError(TRANSLATIONS[detectInitialLanguage()].start.errorRoomNotFound);
            }
          }
        } else if (rawPin) {
          updateUrlRoomParam(null);
        }
      } else if (rawPin) {
        updateUrlRoomParam(null);
      }

      if (!cancelled) {
        setBootReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enterRoom, updateUrlRoomParam]);

  // Retry Firebase auth automatically if the app initially booted offline
  useEffect(() => {
    if (!bootReady || !isOnline || defaultBackend === 'firebase' || fallbackReason !== 'offline_no_auth') {
      return;
    }
    let cancelled = false;
    ensureFirebaseReady(true).then((boot) => {
      if (cancelled) return;
      setDefaultBackend(boot.backend);
      setFallbackReason(boot.fallbackReason);
      setFallbackCode(boot.errorCode);
    });
    return () => {
      cancelled = true;
    };
  }, [bootReady, isOnline, defaultBackend, fallbackReason]);

  // Subscribe to active room data (live Firestore onSnapshot or LocalStorage listener)
  useEffect(() => {
    if (!activeRoom) {
      setPlayers([]);
      setMatches([]);
      setPlayersPending(false);
      setMatchesPending(false);
      return;
    }

    const unsubscribe = subscribeRoomData(activeBackend, activeRoom.code, {
      onPlayers: (list, pending) => {
        setPlayers(list);
        setPlayersPending(pending);
      },
      onMatches: (list, pending) => {
        setMatches(list);
        setMatchesPending(pending);
      },
      onError: (err) => {
        console.error('Room subscription error:', err);
      },
    });

    return unsubscribe;
  }, [activeRoom, activeBackend]);

  // Fetch aggregated worldwide stats once on Start Screen entry / return
  useEffect(() => {
    if (!bootReady || activeRoom) return;
    let cancelled = false;
    fetchGlobalStats(defaultBackend).then((stats) => {
      if (!cancelled) {
        setGlobalStats(stats);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [bootReady, activeRoom, defaultBackend]);

  const analytics = useMemo(
    () => computeRoomAnalytics(players, matches, timeframe),
    [players, matches, timeframe]
  );

  // All-time analytics used for Elo preview when logging matches
  const allTimeAnalytics = useMemo(
    () => computeRoomAnalytics(players, matches, 'all'),
    [players, matches]
  );

  const selectedPlayer = useMemo(() => {
    if (!selectedPlayerId) return null;
    return analytics.statsByPlayerId[selectedPlayerId] || null;
  }, [selectedPlayerId, analytics]);

  const syncStatus: SyncStatus = useMemo(() => {
    if (!isOnline) return 'offline';
    if (activeBackend === 'local') return 'local_demo';
    if (playersPending || matchesPending) return 'pending';
    return 'synced';
  }, [isOnline, activeBackend, playersPending, matchesPending]);

  const hasWriteAccess = Boolean(activeRoom && unlockedPin);

  // --- Handlers ---

  const handleCreateRoom = async (code: string, pin: string) => {
    const room = await createRoom(defaultBackend, code, pin);
    await enterRoom(room, defaultBackend, pin);
  };

  const handleCheckOrJoinRoom = async (
    code: string,
    pin: string
  ): Promise<'joined' | 'not_found'> => {
    const found = await fetchRoom(defaultBackend, code);
    if (!found) {
      return 'not_found';
    }
    if (pin.length > 0) {
      const verified = await verifyAndSaveRoomPin(found.resolvedBackend, found.room, pin);
      if (!verified) {
        throw new RoomError('WRONG_PIN');
      }
    }
    await enterRoom(found.room, found.resolvedBackend, pin || null);
    return 'joined';
  };

  const handleOpenRecent = async (recent: RecentRoom) => {
    const primaryBackend: StorageBackend =
      defaultBackend === 'firebase' && recent.code !== 'BREAK-08' ? 'firebase' : recent.backend;
    const found = await fetchRoom(primaryBackend, recent.code);
    if (found) {
      await enterRoom(found.room, found.resolvedBackend);
      return;
    }
    if (primaryBackend !== recent.backend) {
      const secondaryFound = await fetchRoom(recent.backend, recent.code);
      if (secondaryFound) {
        await enterRoom(secondaryFound.room, secondaryFound.resolvedBackend);
        return;
      }
    }
    setUrlError(t.start.errorRoomNotFound);
  };

  const handleRemoveRecent = (code: string) => {
    removeRecentRoom(code);
    setRecentRooms(getRecentRooms());
  };

  const handleOpenDemo = async () => {
    const { room: demoRoom, pin: demoPin } = seedLocalDemoRoom();
    await enterRoom(demoRoom, 'local', demoPin);
  };

  const handleLeaveRoom = () => {
    setActiveRoom(null);
    setUnlockedPin(null);
    setLastSavedFeedback(null);
    setSelectedPlayerId(null);
    setShowMatchModal(false);
    setEditingMatch(null);
    setRematchPreset(null);
    setRecentRooms(getRecentRooms());
    updateUrlRoomParam(null);
  };

  const handleUnlockPin = async (pin: string): Promise<boolean> => {
    if (!activeRoom) return false;
    const ok = await verifyAndSaveRoomPin(activeBackend, activeRoom, pin);
    if (ok) {
      setUnlockedPin(pin);
      setRecentRooms(getRecentRooms());
    }
    return ok;
  };

  const handleLockWriteAccess = () => {
    if (!activeRoom) return;
    void revokeRoomSession(activeBackend, activeRoom.code);
    setUnlockedPin(null);
    setRecentRooms(getRecentRooms());
  };

  const handleAddPlayer = async (name: string, avatar?: string): Promise<Player> => {
    if (!activeRoom || !unlockedPin) throw new Error('Locked');
    return createPlayer(activeBackend, activeRoom.code, unlockedPin, name, avatar);
  };

  const handleUpdatePlayer = async (
    playerId: string,
    newName: string,
    avatar?: string
  ): Promise<void> => {
    if (!activeRoom || !unlockedPin) return;
    await updatePlayer(activeBackend, activeRoom.code, unlockedPin, playerId, newName, avatar);
  };

  const handleSubmitMatch = async (values: {
    winnerId: string;
    loserId: string;
    winnerBallType: BallType;
    loserBallsLeft: number;
    isEightBallFoul: boolean;
    playedAt: number;
  }) => {
    if (!activeRoom || !unlockedPin) return;

    if (editingMatch) {
      await updateMatch(
        activeBackend,
        activeRoom.code,
        unlockedPin,
        editingMatch.matchId,
        {
          ...values,
          previousWinnerBallType: editingMatch.winnerBallType,
        }
      );
      setEditingMatch(null);
      setShowMatchModal(false);
      return;
    }

    const wStats = allTimeAnalytics.statsByPlayerId[values.winnerId];
    const lStats = allTimeAnalytics.statsByPlayerId[values.loserId];
    const expectedDelta = calculateMatchEloDelta(
      wStats?.elo ?? BASE_ELO,
      lStats?.elo ?? BASE_ELO,
      values.loserBallsLeft,
      values.isEightBallFoul
    );

    const created = await createMatch(activeBackend, activeRoom.code, unlockedPin, values);
    const winnerName =
      players.find((p) => p.playerId === values.winnerId)?.name || values.winnerId;
    const loserName =
      players.find((p) => p.playerId === values.loserId)?.name || values.loserId;

    setShowMatchModal(false);
    setRematchPreset(null);
    setLastSavedFeedback({
      matchId: created.matchId,
      winnerId: values.winnerId,
      loserId: values.loserId,
      winnerName,
      loserName,
      eloDelta: expectedDelta,
      winnerBallType: values.winnerBallType,
      isEightBallFoul: values.isEightBallFoul,
    });
  };

  const handleDeleteMatch = async (matchId: string) => {
    if (!activeRoom || !unlockedPin) return;
    const targetMatch = matches.find((m) => m.matchId === matchId);
    await deleteMatch(
      activeBackend,
      activeRoom.code,
      unlockedPin,
      matchId,
      targetMatch?.winnerBallType
    );
    if (lastSavedFeedback?.matchId === matchId) {
      setLastSavedFeedback(null);
    }
  };

  const handleImportBackup = async (payload: RoomExportPayload) => {
    if (!activeRoom || !unlockedPin) {
      throw new Error('Locked');
    }
    return importRoomBackup(activeBackend, activeRoom.code, unlockedPin, payload);
  };

  const handleOpenEditMatch = (match: ComputedMatch) => {
    setRematchPreset(null);
    setEditingMatch(match);
    setShowMatchModal(true);
  };

  const handleOpenRematch = (playerAId: string, playerBId: string) => {
    setEditingMatch(null);
    setRematchPreset({ playerAId, playerBId });
    setShowMatchModal(true);
  };

  const handleOpenNewMatch = () => {
    setEditingMatch(null);
    setRematchPreset(null);
    setShowMatchModal(true);
  };

  return (
    <div className="min-h-screen bg-[#F5F4EF] dark:bg-[#0D1311] text-[#18201D] dark:text-[#F4F2EA] transition-colors duration-150">
      <Header
        t={t}
        lang={lang}
        theme={theme}
        activeRoomCode={activeRoom?.code || null}
        onBackToStart={handleLeaveRoom}
        onToggleLanguage={() => setLang((prev) => (prev === 'de' ? 'en' : 'de'))}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenRules={() => setShowRules(true)}
        onOpenRoomMenu={activeRoom ? () => setShowRoomMenu(true) : undefined}
      />

      {!bootReady ? (
        <div className="max-w-6xl mx-auto px-4 py-16 flex items-center justify-center">
          <div className="text-sm text-[#57635E] dark:text-[#9EB0A8] font-medium">
            {t.start.joining}
          </div>
        </div>
      ) : !activeRoom ? (
        <>
          {urlError && (
            <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4">
              <div
                role="alert"
                className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 px-4 py-3 text-sm text-red-800 dark:text-red-300"
              >
                {urlError}
              </div>
            </div>
          )}
          <StartScreen
            t={t}
            lang={lang}
            backend={defaultBackend}
            fallbackReason={fallbackReason}
            fallbackCode={fallbackCode}
            recentRooms={recentRooms}
            globalStats={globalStats}
            onCreateRoom={handleCreateRoom}
            onCheckOrJoinRoom={handleCheckOrJoinRoom}
            onOpenRecent={handleOpenRecent}
            onRemoveRecent={handleRemoveRecent}
            onOpenDemo={handleOpenDemo}
          />
        </>
      ) : (
        <RoomDashboard
          t={t}
          lang={lang}
          roomCode={activeRoom.code}
          roomPin={unlockedPin || ''}
          hasWriteAccess={hasWriteAccess}
          syncStatus={syncStatus}
          localSyncReason={activeBackend === 'local' ? fallbackCode : undefined}
          timeframe={timeframe}
          analytics={analytics}
          lastSavedFeedback={lastSavedFeedback}
          onChangeTimeframe={setTimeframe}
          onOpenLogMatch={handleOpenNewMatch}
          onOpenRematch={handleOpenRematch}
          onDismissFeedback={() => setLastSavedFeedback(null)}
          onSelectPlayer={(p) => setSelectedPlayerId(p.playerId)}
          onEditMatch={handleOpenEditMatch}
          onDeleteMatch={handleDeleteMatch}
          onOpenUnlockModal={() => setShowUnlockModal(true)}
        />
      )}

      {/* Modals */}
      {showRules && <RulesModal t={t} onClose={() => setShowRules(false)} />}

      {showMatchModal && activeRoom && hasWriteAccess && (
        <MatchModal
          t={t}
          players={players}
          statsByPlayerId={allTimeAnalytics.statsByPlayerId}
          editingMatch={editingMatch}
          rematchPreset={rematchPreset}
          onAddPlayer={handleAddPlayer}
          onSubmit={handleSubmitMatch}
          onClose={() => {
            setShowMatchModal(false);
            setEditingMatch(null);
            setRematchPreset(null);
          }}
        />
      )}

      {selectedPlayer && (
        <PlayerDetailModal
          t={t}
          player={selectedPlayer}
          statsByPlayerId={analytics.statsByPlayerId}
          onClose={() => setSelectedPlayerId(null)}
        />
      )}

      {showUnlockModal && activeRoom && (
        <UnlockPinModal
          t={t}
          roomCode={activeRoom.code}
          onUnlock={handleUnlockPin}
          onClose={() => setShowUnlockModal(false)}
        />
      )}

      {showRoomMenu && activeRoom && (
        <RoomMenuModal
          t={t}
          roomCode={activeRoom.code}
          hasWriteAccess={hasWriteAccess}
          players={players}
          matches={matches}
          onUpdatePlayer={handleUpdatePlayer}
          onAddPlayer={handleAddPlayer}
          onImportBackup={handleImportBackup}
          onLockWriteAccess={handleLockWriteAccess}
          onOpenUnlockModal={() => setShowUnlockModal(true)}
          onLeaveRoom={handleLeaveRoom}
          onClose={() => setShowRoomMenu(false)}
        />
      )}
      <PwaUpdatePrompt t={t} />
    </div>
  );
}
