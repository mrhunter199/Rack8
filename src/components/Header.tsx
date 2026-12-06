import React from 'react';
import { ArrowLeft, HelpCircle, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import type { Language, ThemeMode } from '../types';
import type { TranslationDict } from '../i18n/translations';
import { EightBallIcon } from './BallBadge';

interface HeaderProps {
  t: TranslationDict;
  lang: Language;
  theme: ThemeMode;
  activeRoomCode: string | null;
  onBackToStart: () => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenRules: () => void;
  onOpenRoomMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  lang,
  theme,
  activeRoomCode,
  onBackToStart,
  onToggleLanguage,
  onToggleTheme,
  onOpenRules,
  onOpenRoomMenu,
}) => {
  return (
    <header className="sticky top-0 z-30 h-14 bg-[#F5F4EF]/90 dark:bg-[#0D1311]/90 backdrop-blur-md border-b border-[#E3DFD3] dark:border-[#B6D6C6]/12">
      <div className="max-w-6xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Brand or Room Switch */}
        <div className="flex items-center gap-2 min-w-0">
          {activeRoomCode ? (
            <>
              <button
                type="button"
                onClick={onBackToStart}
                aria-label={t.header.backToRooms}
                className="min-h-[40px] min-w-[40px] -ml-1.5 flex items-center justify-center rounded-xl text-[#46534E] dark:text-[#B6C7BF] hover:text-[#0F3D2E] dark:hover:text-[#F4F2EA] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <EightBallIcon size={24} />
                <span className="tabular-nums font-bold text-base sm:text-lg tracking-tight text-[#18201D] dark:text-[#F4F2EA] truncate">
                  {activeRoomCode}
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2.5 shrink-0">
              <EightBallIcon size={26} />
              <span className="font-extrabold text-lg tracking-tight text-[#18201D] dark:text-[#F4F2EA] whitespace-nowrap">
                {t.appName}
              </span>
            </div>
          )}
        </div>

        {/* Right: Compact Utility Controls (Rules, DE/EN, Theme, Room Menu) */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenRules}
            aria-label={t.header.rulesAria}
            title={t.rulesModal.title}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#46534E] dark:text-[#B6C7BF] hover:text-[#0F3D2E] dark:hover:text-[#F4F2EA] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-[19px] h-[19px]" />
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.header.langToggle}
            className="min-h-[40px] px-2.5 flex items-center justify-center rounded-xl font-mono text-xs font-semibold tracking-wider text-[#18201D] dark:text-[#F4F2EA] hover:text-[#0F3D2E] dark:hover:text-[#D9B066] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'de' ? 'DE' : 'EN'}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.header.themeToLight : t.header.themeToDark}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#46534E] dark:text-[#B6C7BF] hover:text-[#0F3D2E] dark:hover:text-[#D9B066] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-[19px] h-[19px]" />
            ) : (
              <Moon className="w-[19px] h-[19px]" />
            )}
          </button>

          {activeRoomCode && onOpenRoomMenu && (
            <button
              type="button"
              onClick={onOpenRoomMenu}
              aria-label={t.header.roomMenu}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#46534E] dark:text-[#B6C7BF] hover:text-[#0F3D2E] dark:hover:text-[#F4F2EA] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-[19px] h-[19px]" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
