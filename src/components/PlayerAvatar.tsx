import React from 'react';
import { CURATED_AVATARS, getPlayerInitials, normalizeAvatar } from '../utils/elo';

interface PlayerAvatarProps {
  name: string;
  avatar?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  xs: 'w-5 h-5 text-[10px]',
  sm: 'w-7 h-7 text-xs',
  md: 'w-9 h-9 text-sm',
  lg: 'w-12 h-12 text-lg',
};

const EMOJI_TEXT_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  xs: 'text-[13px] leading-none',
  sm: 'text-base leading-none',
  md: 'text-lg leading-none',
  lg: 'text-2xl leading-none',
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  name,
  avatar,
  size = 'md',
  selected = false,
  className = '',
}) => {
  const cleanAvatar = normalizeAvatar(avatar);
  const initials = getPlayerInitials(name);

  const toneClass = selected
    ? 'bg-white/20 text-current border-white/25'
    : 'bg-[#ECE9DF] dark:bg-[#1E2E28] text-[#0F3D2E] dark:text-[#E7E4DA] border-[#DCD7C8] dark:border-[#B6D6C6]/16';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full border shrink-0 select-none ${SIZE_CLASSES[size]} ${toneClass} ${className}`}
    >
      {cleanAvatar ? (
        <span className={EMOJI_TEXT_CLASSES[size]}>{cleanAvatar}</span>
      ) : (
        <span className="font-display font-semibold tracking-tight leading-none">{initials}</span>
      )}
    </span>
  );
};

interface EmojiAvatarPickerProps {
  value: string;
  onChange: (nextAvatar: string) => void;
  label: string;
  noneLabel: string;
  customPlaceholder: string;
  previewName?: string;
  compact?: boolean;
}

export const EmojiAvatarPicker: React.FC<EmojiAvatarPickerProps> = ({
  value,
  onChange,
  label,
  noneLabel,
  customPlaceholder,
  previewName = '?',
  compact = false,
}) => {
  const normalizedValue = normalizeAvatar(value);

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#57635E] dark:text-[#9EB0A8]">{label}</span>
        <button
          type="button"
          onClick={() => onChange('')}
          aria-pressed={normalizedValue === ''}
          className={`min-h-[28px] px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
            normalizedValue === ''
              ? 'bg-[#0F3D2E]/10 dark:bg-[#C89D54]/15 border-[#0F3D2E]/35 dark:border-[#C89D54]/40 text-[#0F3D2E] dark:text-[#F0D59E]'
              : 'bg-[#FDFCFA] dark:bg-[#141F1B] border-[#DFDAD0] dark:border-[#B6D6C6]/14 text-[#57635E] dark:text-[#9EB0A8] hover:text-[#18201D] dark:hover:text-[#F4F2EA]'
          }`}
        >
          {noneLabel}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {CURATED_AVATARS.map((emoji) => {
          const isSelected = normalizedValue === emoji;
          return (
            <button
              key={emoji}
              type="button"
              onClick={() => onChange(isSelected ? '' : emoji)}
              aria-pressed={isSelected}
              aria-label={emoji}
              className={`min-h-[38px] min-w-[38px] rounded-lg border text-lg flex items-center justify-center transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#0F3D2E]/12 dark:bg-[#C89D54]/18 border-[#0F3D2E] dark:border-[#C89D54]'
                  : 'bg-[#FDFCFA] dark:bg-[#0D1311] border-[#DFDAD0] dark:border-[#B6D6C6]/14 hover:border-[#0F3D2E]/50 dark:hover:border-[#C89D54]/50'
              }`}
            >
              <span aria-hidden="true" className="leading-none">
                {emoji}
              </span>
            </button>
          );
        })}

        <div className="flex items-center gap-1.5 ml-auto">
          <PlayerAvatar name={previewName || '?'} avatar={normalizedValue} size="sm" />
          <input
            type="text"
            maxLength={8}
            value={value}
            onChange={(e) => onChange(normalizeAvatar(e.target.value))}
            placeholder={customPlaceholder}
            aria-label={customPlaceholder}
            className="w-28 sm:w-32 min-h-[38px] px-2.5 rounded-lg bg-[#FDFCFA] dark:bg-[#0D1311] border border-[#D8D2C3] dark:border-[#B6D6C6]/16 text-sm text-[#18201D] dark:text-[#F4F2EA] placeholder:text-[#848F8A] focus:outline-none focus:border-[#0F3D2E] dark:focus:border-[#C89D54] focus:ring-2 focus:ring-[#0F3D2E]/20 dark:focus:ring-[#C89D54]/25"
          />
        </div>
      </div>
    </div>
  );
};
