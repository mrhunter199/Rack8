import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  KeyRound,
  Lock,
  Plus,
  Share2,
  Trash2,
  Trophy,
  WifiOff,
} from 'lucide-react';
import type { GlobalStats, Language, RecentRoom, StorageBackend } from '../types';
import type { TranslationDict } from '../i18n/translations';
import type { FirebaseFallbackReason } from '../services/firebase';
import { isValidPin, isValidRoomCode, normalizeRoomCode } from '../utils/elo';
import { EightBallIcon } from './BallBadge';
import { PWAInstallButton } from './PWAInstallButton';
import { GlobalStatsCard } from './StatsCards';

interface StartScreenProps {
  t: TranslationDict;
  lang: Language;
  backend: StorageBackend;
  fallbackReason?: FirebaseFallbackReason;
  fallbackCode?: string;
  recentRooms: RecentRoom[];
  globalStats: GlobalStats;
  onCreateRoom: (code: string, pin: string) => Promise<void>;
  onCheckOrJoinRoom: (code: string, pin: string) => Promise<'joined' | 'not_found'>;
  onOpenRecent: (room: RecentRoom) => Promise<void>;
  onRemoveRecent: (code: string) => void;
  onOpenDemo: () => Promise<void>;
}

const HIGHLIGHT_ICONS = [Share2, Trophy, WifiOff];

export const StartScreen: React.FC<StartScreenProps> = ({
  t,
  lang,
  backend,
  fallbackReason,
  fallbackCode,
  recentRooms,
  globalStats,
  onCreateRoom,
  onCheckOrJoinRoom,
  onOpenRecent,
  onRemoveRecent,
  onOpenDemo,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [pendingCreateCode, setPendingCreateCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const pinInputRef = useRef<HTMLInputElement>(null);

  const cleanPin = pinInput.trim();
  const hasValidPin = isValidPin(cleanPin);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy || isCreating) return;
    setError(null);

    const normalized = normalizeRoomCode(codeInput);
    if (!isValidRoomCode(normalized)) {
      setPendingCreateCode(null);
      setError(t.start.errorInvalidCode);
      return;
    }

    if (cleanPin.length > 0 && !hasValidPin) {
      setError(t.start.errorInvalidPin);
      return;
    }

    if (pendingCreateCode === normalized && hasValidPin) {
      await handleConfirmCreate();
      return;
    }

    setIsBusy(true);
    try {
      const outcome = await onCheckOrJoinRoom(normalized, cleanPin);
      if (outcome === 'not_found') {
        setPendingCreateCode(normalized);
        if (!hasValidPin) {
          setTimeout(() => pinInputRef.current?.focus(), 0);
        }
      } else {
        setPendingCreateCode(null);
      }
    } catch (err: unknown) {
      setPendingCreateCode(null);
      const code = (err as { code?: string })?.code;
      if (code === 'WRONG_PIN') setError(t.start.errorWrongPin);
      else if (code === 'INVALID_CODE') setError(t.start.errorInvalidCode);
      else if (code === 'INVALID_PIN') setError(t.start.errorInvalidPin);
      else setError(t.start.errorGeneric);
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmCreate = async () => {
    if (!pendingCreateCode || isCreating || isBusy) return;
    setError(null);

    if (!hasValidPin) {
      setError(t.start.errorInvalidPin);
      pinInputRef.current?.focus();
      return;
    }

    setIsCreating(true);
    try {
      await onCreateRoom(pendingCreateCode, cleanPin);
      setPendingCreateCode(null);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'ROOM_EXISTS') setError(t.start.errorRoomExists);
      else if (code === 'INVALID_CODE') setError(t.start.errorInvalidCode);
      else if (code === 'INVALID_PIN') setError(t.start.errorInvalidPin);
      else setError(t.start.errorGeneric);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Main 2-Column Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* Left Column: Clean Title + Unified Smart Entry Form + Recently Visited Rooms */}
        <section className="lg:col-span-7 space-y-5">
          {/* Direct, airy title & subtitle directly on the page canvas */}
          <div className="space-y-1.5 px-0.5">
            <h1 className="font-extrabold text-3xl sm:text-4xl tracking-tight text-[#18201D] dark:text-[#F4F2EA] leading-tight">
              {t.start.headline}
            </h1>
            <p className="text-sm sm:text-base text-[#57635E] dark:text-[#9EB0A8] leading-relaxed max-w-xl">
              {t.start.subline}
            </p>
          </div>

          <div className="club-card rounded-2xl p-5 sm:p-7 space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="room-code-input"
                  className="block text-sm font-semibold text-[#18201D] dark:text-[#E7E4DA]"
                >
                  {t.start.roomCodeLabel}
                </label>
                <input
                  id="room-code-input"
                  type="text"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={24}
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value.toUpperCase());
                    setPendingCreateCode(null);
                    setError(null);
                  }}
                  placeholder={t.start.roomCodePlaceholder}
                  className="w-full min-h-[50px] px-4 rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#D8D2C3] dark:border-[#B6D6C6]/16 shadow-[inset_0_1px_2px_rgba(24,32,29,0.05)] tabular-nums text-base font-bold tracking-wide text-[#18201D] dark:text-[#F4F2EA] placeholder:text-[#848F8A] dark:placeholder:text-[#5F726A] placeholder:font-medium focus:outline-none focus:border-[#0F3D2E] dark:focus:border-[#C89D54] focus:ring-2 focus:ring-[#0F3D2E]/20 dark:focus:ring-[#C89D54]/25 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="room-pin-input"
                  className="block text-sm font-semibold text-[#18201D] dark:text-[#E7E4DA]"
                >
                  {t.start.pinLabel}
                </label>
                <input
                  ref={pinInputRef}
                  id="room-pin-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setError(null);
                  }}
                  placeholder={t.start.pinPlaceholder}
                  className="w-full min-h-[50px] px-4 rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#D8D2C3] dark:border-[#B6D6C6]/16 shadow-[inset_0_1px_2px_rgba(24,32,29,0.05)] tabular-nums text-lg font-bold tracking-[0.3em] text-[#18201D] dark:text-[#F4F2EA] placeholder:text-[#848F8A] dark:placeholder:text-[#5F726A] placeholder:font-medium placeholder:tracking-[0.3em] focus:outline-none focus:border-[#0F3D2E] dark:focus:border-[#C89D54] focus:ring-2 focus:ring-[#0F3D2E]/20 dark:focus:ring-[#C89D54]/25 transition-all"
                />
                <p className="text-xs text-[#57635E] dark:text-[#9EB0A8] leading-relaxed">
                  {t.start.pinHintUnified}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 px-4 py-3 text-sm text-red-800 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              {/* Inline Confirmation Box when room code does not exist yet */}
              {pendingCreateCode ? (
                <div
                  role="status"
                  className="rounded-xl bg-[#C89D54]/[0.11] dark:bg-[#C89D54]/[0.12] border border-[#C89D54]/45 dark:border-[#C89D54]/35 p-4 space-y-3"
                >
                  <p className="text-sm font-medium text-[#18201D] dark:text-[#F4F2EA] leading-relaxed tabular-nums">
                    {hasValidPin
                      ? t.start.confirmCreateWithPin(pendingCreateCode, cleanPin)
                      : t.start.confirmCreateNeedPin(pendingCreateCode)}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={isCreating || !hasValidPin}
                      onClick={() => void handleConfirmCreate()}
                      className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_8px_18px_-10px_rgba(15,61,46,0.6)] transition-all whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>
                        {isCreating ? t.start.creating : t.start.confirmCreateButton}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={isCreating}
                      onClick={() => {
                        setPendingCreateCode(null);
                        setError(null);
                      }}
                      className="min-h-[46px] px-4 rounded-xl border border-[#D8D2C3] dark:border-[#B6D6C6]/18 bg-[#FDFCFA] dark:bg-[#141F1B] hover:bg-[#ECE9DF] dark:hover:bg-white/6 text-sm font-semibold text-[#46534E] dark:text-[#C5D2CC] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.start.confirmCreateCancel}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={isBusy}
                  className="w-full min-h-[50px] px-5 rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] active:scale-[0.99] disabled:opacity-60 dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_8px_20px_-10px_rgba(15,61,46,0.65)] dark:shadow-[0_10px_24px_-10px_rgba(0,0,0,0.75)] ring-1 ring-inset ring-white/12 transition-all duration-150 cursor-pointer"
                >
                  <span>{isBusy ? t.start.checking : t.start.continueButton}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              )}
            </form>
          </div>

          {/* Recently Visited Rooms — placed directly below the main card for 1-tap return */}
          {recentRooms.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="font-bold text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA] px-0.5">
                {t.start.recentRoomsTitle}
              </h2>
              <div className="club-card rounded-2xl divide-y divide-[#EAE6DA] dark:divide-[#B6D6C6]/10 overflow-hidden">
                {recentRooms.map((item) => (
                  <div
                    key={item.code}
                    className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-[#F5F4EF]/80 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => void onOpenRecent(item)}
                      className="flex-1 min-h-[44px] flex items-center justify-between gap-3 text-left cursor-pointer min-w-0"
                    >
                      <div className="min-w-0">
                        <div className="tabular-nums font-bold text-sm sm:text-base tracking-wide text-[#18201D] dark:text-[#F4F2EA] truncate">
                          {item.code}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-[#57635E] dark:text-[#9EB0A8] mt-0.5">
                          {item.hasPin ? (
                            <>
                              <KeyRound className="w-3.5 h-3.5 text-[#9C7430] dark:text-[#D9B066] shrink-0" />
                              <span className="text-[#0F3D2E] dark:text-[#D9B066] font-medium">
                                {t.start.writeAccess}
                              </span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.start.spectatorAccess}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#848F8A] shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveRecent(item.code)}
                      aria-label={`${t.start.removeRecent} ${item.code}`}
                      className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#848F8A] hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {backend === 'local' && (
            <p className="text-xs text-[#57635E] dark:text-[#9EB0A8] px-1">
              {fallbackReason === 'not_configured'
                ? t.start.localModeNotConfigured
                : fallbackReason === 'auth_blocked'
                  ? t.start.localModeAuthBlocked
                  : fallbackReason === 'anonymous_auth_disabled'
                    ? t.start.localModeAuthDisabled
                    : t.start.localModeNote}
              {fallbackCode ? ` (${fallbackCode})` : ''}
            </p>
          )}
        </section>

        {/* Right Column: Demo Launch & Icon-Led How It Works */}
        <aside className="lg:col-span-5 space-y-5 lg:pt-1">
          {/* Demo Room Quick-Launch */}
          <div className="club-card rounded-2xl p-5 space-y-3.5">
            <div className="space-y-1">
              <h2 className="font-bold text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
                {t.start.demoBannerTitle}
              </h2>
              <p className="text-sm text-[#57635E] dark:text-[#9EB0A8] leading-relaxed">
                {t.start.demoBannerDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onOpenDemo()}
              className="w-full min-h-[46px] px-4 rounded-xl border border-[#0F3D2E]/22 dark:border-[#C89D54]/30 bg-[#0F3D2E]/[0.06] hover:bg-[#0F3D2E]/[0.11] active:scale-[0.99] dark:bg-[#C89D54]/[0.10] dark:hover:bg-[#C89D54]/[0.17] text-[#0F3D2E] dark:text-[#F0D59E] font-semibold text-sm flex items-center justify-center gap-2.5 transition-all duration-150 cursor-pointer"
            >
              <EightBallIcon size={20} />
              <span>{t.start.demoOpenButton}</span>
            </button>
          </div>

          {/* Icon-Led "So funktioniert's / How it works" Card */}
          <div className="club-card rounded-2xl p-5 space-y-4">
            <h2 className="font-bold text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {t.start.highlightsTitle}
            </h2>
            <ul className="divide-y divide-[#EAE6DA] dark:divide-[#B6D6C6]/10">
              {t.start.highlights.map((item, idx) => {
                const Icon = HIGHLIGHT_ICONS[idx] || Trophy;
                return (
                  <li
                    key={idx}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3.5"
                  >
                    <div
                      aria-hidden="true"
                      className="w-9 h-9 rounded-xl bg-[#0F3D2E]/[0.07] dark:bg-[#C89D54]/[0.12] border border-[#0F3D2E]/12 dark:border-[#C89D54]/22 text-[#0F3D2E] dark:text-[#D9B066] flex items-center justify-center shrink-0 mt-0.5"
                    >
                      <Icon className="w-[17px] h-[17px]" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-bold tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
                        {item.title}
                      </div>
                      <p className="text-xs leading-relaxed text-[#57635E] dark:text-[#9EB0A8]">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <PWAInstallButton t={t} />
        </aside>
      </div>

      {/* Worldwide Aggregated Stats Strip */}
      <GlobalStatsCard t={t} lang={lang} stats={globalStats} />
    </main>
  );
};
