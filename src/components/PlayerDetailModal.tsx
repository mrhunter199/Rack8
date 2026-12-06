import React from 'react';
import { Award, Flame, ShieldAlert, Sparkles, Target, X } from 'lucide-react';
import type { PlayerBadgeId, PlayerStats } from '../types';
import type { TranslationDict } from '../i18n/translations';
import { SolidsBallIcon, StripesBallIcon } from './BallBadge';
import { PlayerAvatar } from './PlayerAvatar';

interface PlayerDetailModalProps {
  t: TranslationDict;
  player: PlayerStats;
  statsByPlayerId: Record<string, PlayerStats>;
  onClose: () => void;
}

function BadgeIcon({ id }: { id: PlayerBadgeId }) {
  switch (id) {
    case 'solids_king':
      return <SolidsBallIcon size={20} number={1} />;
    case 'stripes_king':
      return <StripesBallIcon size={20} number={9} />;
    case 'lucky_charm':
      return <Sparkles className="w-4 h-4 text-[#9C7430] dark:text-[#D9B066]" />;
    case 'table_cleaner':
      return <Award className="w-4 h-4 text-[#0F3D2E] dark:text-[#66C79F]" />;
    case 'hot_streak':
      return <Flame className="w-4 h-4 text-orange-600 dark:text-orange-400" />;
  }
}

export const PlayerDetailModal: React.FC<PlayerDetailModalProps> = ({
  t,
  player,
  statsByPlayerId,
  onClose,
}) => {
  const nemesisStats = player.nemesis
    ? statsByPlayerId[player.nemesis.opponentId]
    : undefined;
  const nemesisName = player.nemesis
    ? nemesisStats?.name || player.nemesis.opponentId
    : null;
  const victimStats = player.favoriteVictim
    ? statsByPlayerId[player.favoriteVictim.opponentId]
    : undefined;
  const victimName = player.favoriteVictim
    ? victimStats?.name || player.favoriteVictim.opponentId
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#070B0A]/65 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${player.name} — ${t.playerDetail.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl club-card overflow-hidden">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#D5CFC2] dark:bg-white/15" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EAE6DA] dark:border-[#B6D6C6]/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <PlayerAvatar name={player.name} avatar={player.avatar} size="lg" />
            <div className="min-w-0">
              <p className="text-xs text-[#57635E] dark:text-[#9EB0A8]">{t.playerDetail.title}</p>
              <h2 className="font-extrabold text-xl tracking-tight text-[#18201D] dark:text-[#F4F2EA] truncate">
                {player.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.playerDetail.close}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#57635E] dark:text-[#9EB0A8] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Key KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#EAE6DA] dark:border-[#B6D6C6]/10 p-3">
              <div className="text-xs text-[#57635E] dark:text-[#9EB0A8]">
                {t.playerDetail.eloLabel}
              </div>
              <div className="font-mono font-bold text-xl tabular-nums text-[#18201D] dark:text-[#F4F2EA] mt-0.5">
                {player.elo}
              </div>
            </div>
            <div className="rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#EAE6DA] dark:border-[#B6D6C6]/10 p-3">
              <div className="text-xs text-[#57635E] dark:text-[#9EB0A8]">
                {t.playerDetail.recordLabel}
              </div>
              <div className="font-mono font-bold text-xl tabular-nums text-[#18201D] dark:text-[#F4F2EA] mt-0.5">
                {player.wins}–{player.losses}
              </div>
            </div>
            <div className="rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#EAE6DA] dark:border-[#B6D6C6]/10 p-3">
              <div className="text-xs text-[#57635E] dark:text-[#9EB0A8]">
                {t.playerDetail.winRateLabel}
              </div>
              <div className="font-mono font-bold text-xl tabular-nums text-[#0F3D2E] dark:text-[#D9B066] mt-0.5">
                {player.winRate}%
              </div>
            </div>
            <div className="rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#EAE6DA] dark:border-[#B6D6C6]/10 p-3">
              <div className="text-xs text-[#57635E] dark:text-[#9EB0A8]">
                {t.playerDetail.avgBallsLossLabel}
              </div>
              <div className="font-mono font-bold text-xl tabular-nums text-[#18201D] dark:text-[#F4F2EA] mt-0.5">
                {player.avgBallsLeftOnLoss !== null ? player.avgBallsLeftOnLoss.toFixed(1) : '—'}
              </div>
            </div>
          </div>

          {/* Color Winrate Split */}
          <section className="space-y-3">
            <h3 className="font-bold text-sm tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {t.playerDetail.colorSplitTitle}
            </h3>

            <div className="space-y-3">
              {/* Solids */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2 font-medium text-[#18201D] dark:text-[#F4F2EA]">
                    <SolidsBallIcon size={21} number={3} />
                    <span>
                      {t.balls.solids} ({t.balls.solidsRange})
                    </span>
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#18201D] dark:text-[#F4F2EA]">
                    {player.solidsWinRate !== null
                      ? t.playerDetail.colorLine(
                          player.solidsWinRate,
                          player.solidsWins,
                          player.solidsGames
                        )
                      : t.playerDetail.noColorGames}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EAE6DA] dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#C52829] transition-all duration-300"
                    style={{ width: `${player.solidsWinRate ?? 0}%` }}
                  />
                </div>
              </div>

              {/* Stripes */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2 font-medium text-[#18201D] dark:text-[#F4F2EA]">
                    <StripesBallIcon size={21} number={11} />
                    <span>
                      {t.balls.stripes} ({t.balls.stripesRange})
                    </span>
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#18201D] dark:text-[#F4F2EA]">
                    {player.stripesWinRate !== null
                      ? t.playerDetail.colorLine(
                          player.stripesWinRate,
                          player.stripesWins,
                          player.stripesGames
                        )
                      : t.playerDetail.noColorGames}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EAE6DA] dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#D4820C] transition-all duration-300"
                    style={{ width: `${player.stripesWinRate ?? 0}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Nemesis & Favorite Victim */}
          <section className="space-y-3 pt-1 border-t border-[#EAE6DA] dark:border-[#B6D6C6]/10">
            <h3 className="font-bold text-sm tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {t.playerDetail.rivalsTitle}
            </h3>

            {player.nemesis || player.favoriteVictim ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {player.nemesis && nemesisName && (
                  <div className="rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#EAE6DA] dark:border-[#B6D6C6]/10 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.playerDetail.nemesisLabel}</span>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <PlayerAvatar
                        name={nemesisName}
                        avatar={nemesisStats?.avatar}
                        size="sm"
                      />
                      <div className="font-bold text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA] truncate">
                        {nemesisName}
                      </div>
                    </div>
                    <div className="font-mono text-xs tabular-nums text-[#57635E] dark:text-[#9EB0A8]">
                      {player.nemesis.winRate}% · {player.nemesis.wins}–{player.nemesis.losses}
                    </div>
                  </div>
                )}

                {player.favoriteVictim && victimName && (
                  <div className="rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#EAE6DA] dark:border-[#B6D6C6]/10 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#0F5A3F] dark:text-[#66C79F]">
                      <Target className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.playerDetail.favoriteVictimLabel}</span>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <PlayerAvatar
                        name={victimName}
                        avatar={victimStats?.avatar}
                        size="sm"
                      />
                      <div className="font-bold text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA] truncate">
                        {victimName}
                      </div>
                    </div>
                    <div className="font-mono text-xs tabular-nums text-[#57635E] dark:text-[#9EB0A8]">
                      {player.favoriteVictim.winRate}% · {player.favoriteVictim.wins}–
                      {player.favoriteVictim.losses}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-[#57635E] dark:text-[#9EB0A8]">
                {t.playerDetail.rivalsNeedMore}
              </p>
            )}
          </section>

          {/* Badges */}
          <section className="space-y-3 pt-1 border-t border-[#EAE6DA] dark:border-[#B6D6C6]/10">
            <h3 className="font-bold text-sm tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {t.playerDetail.badgesTitle}
            </h3>

            {player.badges.length > 0 ? (
              <div className="space-y-2">
                {player.badges.map((badgeId) => {
                  const info = t.playerDetail.badgeInfo[badgeId];
                  return (
                    <div
                      key={badgeId}
                      className="flex items-center gap-3 rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#EAE6DA] dark:border-[#B6D6C6]/10 px-3.5 py-2.5"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#FDFCFA] dark:bg-[#192822] border border-[#E3DFD3] dark:border-[#B6D6C6]/12 flex items-center justify-center shrink-0">
                        <BadgeIcon id={badgeId} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#18201D] dark:text-[#F4F2EA]">
                          {info.label}
                        </div>
                        <div className="text-xs text-[#57635E] dark:text-[#9EB0A8]">
                          {info.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-[#57635E] dark:text-[#9EB0A8]">
                {t.playerDetail.noBadgesYet}
              </p>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EAE6DA] dark:border-[#B6D6C6]/10 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl bg-[#ECE9DF] hover:bg-[#E1DDD0] dark:bg-white/10 dark:hover:bg-white/15 text-[#18201D] dark:text-[#F4F2EA] font-semibold text-sm transition-colors cursor-pointer"
          >
            {t.playerDetail.close}
          </button>
        </div>
      </div>
    </div>
  );
};
