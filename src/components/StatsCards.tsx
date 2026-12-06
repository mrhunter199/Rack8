import React from 'react';
import { Globe } from 'lucide-react';
import type { GlobalStats, Language, RoomSummaryStats } from '../types';
import type { TranslationDict } from '../i18n/translations';
import { SolidsBallIcon, StripesBallIcon } from './BallBadge';

interface DualBallBarProps {
  solidsPct: number;
  stripesPct: number;
  hasData: boolean;
  heightClass?: string;
  ariaLabel: string;
}

const DualBallBar: React.FC<DualBallBarProps> = ({
  solidsPct,
  stripesPct,
  hasData,
  heightClass = 'h-2.5',
  ariaLabel,
}) => {
  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={`${heightClass} w-full rounded-full bg-[#EAE6DA] dark:bg-white/10 overflow-hidden flex`}
    >
      {hasData && (
        <>
          {solidsPct > 0 && (
            <div
              className="h-full bg-[#C52829] transition-all duration-300"
              style={{ width: `${solidsPct}%` }}
            />
          )}
          {stripesPct > 0 && (
            <div
              className="h-full bg-[#D4820C] transition-all duration-300"
              style={{ width: `${stripesPct}%` }}
            />
          )}
        </>
      )}
    </div>
  );
};

interface RoomStatsCardProps {
  t: TranslationDict;
  lang: Language;
  timeframeLabel: string;
  summary: RoomSummaryStats;
}

export const RoomStatsCard: React.FC<RoomStatsCardProps> = ({
  t,
  lang,
  timeframeLabel,
  summary,
}) => {
  const hasMatches = summary.totalMatches > 0;
  const solidsText = t.room.statsSolidsShare(summary.solidsWinPct, summary.solidsWins);
  const stripesText = t.room.statsStripesShare(summary.stripesWinPct, summary.stripesWins);
  const formattedAvgBalls =
    summary.avgLoserBallsLeft !== null
      ? new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-US', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }).format(summary.avgLoserBallsLeft)
      : '—';

  return (
    <section
      aria-label={t.room.statsTitle}
      className="club-card rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 space-y-3"
    >
      {/* Header Row */}
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="font-bold text-sm sm:text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA] truncate">
            {t.room.statsTitle}
          </h2>
          <span className="text-xs text-[#57635E] dark:text-[#9EB0A8] whitespace-nowrap">
            · {timeframeLabel}
          </span>
        </div>
        <span className="font-mono text-xs sm:text-sm font-bold tabular-nums text-[#0F3D2E] dark:text-[#D9B066] whitespace-nowrap shrink-0">
          {t.room.matchesCount(summary.totalMatches)}
        </span>
      </div>

      {hasMatches ? (
        <>
          {/* Solids vs. Stripes Comparison */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#18201D] dark:text-[#F4F2EA] min-w-0">
                <SolidsBallIcon size={16} number={3} />
                <span className="truncate">{solidsText}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#18201D] dark:text-[#F4F2EA] min-w-0">
                <span className="truncate">{stripesText}</span>
                <StripesBallIcon size={16} number={11} />
              </span>
            </div>
            <DualBallBar
              solidsPct={summary.solidsWinPct}
              stripesPct={summary.stripesWinPct}
              hasData={hasMatches}
              heightClass="h-2.5"
              ariaLabel={`${solidsText} · ${stripesText}`}
            />
          </div>

          {/* Secondary Metrics Row (unboxed, hairline divider) */}
          <div className="pt-2.5 border-t border-[#EAE6DA] dark:border-[#B6D6C6]/10 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-xs">
            <div className="flex items-baseline gap-2">
              <span className="text-[#57635E] dark:text-[#9EB0A8]">
                {t.room.statsAvgBallsLeft}
              </span>
              <span className="font-mono font-bold tabular-nums text-[#18201D] dark:text-[#F4F2EA]">
                {formattedAvgBalls}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-[#57635E] dark:text-[#9EB0A8]">
                {t.room.statsFoulWins}
              </span>
              <span className="font-mono font-bold tabular-nums text-[#18201D] dark:text-[#F4F2EA]">
                {t.room.statsFoulValue(summary.foulWins, summary.foulWinPct)}
              </span>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-2">
          <DualBallBar
            solidsPct={0}
            stripesPct={0}
            hasData={false}
            heightClass="h-2"
            ariaLabel={t.room.statsEmptyHint}
          />
          <p className="text-xs text-[#57635E] dark:text-[#9EB0A8]">{t.room.statsEmptyHint}</p>
        </div>
      )}
    </section>
  );
};

interface GlobalStatsCardProps {
  t: TranslationDict;
  lang: Language;
  stats: GlobalStats;
}

export const GlobalStatsCard: React.FC<GlobalStatsCardProps> = ({ t, lang, stats }) => {
  const hasMatches = stats.totalMatches > 0;
  const totalColorWins = stats.solidsWins + stats.stripesWins;
  const solidsPct =
    totalColorWins > 0 ? Math.round((stats.solidsWins / totalColorWins) * 100) : 0;
  const stripesPct = totalColorWins > 0 ? 100 - solidsPct : 0;

  const formattedTotal = new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-US').format(
    stats.totalMatches
  );
  const solidsLabel = t.globalStats.solidsPct(solidsPct);
  const stripesLabel = t.globalStats.stripesPct(stripesPct);

  return (
    <section
      aria-label={t.globalStats.title}
      className="club-card rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#0F3D2E]/[0.07] dark:bg-[#C89D54]/[0.12] border border-[#0F3D2E]/12 dark:border-[#C89D54]/22 flex items-center justify-center shrink-0 text-[#0F3D2E] dark:text-[#D9B066]">
          <Globe className="w-[18px] h-[18px]" />
        </div>
        <div className="min-w-0">
          <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-0.5">
            <h2 className="font-bold text-sm sm:text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {t.globalStats.title}
            </h2>
            <span className="font-mono text-sm font-bold tabular-nums text-[#0F3D2E] dark:text-[#D9B066]">
              {t.globalStats.matchesTracked(formattedTotal, stats.totalMatches)}
            </span>
          </div>
          <p className="text-xs text-[#57635E] dark:text-[#9EB0A8] truncate">
            {t.globalStats.subtitle}
          </p>
        </div>
      </div>

      <div className="w-full sm:w-64 md:w-72 shrink-0 space-y-1.5">
        {hasMatches ? (
          <>
            <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-[#18201D] dark:text-[#F4F2EA]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <SolidsBallIcon size={15} number={3} />
                <span>{solidsLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span>{stripesLabel}</span>
                <StripesBallIcon size={15} number={11} />
              </span>
            </div>
            <DualBallBar
              solidsPct={solidsPct}
              stripesPct={stripesPct}
              hasData={hasMatches}
              heightClass="h-2"
              ariaLabel={`${solidsLabel} · ${stripesLabel}`}
            />
          </>
        ) : (
          <>
            <div className="text-xs text-[#57635E] dark:text-[#9EB0A8] sm:text-right">
              {t.globalStats.emptyHint}
            </div>
            <DualBallBar
              solidsPct={0}
              stripesPct={0}
              hasData={false}
              heightClass="h-1.5"
              ariaLabel={t.globalStats.emptyHint}
            />
          </>
        )}
      </div>
    </section>
  );
};
