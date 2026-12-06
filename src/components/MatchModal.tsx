import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Plus, X } from 'lucide-react';
import type { BallType, MatchRecord, Player, PlayerStats } from '../types';
import type { TranslationDict } from '../i18n/translations';
import {
  BASE_ELO,
  calculateMatchEloDelta,
  getOppositeBallType,
  isValidPlayerName,
} from '../utils/elo';
import { SolidsBallIcon, StripesBallIcon } from './BallBadge';
import { EmojiAvatarPicker, PlayerAvatar } from './PlayerAvatar';

interface MatchModalProps {
  t: TranslationDict;
  players: Player[];
  statsByPlayerId: Record<string, PlayerStats>;
  editingMatch?: MatchRecord | null;
  rematchPreset?: { playerAId: string; playerBId: string } | null;
  onAddPlayer: (name: string, avatar?: string) => Promise<Player>;
  onSubmit: (values: {
    winnerId: string;
    loserId: string;
    winnerBallType: BallType;
    loserBallsLeft: number;
    isEightBallFoul: boolean;
    playedAt: number;
  }) => Promise<void>;
  onClose: () => void;
}

function toDateTimeLocalValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const MatchModal: React.FC<MatchModalProps> = ({
  t,
  players,
  statsByPlayerId,
  editingMatch,
  rematchPreset,
  onAddPlayer,
  onSubmit,
  onClose,
}) => {
  const isEditing = Boolean(editingMatch);
  const isRematch = Boolean(!editingMatch && rematchPreset);

  const [winnerId, setWinnerId] = useState<string>(
    editingMatch?.winnerId || rematchPreset?.playerAId || ''
  );
  const [loserId, setLoserId] = useState<string>(
    editingMatch?.loserId || rematchPreset?.playerBId || ''
  );
  // On rematch, ball color stays intentionally open (null) until chosen!
  const [winnerBallType, setWinnerBallType] = useState<BallType | null>(
    editingMatch ? editingMatch.winnerBallType : null
  );
  const [loserBallsLeft, setLoserBallsLeft] = useState<number>(
    editingMatch ? editingMatch.loserBallsLeft : 2
  );
  const [isEightBallFoul, setIsEightBallFoul] = useState<boolean>(
    editingMatch ? editingMatch.isEightBallFoul : false
  );
  const [playedAtStr, setPlayedAtStr] = useState<string>(
    toDateTimeLocalValue(editingMatch ? editingMatch.playedAt : Date.now())
  );

  // Quick-add player inline
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerAvatar, setNewPlayerAvatar] = useState('');
  const [showNewPlayerAvatarPicker, setShowNewPlayerAvatarPicker] = useState(false);
  const [isAddingPlayer, setIsAddingPlayer] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sortedPlayers = useMemo(
    () => [...players].sort((a, b) => a.name.localeCompare(b.name)),
    [players]
  );

  const winnerPlayer = players.find((p) => p.playerId === winnerId);
  const loserPlayer = players.find((p) => p.playerId === loserId);

  const eloPreview = useMemo(() => {
    if (!winnerId || !loserId || winnerId === loserId) return null;
    const wElo = statsByPlayerId[winnerId]?.elo ?? BASE_ELO;
    const lElo = statsByPlayerId[loserId]?.elo ?? BASE_ELO;
    return calculateMatchEloDelta(wElo, lElo, loserBallsLeft, isEightBallFoul);
  }, [winnerId, loserId, loserBallsLeft, isEightBallFoul, statsByPlayerId]);

  const handleQuickAddPlayer = async () => {
    const trimmed = newPlayerName.trim();
    if (!isValidPlayerName(trimmed)) {
      setError(t.matchModal.validationPlayerName);
      return;
    }
    setError(null);
    setIsAddingPlayer(true);
    try {
      const created = await onAddPlayer(trimmed, newPlayerAvatar);
      setNewPlayerName('');
      setNewPlayerAvatar('');
      setShowNewPlayerAvatarPicker(false);
      if (!winnerId) {
        setWinnerId(created.playerId);
      } else if (!loserId && created.playerId !== winnerId) {
        setLoserId(created.playerId);
      }
    } catch {
      setError(t.start.errorGeneric);
    } finally {
      setIsAddingPlayer(false);
    }
  };

  const handleSelectWinner = (pid: string) => {
    setWinnerId(pid);
    if (loserId === pid) setLoserId('');
    setError(null);
  };

  const handleSelectLoser = (pid: string) => {
    setLoserId(pid);
    if (winnerId === pid) setWinnerId('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (!winnerId || !loserId) {
      setError(t.matchModal.validationSelectPlayers);
      return;
    }
    if (winnerId === loserId) {
      setError(t.matchModal.validationSamePlayer);
      return;
    }
    if (!winnerBallType) {
      setError(t.matchModal.validationSelectColor);
      return;
    }

    const parsedDate = isEditing ? new Date(playedAtStr).getTime() : Date.now();
    const playedAt = Number.isFinite(parsedDate) && parsedDate > 0 ? parsedDate : Date.now();

    setIsSubmitting(true);
    try {
      await onSubmit({
        winnerId,
        loserId,
        winnerBallType,
        loserBallsLeft,
        isEightBallFoul,
        playedAt,
      });
    } catch {
      setError(t.start.errorGeneric);
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#070B0A]/65 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? t.matchModal.editTitle : t.matchModal.newTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl club-card overflow-hidden">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#D5CFC2] dark:bg-white/15" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#EAE6DA] dark:border-[#B6D6C6]/10 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-lg tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {isEditing ? t.matchModal.editTitle : t.matchModal.newTitle}
            </h2>
            {isRematch && (
              <p className="text-xs font-medium text-[#9C7430] dark:text-[#D9B066]">
                {t.matchModal.rematchBadge}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={t.matchModal.cancelButton}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#57635E] dark:text-[#9EB0A8] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Quick Add Player Bar + Optional Emoji Picker */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowNewPlayerAvatarPicker((v) => !v)}
                aria-expanded={showNewPlayerAvatarPicker}
                aria-label={t.matchModal.avatarOptionalLabel}
                title={t.matchModal.avatarOptionalLabel}
                className={`min-h-[44px] min-w-[44px] px-2 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  showNewPlayerAvatarPicker || newPlayerAvatar
                    ? 'bg-[#0F3D2E]/10 dark:bg-[#C89D54]/15 border-[#0F3D2E]/45 dark:border-[#C89D54]/45'
                    : 'bg-[#F5F4EF] dark:bg-[#0D1311] border-[#D8D2C3] dark:border-[#B6D6C6]/16 hover:border-[#0F3D2E]/50 dark:hover:border-[#C89D54]/50'
                }`}
              >
                <PlayerAvatar
                  name={newPlayerName || '+'}
                  avatar={newPlayerAvatar}
                  size="sm"
                />
              </button>
              <input
                type="text"
                maxLength={32}
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleQuickAddPlayer();
                  }
                }}
                placeholder={t.matchModal.addPlayerPlaceholder}
                aria-label={t.matchModal.addPlayerPlaceholder}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#D8D2C3] dark:border-[#B6D6C6]/16 shadow-[inset_0_1px_2px_rgba(24,32,29,0.04)] text-sm text-[#18201D] dark:text-[#F4F2EA] placeholder:text-[#848F8A] focus:outline-none focus:border-[#0F3D2E] dark:focus:border-[#C89D54] focus:ring-2 focus:ring-[#0F3D2E]/20 dark:focus:ring-[#C89D54]/25"
              />
              <button
                type="button"
                disabled={isAddingPlayer || !newPlayerName.trim()}
                onClick={() => void handleQuickAddPlayer()}
                className="min-h-[44px] px-3.5 rounded-xl border border-[#D8D2C3] dark:border-[#B6D6C6]/16 bg-[#F5F4EF] dark:bg-[#1B2B25] hover:bg-[#ECE9DF] dark:hover:bg-[#22352E] disabled:opacity-45 text-xs sm:text-sm font-semibold text-[#18201D] dark:text-[#F4F2EA] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.matchModal.addPlayerButton}</span>
              </button>
            </div>

            {showNewPlayerAvatarPicker && (
              <div className="rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#E3DFD3] dark:border-[#B6D6C6]/14 p-3">
                <EmojiAvatarPicker
                  compact
                  value={newPlayerAvatar}
                  onChange={setNewPlayerAvatar}
                  label={t.matchModal.avatarOptionalLabel}
                  noneLabel={t.matchModal.avatarNoneLabel}
                  customPlaceholder={t.matchModal.avatarCustomPlaceholder}
                  previewName={newPlayerName || '?'}
                />
              </div>
            )}
          </div>

          {/* Step 1: Winner & Loser */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Winner */}
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#0F3D2E] dark:text-[#D9B066]">
                1. {t.matchModal.winnerLabel}
              </legend>
              <div className="flex flex-wrap gap-2">
                {sortedPlayers.map((p) => {
                  const selected = winnerId === p.playerId;
                  return (
                    <button
                      key={`w-${p.playerId}`}
                      type="button"
                      onClick={() => handleSelectWinner(p.playerId)}
                      aria-pressed={selected}
                      className={`min-h-[40px] pl-2 pr-3.5 rounded-xl text-sm font-medium border inline-flex items-center gap-2 transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#0F3D2E] dark:bg-[#1B684E] border-[#0F3D2E] dark:border-[#248262] text-[#FAF8F2] shadow-2xs'
                          : 'bg-[#F5F4EF] dark:bg-[#0D1311] border-[#DFDAD0] dark:border-[#B6D6C6]/14 text-[#18201D] dark:text-[#F4F2EA] hover:border-[#0F3D2E]/50 dark:hover:border-[#C89D54]/50'
                      }`}
                    >
                      <PlayerAvatar
                        name={p.name}
                        avatar={p.avatar}
                        size="xs"
                        selected={selected}
                      />
                      <span>{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Loser */}
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#57635E] dark:text-[#9EB0A8]">
                2. {t.matchModal.loserLabel}
              </legend>
              <div className="flex flex-wrap gap-2">
                {sortedPlayers.map((p) => {
                  const selected = loserId === p.playerId;
                  const disabled = winnerId === p.playerId;
                  return (
                    <button
                      key={`l-${p.playerId}`}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleSelectLoser(p.playerId)}
                      aria-pressed={selected}
                      className={`min-h-[40px] pl-2 pr-3.5 rounded-xl text-sm font-medium border inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                        selected
                          ? 'bg-[#1F2A26] dark:bg-[#2B3D36] border-[#1F2A26] dark:border-[#C89D54]/50 text-[#FAF8F2]'
                          : 'bg-[#F5F4EF] dark:bg-[#0D1311] border-[#DFDAD0] dark:border-[#B6D6C6]/14 text-[#18201D] dark:text-[#F4F2EA] hover:border-[#8C9893]'
                      }`}
                    >
                      <PlayerAvatar
                        name={p.name}
                        avatar={p.avatar}
                        size="xs"
                        selected={selected}
                      />
                      <span>{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {/* Step 2: Winner Ball Color */}
          <fieldset className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <legend className="text-xs font-semibold text-[#18201D] dark:text-[#E7E4DA]">
                3. {t.matchModal.winnerColorLabel}
              </legend>
              {winnerBallType ? (
                <span className="text-xs text-[#57635E] dark:text-[#9EB0A8]">
                  {t.balls.loserGets(
                    getOppositeBallType(winnerBallType) === 'solids'
                      ? `${t.balls.solids} (${t.balls.solidsRange})`
                      : `${t.balls.stripes} (${t.balls.stripesRange})`
                  )}
                </span>
              ) : (
                <span className="text-xs text-[#57635E] dark:text-[#9EB0A8]">
                  {t.matchModal.colorOpenHint}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setWinnerBallType('solids');
                  setError(null);
                }}
                aria-pressed={winnerBallType === 'solids'}
                className={`min-h-[62px] px-3.5 py-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer text-left ${
                  winnerBallType === 'solids'
                    ? 'bg-[#0F3D2E]/[0.08] dark:bg-[#C89D54]/14 border-[#0F3D2E] dark:border-[#C89D54] text-[#18201D] dark:text-[#F4F2EA] shadow-2xs'
                    : 'bg-[#F5F4EF] dark:bg-[#0D1311] border-[#DFDAD0] dark:border-[#B6D6C6]/14 text-[#18201D] dark:text-[#F4F2EA] hover:border-[#0F3D2E]/45 dark:hover:border-[#C89D54]/45'
                }`}
              >
                <SolidsBallIcon size={32} number={3} />
                <div className="min-w-0">
                  <div className="font-bold text-sm tracking-tight">{t.balls.solids}</div>
                  <div className="font-mono tabular-nums text-xs text-[#57635E] dark:text-[#9EB0A8]">
                    {t.balls.solidsRange}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setWinnerBallType('stripes');
                  setError(null);
                }}
                aria-pressed={winnerBallType === 'stripes'}
                className={`min-h-[62px] px-3.5 py-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer text-left ${
                  winnerBallType === 'stripes'
                    ? 'bg-[#0F3D2E]/[0.08] dark:bg-[#C89D54]/14 border-[#0F3D2E] dark:border-[#C89D54] text-[#18201D] dark:text-[#F4F2EA] shadow-2xs'
                    : 'bg-[#F5F4EF] dark:bg-[#0D1311] border-[#DFDAD0] dark:border-[#B6D6C6]/14 text-[#18201D] dark:text-[#F4F2EA] hover:border-[#0F3D2E]/45 dark:hover:border-[#C89D54]/45'
                }`}
              >
                <StripesBallIcon size={32} number={11} />
                <div className="min-w-0">
                  <div className="font-bold text-sm tracking-tight">{t.balls.stripes}</div>
                  <div className="font-mono tabular-nums text-xs text-[#57635E] dark:text-[#9EB0A8]">
                    {t.balls.stripesRange}
                  </div>
                </div>
              </button>
            </div>
          </fieldset>

          {/* Step 3: Loser Remaining Balls (0..7) */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-[#18201D] dark:text-[#E7E4DA]">
              4. {t.matchModal.loserBallsLeftLabel}
            </legend>
            <div className="grid grid-cols-8 gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((num) => {
                const selected = loserBallsLeft === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setLoserBallsLeft(num)}
                    aria-pressed={selected}
                    aria-label={`${num} ${t.matchModal.loserBallsLeftLabel}`}
                    className={`min-h-[46px] rounded-xl font-mono text-base font-bold tabular-nums border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#0F3D2E] dark:bg-[#1B684E] border-[#0F3D2E] dark:border-[#248262] text-[#FAF8F2] shadow-2xs'
                        : 'bg-[#F5F4EF] dark:bg-[#0D1311] border-[#DFDAD0] dark:border-[#B6D6C6]/14 text-[#18201D] dark:text-[#F4F2EA] hover:border-[#0F3D2E]/45 dark:hover:border-[#C89D54]/45'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Step 4: 8-Ball Foul Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={isEightBallFoul}
            onClick={() => setIsEightBallFoul((v) => !v)}
            className={`w-full min-h-[56px] px-4 py-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
              isEightBallFoul
                ? 'bg-[#C89D54]/14 dark:bg-[#C89D54]/14 border-[#C89D54]/70 dark:border-[#C89D54]/50'
                : 'bg-[#F5F4EF] dark:bg-[#0D1311] border-[#DFDAD0] dark:border-[#B6D6C6]/14'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <AlertTriangle
                className={`w-5 h-5 mt-0.5 shrink-0 ${
                  isEightBallFoul
                    ? 'text-[#9C7430] dark:text-[#D9B066]'
                    : 'text-[#73807B] dark:text-[#869B95]'
                }`}
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#18201D] dark:text-[#F4F2EA]">
                  {t.matchModal.foulToggleTitle}
                </div>
                <div className="text-xs text-[#57635E] dark:text-[#9EB0A8]">
                  {t.matchModal.foulToggleDesc}
                </div>
              </div>
            </div>
            <div
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                isEightBallFoul
                  ? 'bg-[#B08437] dark:bg-[#D9B066]'
                  : 'bg-[#D2CCB9] dark:bg-white/15'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-[#FDFCFA] dark:bg-[#0D1311] transition-transform ${
                  isEightBallFoul ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </button>

          {/* Editable Timestamp (Edit Mode) */}
          {isEditing && (
            <div className="space-y-1.5">
              <label
                htmlFor="edit-match-timestamp"
                className="block text-xs font-semibold text-[#18201D] dark:text-[#E7E4DA]"
              >
                {t.matchModal.playedAtLabel}
              </label>
              <input
                id="edit-match-timestamp"
                type="datetime-local"
                value={playedAtStr}
                onChange={(e) => setPlayedAtStr(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#D8D2C3] dark:border-[#B6D6C6]/16 font-mono tabular-nums text-sm text-[#18201D] dark:text-[#F4F2EA] focus:outline-none focus:border-[#0F3D2E] dark:focus:border-[#C89D54] focus:ring-2 focus:ring-[#0F3D2E]/20 dark:focus:ring-[#C89D54]/25"
              />
            </div>
          )}

          {/* Live Elo Preview */}
          {eloPreview !== null && winnerPlayer && loserPlayer && (
            <div className="text-xs font-mono tabular-nums text-[#46534E] dark:text-[#B0C2BA] flex items-center justify-between pt-1">
              <span>{t.matchModal.eloPreview(winnerPlayer.name, eloPreview)}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 px-4 py-3 text-sm text-red-800 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {/* Submit Actions */}
          <div className="pt-1 pb-safe flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-[48px] px-4 rounded-xl border border-[#DFDAD0] dark:border-[#B6D6C6]/14 text-sm font-semibold text-[#46534E] dark:text-[#B6C7BF] hover:bg-[#ECE9DF] dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              {t.matchModal.cancelButton}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] active:scale-[0.99] disabled:opacity-55 dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_8px_18px_-10px_rgba(15,61,46,0.6)] transition-all cursor-pointer"
            >
              <Check className="w-5 h-5" />
              <span>
                {isSubmitting
                  ? t.matchModal.savingButton
                  : isEditing
                  ? t.matchModal.updateButton
                  : t.matchModal.saveButton}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
