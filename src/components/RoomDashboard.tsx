import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Cloud,
  CloudOff,
  CloudUpload,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type {
  ComputedMatch,
  Language,
  LastSavedMatchFeedback,
  PlayerStats,
  RoomAnalytics,
  SyncStatus,
  Timeframe,
} from '../types';
import { formatMatchDate, type TranslationDict } from '../i18n/translations';
import { SolidsBallIcon, StripesBallIcon } from './BallBadge';
import { PlayerAvatar } from './PlayerAvatar';
import { RoomStatsCard } from './StatsCards';

interface RoomDashboardProps {
  t: TranslationDict;
  lang: Language;
  roomCode: string;
  roomPin: string;
  hasWriteAccess: boolean;
  syncStatus: SyncStatus;
  localSyncReason?: string;
  timeframe: Timeframe;
  analytics: RoomAnalytics;
  lastSavedFeedback: LastSavedMatchFeedback | null;
  onChangeTimeframe: (tf: Timeframe) => void;
  onOpenLogMatch: () => void;
  onOpenRematch: (playerAId: string, playerBId: string) => void;
  onDismissFeedback: () => void;
  onSelectPlayer: (player: PlayerStats) => void;
  onEditMatch: (match: ComputedMatch) => void;
  onDeleteMatch: (matchId: string) => Promise<void>;
  onOpenUnlockModal: () => void;
}

export const RoomDashboard: React.FC<RoomDashboardProps> = ({
  t,
  lang,
  roomCode,
  roomPin,
  hasWriteAccess,
  syncStatus,
  localSyncReason,
  timeframe,
  analytics,
  lastSavedFeedback,
  onChangeTimeframe,
  onOpenLogMatch,
  onOpenRematch,
  onDismissFeedback,
  onSelectPlayer,
  onEditMatch,
  onDeleteMatch,
  onOpenUnlockModal,
}) => {
  const [mobileTab, setMobileTab] = useState<'leaderboard' | 'history'>('leaderboard');
  const [showPin, setShowPin] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleCopyInviteLink = async () => {
    const base = `${window.location.origin}${window.location.pathname}`;
    const url = hasWriteAccess
      ? `${base}?room=${encodeURIComponent(roomCode)}&pin=${encodeURIComponent(roomPin)}`
      : `${base}?room=${encodeURIComponent(roomCode)}`;

    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      const el = document.createElement('textarea');
      el.value = url;
      el.setAttribute('readonly', '');
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const handleConfirmDelete = async (matchId: string) => {
    if (deletingId) return;
    setDeletingId(matchId);
    try {
      await onDeleteMatch(matchId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const renderSyncIndicator = () => {
    if (syncStatus === 'offline') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6422] dark:text-[#D9B066]">
          <CloudOff className="w-3.5 h-3.5 shrink-0" />
          <span>{t.room.syncOffline}</span>
        </span>
      );
    }
    if (syncStatus === 'pending') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6422] dark:text-[#D9B066]">
          <CloudUpload className="w-3.5 h-3.5 shrink-0" />
          <span>{t.room.syncPending}</span>
        </span>
      );
    }
    if (syncStatus === 'local_demo') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57635E] dark:text-[#9EB0A8]">
          <Cloud className="w-3.5 h-3.5 shrink-0" />
          <span>
            {t.room.syncLocalDemo}
            {roomCode !== 'BREAK-08' && localSyncReason ? ` (${localSyncReason})` : ''}
          </span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F3D2E] dark:text-[#73C4A4]">
        <Cloud className="w-3.5 h-3.5 shrink-0" />
        <span>{t.room.syncSynced}</span>
      </span>
    );
  };

  const getPlayerName = (playerId: string) =>
    analytics.statsByPlayerId[playerId]?.name || playerId;

  const getPlayerAvatar = (playerId: string) =>
    analytics.statsByPlayerId[playerId]?.avatar;

  const timeframes: Array<{ id: Timeframe; label: string }> = [
    { id: 'today', label: t.room.timeframeToday },
    { id: 'week', label: t.room.timeframeWeek },
    { id: 'all', label: t.room.timeframeAll },
  ];

  const activeTimeframeLabel =
    timeframes.find((tf) => tf.id === timeframe)?.label || t.room.timeframeAll;

  const renderLeaderboard = () => (
    <section aria-label={t.room.leaderboardTitle} className="space-y-3">
      <div className="flex items-baseline justify-between gap-2 px-0.5">
        <h2 className="font-bold text-base sm:text-lg tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
          {t.room.leaderboardTitle}
        </h2>
        <span className="text-xs font-mono tabular-nums text-[#57635E] dark:text-[#9EB0A8]">
          {t.room.playersCount(analytics.leaderboard.length)} ·{' '}
          {t.room.matchesCount(analytics.totalMatches)}
        </span>
      </div>

      {analytics.leaderboard.length === 0 ? (
        <div className="club-card rounded-2xl p-8 text-center space-y-2">
          <p className="font-bold text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
            {t.room.emptyLeaderboardTitle}
          </p>
          <p className="text-sm text-[#57635E] dark:text-[#9EB0A8]">
            {t.room.emptyLeaderboardDesc}
          </p>
        </div>
      ) : (
        <div className="club-card rounded-2xl divide-y divide-[#EAE6DA] dark:divide-[#B6D6C6]/10 overflow-hidden">
          {analytics.leaderboard.map((player, index) => {
            const isUnranked = player.matchesPlayed === 0;
            const rank = index + 1;
            const isLeader = !isUnranked && rank === 1;
            const deltaText =
              player.eloDeltaNet > 0
                ? `+${player.eloDeltaNet}`
                : player.eloDeltaNet < 0
                ? `${player.eloDeltaNet}`
                : '±0';
            return (
              <button
                key={player.playerId}
                type="button"
                onClick={() => onSelectPlayer(player)}
                className={`w-full min-h-[66px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  isLeader
                    ? 'bg-[#C89D54]/[0.06] dark:bg-[#C89D54]/[0.07] hover:bg-[#C89D54]/[0.11] dark:hover:bg-[#C89D54]/[0.11]'
                    : isUnranked
                    ? 'opacity-75 hover:opacity-100 hover:bg-[#F5F4EF]/85 dark:hover:bg-white/[0.03]'
                    : 'hover:bg-[#F5F4EF]/85 dark:hover:bg-white/[0.03] active:bg-[#ECE9DF] dark:active:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 font-mono text-sm font-bold tabular-nums text-center shrink-0 ${
                      isLeader
                        ? 'text-[#9C7430] dark:text-[#D9B066]'
                        : 'text-[#73807B] dark:text-[#7E928A]'
                    }`}
                  >
                    {isUnranked ? '–' : `#${rank}`}
                  </span>
                  <PlayerAvatar name={player.name} avatar={player.avatar} size="md" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm sm:text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA] truncate">
                      {player.name}
                    </div>
                    {isUnranked ? (
                      <div className="text-xs text-[#73807B] dark:text-[#7E928A] mt-0.5">
                        {t.room.noMatchesYet}
                      </div>
                    ) : (
                      <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs text-[#57635E] dark:text-[#9EB0A8] font-mono tabular-nums mt-0.5">
                        <span>
                          {player.wins}
                          {t.room.winShort}–{player.losses}
                          {t.room.lossShort}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{player.winRate}%</span>
                        {player.solidsWinRate !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <SolidsBallIcon size={14} number={3} />
                              <span>{player.solidsWinRate}%</span>
                            </span>
                          </>
                        )}
                        {player.stripesWinRate !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <StripesBallIcon size={14} number={11} />
                              <span>{player.stripesWinRate}%</span>
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {isUnranked ? (
                    <div className="text-right">
                      <div className="font-mono tabular-nums text-base font-bold text-[#73807B] dark:text-[#7E928A]">
                        –
                      </div>
                      <div className="text-xs font-medium text-[#73807B] dark:text-[#7E928A]">
                        {t.room.unranked}
                      </div>
                    </div>
                  ) : (
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-base font-bold text-[#18201D] dark:text-[#F4F2EA]">
                        {player.elo}
                      </div>
                      <div
                        className={`text-xs font-medium ${
                          player.eloDeltaNet > 0
                            ? 'text-[#0F5A3F] dark:text-[#66C79F]'
                            : player.eloDeltaNet < 0
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-[#73807B] dark:text-[#7E928A]'
                        }`}
                      >
                        {deltaText}
                      </div>
                    </div>
                  )}
                  <ChevronRight className="w-4 h-4 text-[#8C9893] shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );

  const renderHistory = () => (
    <section aria-label={t.room.historyTitle} className="space-y-3">
      <div className="flex items-baseline justify-between gap-2 px-0.5">
        <h2 className="font-bold text-base sm:text-lg tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
          {t.room.historyTitle}
        </h2>
        <span className="text-xs font-mono tabular-nums text-[#57635E] dark:text-[#9EB0A8]">
          {t.room.matchesCount(analytics.computedMatches.length)}
        </span>
      </div>

      {analytics.computedMatches.length === 0 ? (
        <div className="club-card rounded-2xl p-8 text-center space-y-2">
          <p className="font-bold text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
            {timeframe === 'all' ? t.room.emptyHistoryTitle : t.room.noMatchesInTimeframe}
          </p>
          {timeframe === 'all' && (
            <p className="text-sm text-[#57635E] dark:text-[#9EB0A8]">
              {t.room.emptyHistoryDesc}
            </p>
          )}
        </div>
      ) : (
        <div className="club-card rounded-2xl divide-y divide-[#EAE6DA] dark:divide-[#B6D6C6]/10 overflow-hidden">
          {analytics.computedMatches.map((match) => {
            const winnerName = getPlayerName(match.winnerId);
            const loserName = getPlayerName(match.loserId);
            const winnerAvatar = getPlayerAvatar(match.winnerId);
            const loserAvatar = getPlayerAvatar(match.loserId);
            const isConfirming = confirmDeleteId === match.matchId;

            return (
              <article key={match.matchId} className="px-4 py-3.5 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="mt-0.5 shrink-0">
                      {match.winnerBallType === 'solids' ? (
                        <SolidsBallIcon size={23} number={3} />
                      ) : (
                        <StripesBallIcon size={23} number={11} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-1.5 text-sm sm:text-base leading-snug text-[#18201D] dark:text-[#F4F2EA]">
                        <span className="inline-flex items-center gap-1.5 font-bold">
                          <PlayerAvatar name={winnerName} avatar={winnerAvatar} size="xs" />
                          <span>{winnerName}</span>
                        </span>
                        <span className="text-[#73807B] dark:text-[#869B95] text-xs font-medium">
                          vs
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#46534E] dark:text-[#B6C7BF]">
                          <PlayerAvatar name={loserName} avatar={loserAvatar} size="xs" />
                          <span>{loserName}</span>
                        </span>
                      </div>
                      <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs text-[#57635E] dark:text-[#9EB0A8] mt-1">
                        <span>
                          {match.winnerBallType === 'solids' ? t.balls.solids : t.balls.stripes}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{t.room.ballsLeft(match.loserBallsLeft)}</span>
                        {match.isEightBallFoul && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#8C6422] dark:text-[#D9B066] font-medium">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              {t.room.eightBallFoulShort}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{formatMatchDate(match.playedAt, lang)}</span>
                        {match.hasPendingWrites && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#8C6422] dark:text-[#D9B066] font-medium">
                              {t.room.pendingTag}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="font-mono text-sm font-bold tabular-nums text-[#0F5A3F] dark:text-[#66C79F] shrink-0">
                    +{match.eloDelta}
                  </div>
                </div>

                {/* Edit & 2-Step Delete Controls (Unlocked users only) */}
                {hasWriteAccess && (
                  <div className="flex items-center justify-end gap-1 pt-0.5">
                    {isConfirming ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#57635E] dark:text-[#9EB0A8] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 cursor-pointer"
                        >
                          {t.room.cancelDelete}
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === match.matchId}
                          onClick={() => void handleConfirmDelete(match.matchId)}
                          className="min-h-[36px] px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {t.room.confirmDeleteMatch}
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditMatch(match)}
                          aria-label={`${t.room.editMatch}: ${winnerName} vs ${loserName}`}
                          className="min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium text-[#57635E] dark:text-[#9EB0A8] hover:text-[#18201D] dark:hover:text-[#F4F2EA] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{t.room.editMatch}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(match.matchId)}
                          aria-label={`${t.room.deleteMatch}: ${winnerName} vs ${loserName}`}
                          className="min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium text-[#57635E] dark:text-[#9EB0A8] hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t.room.deleteMatch}</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );

  return (
    <>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-3.5 pb-24 lg:pb-12 space-y-4 sm:space-y-5">
        {/* Room Context Bar: Sync Status + Share Link + PIN Eye */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">{renderSyncIndicator()}</div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {hasWriteAccess && (
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? t.room.hidePin : t.room.showPin}
                className="min-h-[40px] px-2.5 sm:px-3 rounded-xl border border-[#DFDAD0] dark:border-[#B6D6C6]/14 bg-[#FDFCFA] dark:bg-[#141F1B] hover:bg-[#ECE9DF] dark:hover:bg-[#1B2B25] text-xs font-medium text-[#18201D] dark:text-[#F4F2EA] inline-flex items-center gap-1.5 shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showPin ? (
                  <>
                    <EyeOff className="w-4 h-4 text-[#57635E] dark:text-[#9EB0A8]" />
                    <span className="font-mono tabular-nums font-bold tracking-wider">
                      {t.room.pinLabel}: {roomPin}
                    </span>
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4 text-[#57635E] dark:text-[#9EB0A8]" />
                    <span>{t.room.pinLabel}</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleCopyInviteLink()}
              className="min-h-[40px] px-2.5 sm:px-3 rounded-xl border border-[#DFDAD0] dark:border-[#B6D6C6]/14 bg-[#FDFCFA] dark:bg-[#141F1B] hover:bg-[#ECE9DF] dark:hover:bg-[#1B2B25] text-xs font-medium text-[#18201D] dark:text-[#F4F2EA] inline-flex items-center gap-1.5 shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-[#0F5A3F] dark:text-[#66C79F]" />
                  <span className="text-[#0F3D2E] dark:text-[#73C4A4] font-semibold">
                    {t.room.linkCopied}
                  </span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-[#57635E] dark:text-[#9EB0A8]" />
                  <span>{t.room.shareLink}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Spectator Mode Notice */}
        {!hasWriteAccess && (
          <div className="club-card rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-[#3F4B46] dark:text-[#C5D2CC]">
              <Lock className="w-4 h-4 text-[#8C6422] dark:text-[#D9B066] shrink-0" />
              <span>{t.room.spectatorBanner}</span>
            </div>
            <button
              type="button"
              onClick={onOpenUnlockModal}
              className="min-h-[44px] px-4 rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{t.room.unlockWriteButton}</span>
            </button>
          </div>
        )}

        {/* Post-Save Elo Confirmation & Quick-Rematch Banner */}
        {lastSavedFeedback && (
          <div
            role="status"
            className="rounded-2xl bg-[#0F3D2E]/[0.08] dark:bg-[#1B684E]/20 border border-[#0F3D2E]/20 dark:border-[#C89D54]/30 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="font-mono font-bold text-sm sm:text-base text-[#0F3D2E] dark:text-[#F4F2EA] tabular-nums">
                {t.room.savedToastTitle(
                  lastSavedFeedback.winnerName,
                  lastSavedFeedback.eloDelta
                )}
              </div>
              <div className="text-xs text-[#375349] dark:text-[#C4D6CE]">
                {t.room.savedToastSub(lastSavedFeedback.loserName)}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {hasWriteAccess && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenRematch(lastSavedFeedback.winnerId, lastSavedFeedback.loserId)
                  }
                  className="min-h-[40px] px-4 rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.room.rematchButton}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onDismissFeedback}
                aria-label={t.room.dismiss}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#0F3D2E] dark:text-[#D3E3DC] hover:bg-[#0F3D2E]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Controls Row: Timeframe Filter Tabs + Desktop Primary CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Timeframe filter"
            className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#ECE9DF] dark:bg-[#0A100E] border border-[#E1DCD0] dark:border-[#B6D6C6]/10"
          >
            {timeframes.map((tf) => {
              const active = timeframe === tf.id;
              return (
                <button
                  key={tf.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeTimeframe(tf.id)}
                  className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#FDFCFA] dark:bg-[#1B2B25] text-[#0F3D2E] dark:text-[#FAF8F2] shadow-2xs ring-1 ring-[#E2DDD0] dark:ring-[#C89D54]/25'
                      : 'text-[#57635E] dark:text-[#9EB0A8] hover:text-[#18201D] dark:hover:text-[#F4F2EA]'
                  }`}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>

          {/* Desktop Primary Action CTA */}
          <div className="hidden lg:block">
            <button
              type="button"
              disabled={!hasWriteAccess}
              onClick={onOpenLogMatch}
              title={!hasWriteAccess ? t.room.spectatorLockedHint : undefined}
              className="min-h-[46px] px-5 rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-sm inline-flex items-center gap-2 shadow-[0_8px_18px_-10px_rgba(15,61,46,0.6)] ring-1 ring-inset ring-white/12 transition-all duration-150 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span>{t.room.logMatchCta}</span>
            </button>
          </div>
        </div>

        {/* Room Statistics Card (dynamically bound to active timeframe filter) */}
        <RoomStatsCard
          t={t}
          lang={lang}
          timeframeLabel={activeTimeframeLabel}
          summary={analytics.summary}
        />

        {/* Desktop 2-Column Content Split / Mobile Tabbed Content */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">{renderLeaderboard()}</div>
          <div className="lg:col-span-5">{renderHistory()}</div>
        </div>

        <div className="lg:hidden">
          {mobileTab === 'leaderboard' ? renderLeaderboard() : renderHistory()}
        </div>
      </main>

      {/* Mobile Fixed Bottom Bar (60px height; combined with 56px header = 116px < 15% of 844px) */}
      <nav
        aria-label="Room navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#F5F4EF]/95 dark:bg-[#0D1311]/95 backdrop-blur-md border-t border-[#E3DFD3] dark:border-[#B6D6C6]/12 pb-safe"
      >
        <div className="max-w-lg mx-auto h-[60px] px-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileTab('leaderboard')}
            aria-current={mobileTab === 'leaderboard' ? 'page' : undefined}
            className={`min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              mobileTab === 'leaderboard'
                ? 'text-[#0F3D2E] dark:text-[#D9B066] font-semibold'
                : 'text-[#57635E] dark:text-[#9EB0A8]'
            }`}
          >
            <Trophy className="w-5 h-5" />
            <span className="text-[11px] leading-none whitespace-nowrap">
              {t.room.tabLeaderboard}
            </span>
          </button>

          <button
            type="button"
            onClick={hasWriteAccess ? onOpenLogMatch : onOpenUnlockModal}
            aria-label={hasWriteAccess ? t.room.logMatchCta : t.room.unlockWriteButton}
            className={`min-h-[44px] px-4 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
              hasWriteAccess
                ? 'bg-[#0F3D2E] hover:bg-[#14533E] dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] shadow-sm'
                : 'bg-[#E5E1D5] dark:bg-white/10 text-[#3F4B46] dark:text-[#C5D2CC]'
            }`}
          >
            {hasWriteAccess ? (
              <>
                <Plus className="w-4 h-4 shrink-0" />
                <span>{t.room.logMatchCta}</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 shrink-0" />
                <span>{t.room.pinLabel}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('history')}
            aria-current={mobileTab === 'history' ? 'page' : undefined}
            className={`min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              mobileTab === 'history'
                ? 'text-[#0F3D2E] dark:text-[#D9B066] font-semibold'
                : 'text-[#57635E] dark:text-[#9EB0A8]'
            }`}
          >
            <History className="w-5 h-5" />
            <span className="text-[11px] leading-none whitespace-nowrap">
              {t.room.tabHistory}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
