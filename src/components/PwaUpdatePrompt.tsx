import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import type { TranslationDict } from '../i18n/translations';

interface PwaUpdatePromptProps {
  t: TranslationDict;
}

export const PwaUpdatePrompt: React.FC<PwaUpdatePromptProps> = ({ t }) => {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updating, setUpdating] = useState(false);
  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let cleanupVisibility: (() => void) | undefined;

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        const onVisibilityChange = () => {
          if (document.visibilityState === 'visible') {
            void registration.update();
          }
        };
        document.addEventListener('visibilitychange', onVisibilityChange);
        cleanupVisibility = () => {
          document.removeEventListener('visibilitychange', onVisibilityChange);
        };
      },
    });

    updateSwRef.current = updateSW;

    return () => {
      cleanupVisibility?.();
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
