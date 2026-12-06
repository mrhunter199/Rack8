import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import type { TranslationDict } from '../i18n/translations';

interface PwaUpdatePromptProps {
  t: TranslationDict;
}

const UPDATE_CHECK_INTERVAL_MS = 3 * 60 * 1000;

export const PwaUpdatePrompt: React.FC<PwaUpdatePromptProps> = ({ t }) => {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updating, setUpdating] = useState(false);
  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let cleanupListeners: (() => void) | undefined;

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;

        const checkForUpdate = () => {
          if (registration.waiting) {
            setNeedRefresh(true);
            return;
          }
          if (navigator.onLine) {
            void registration.update().catch(() => {
              // Ignore transient offline/network errors during update check
            });
          }
        };

        // Check right away on launch
        checkForUpdate();

        const onVisibilityChange = () => {
          if (document.visibilityState === 'visible') {
            checkForUpdate();
          }
        };

        const onOnline = () => {
          checkForUpdate();
        };

        document.addEventListener('visibilitychange', onVisibilityChange);
        window.addEventListener('online', onOnline);
        const intervalId = window.setInterval(() => {
          if (document.visibilityState === 'visible') {
            checkForUpdate();
          }
        }, UPDATE_CHECK_INTERVAL_MS);

        cleanupListeners = () => {
          document.removeEventListener('visibilitychange', onVisibilityChange);
          window.removeEventListener('online', onOnline);
          window.clearInterval(intervalId);
        };
      },
    });

    updateSwRef.current = updateSW;

    return () => {
      cleanupListeners?.();
    };
  }, []);

  if (!needRefresh) return null;

  const handleApplyUpdate = async () => {
    if (updating) return;
    setUpdating(true);
    try {
      await updateSwRef.current?.(true);
    } catch {
      window.location.reload();
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-40"
    >
      <div className="club-card rounded-2xl px-4 py-3 shadow-lg border border-[#0F3D2E]/20 dark:border-[#C89D54]/30 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <RefreshCw
            className={`w-4 h-4 shrink-0 text-[#0F3D2E] dark:text-[#D9B066] ${updating ? 'animate-spin' : ''}`}
          />
          <span className="text-sm font-medium text-[#18201D] dark:text-[#F4F2EA] truncate">
            {t.pwaUpdate.title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={updating}
            onClick={() => void handleApplyUpdate()}
            className="min-h-[36px] px-3 rounded-xl bg-[#0F3D2E] hover:bg-[#144E3B] dark:bg-[#C89D54] dark:hover:bg-[#D6AC64] text-[#FAF8F2] dark:text-[#111916] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            {t.pwaUpdate.action}
          </button>
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            aria-label={t.pwaUpdate.dismiss}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#57635E] dark:text-[#9EB0A8] hover:text-[#18201D] dark:hover:text-[#F4F2EA] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
