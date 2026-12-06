import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { isValidPin } from '../utils/elo';

interface UnlockPinModalProps {
  t: TranslationDict;
  roomCode: string;
  onUnlock: (pin: string) => Promise<boolean>;
  onClose: () => void;
}

export const UnlockPinModal: React.FC<UnlockPinModalProps> = ({
  t,
  roomCode,
  onUnlock,
  onClose,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setError(null);
    if (!isValidPin(pin)) {
      setError(t.start.errorInvalidPin);
      return;
    }

    setIsBusy(true);
    try {
      const ok = await onUnlock(pin);
      if (!ok) {
        setError(t.unlockModal.wrongPin);
      } else {
        onClose();
      }
    } catch {
      setError(t.start.errorGeneric);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#070B0A]/65 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.unlockModal.title}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl club-card p-5 space-y-4 pb-safe">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-[#9C7430] dark:text-[#D9B066] shrink-0" />
            <h2 className="font-bold text-base tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {t.unlockModal.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.unlockModal.cancel}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#57635E] dark:text-[#9EB0A8] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#57635E] dark:text-[#9EB0A8]">
          {t.unlockModal.desc} (<span className="font-mono tabular-nums font-bold text-[#18201D] dark:text-[#F4F2EA]">{roomCode}</span>)
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="unlock-pin-field"
              className="block text-xs font-semibold text-[#18201D] dark:text-[#E7E4DA]"
            >
              {t.unlockModal.pinLabel}
            </label>
            <input
              id="unlock-pin-field"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              className="w-full min-h-[50px] px-4 rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#D8D2C3] dark:border-[#B6D6C6]/16 shadow-[inset_0_1px_2px_rgba(24,32,29,0.05)] font-mono tabular-nums text-xl font-bold tracking-[0.4em] text-center text-[#18201D] dark:text-[#F4F2EA] focus:outline-none focus:border-[#0F3D2E] dark:focus:border-[#C89D54] focus:ring-2 focus:ring-[#0F3D2E]/20 dark:focus:ring-[#C89D54]/25"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 px-3.5 py-2.5 text-sm text-red-800 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-[#DFDAD0] dark:border-[#B6D6C6]/14 text-sm font-semibold text-[#46534E] dark:text-[#B6C7BF] hover:bg-[#ECE9DF] dark:hover:bg-white/6 transition-colors cursor-pointer"
            >
              {t.unlockModal.cancel}
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="flex-1 min-h-[44px] rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] active:scale-[0.99] disabled:opacity-60 dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-sm transition-all cursor-pointer"
            >
              {isBusy ? t.unlockModal.verifying : t.unlockModal.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
