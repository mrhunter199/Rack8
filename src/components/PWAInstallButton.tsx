import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { TranslationDict } from '../i18n/translations';

interface Props {
  t: TranslationDict;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<Props> = ({ t, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 active:scale-[0.99] whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'min-h-[40px] px-3 py-2 text-xs bg-[#0F3D2E]/10 text-[#0F3D2E] hover:bg-[#0F3D2E]/15 dark:bg-[#C89D54]/15 dark:text-[#F0D59E] dark:hover:bg-[#C89D54]/22'
            : 'w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#0F3D2E] hover:bg-[#14533E] dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] shadow-xs'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{t.roomMenu.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#DFDAD0] dark:border-[#B6D6C6]/15 bg-[#FDFCFA] dark:bg-[#141F1B] font-semibold text-[#18201D] dark:text-[#F4F2EA] hover:bg-[#ECE9DF] dark:hover:bg-[#1B2A24] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'min-h-[40px] px-3 py-2 text-xs' : 'w-full min-h-[46px] px-4 py-2.5 text-sm'
          }`}
        >
          <Share className="w-4 h-4 shrink-0" />
          <span>{t.roomMenu.installIosButton}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#070B0A]/65 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
            aria-label={t.roomMenu.iosGuideTitle}
          >
            <div className="w-full max-w-sm rounded-2xl club-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
                  {t.roomMenu.iosGuideTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t.roomMenu.close}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#57635E] dark:text-[#9EB0A8] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2 text-sm text-[#3F4B46] dark:text-[#C5D2CC]">
                <p>{t.roomMenu.iosGuideStep1}</p>
                <p>{t.roomMenu.iosGuideStep2}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-sm transition-colors cursor-pointer"
              >
                {t.roomMenu.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
