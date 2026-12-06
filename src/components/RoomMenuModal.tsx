import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  KeyRound,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import type { MatchRecord, Player, RoomExportPayload } from '../types';
import type { TranslationDict } from '../i18n/translations';
import {
  buildRoomExportPayload,
  isValidPlayerName,
  MAX_IMPORT_BYTES,
  parseRoomImportPayload,
} from '../utils/elo';
import { PWAInstallButton } from './PWAInstallButton';
import { EmojiAvatarPicker, PlayerAvatar } from './PlayerAvatar';

interface RoomMenuModalProps {
  t: TranslationDict;
  roomCode: string;
  hasWriteAccess: boolean;
  players: Player[];
  matches: MatchRecord[];
  onUpdatePlayer: (playerId: string, newName: string, avatar?: string) => Promise<void>;
  onAddPlayer: (name: string, avatar?: string) => Promise<Player>;
  onImportBackup: (payload: RoomExportPayload) => Promise<{
    importedPlayers: number;
    importedMatches: number;
  }>;
  onLockWriteAccess: () => void;
  onOpenUnlockModal: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export const RoomMenuModal: React.FC<RoomMenuModalProps> = ({
  t,
  roomCode,
  hasWriteAccess,
  players,
  matches,
  onUpdatePlayer,
  onAddPlayer,
  onImportBackup,
  onLockWriteAccess,
  onOpenUnlockModal,
  onLeaveRoom,
  onClose,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftAvatar, setDraftAvatar] = useState('');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerAvatar, setNewPlayerAvatar] = useState('');
  const [showNewAvatarPicker, setShowNewAvatarPicker] = useState(false);
  const [busyPlayerId, setBusyPlayerId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sortedPlayers = [...players].sort((a, b) => a.name.localeCompare(b.name));

  const handleSaveEdit = async (playerId: string) => {
    const trimmed = draftName.trim();
    if (!isValidPlayerName(trimmed)) return;
    setBusyPlayerId(playerId);
    try {
      await onUpdatePlayer(playerId, trimmed, draftAvatar);
      setEditingId(null);
      setDraftName('');
      setDraftAvatar('');
    } finally {
      setBusyPlayerId(null);
    }
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!isValidPlayerName(trimmed)) return;
    setBusyPlayerId('__new__');
    try {
      await onAddPlayer(trimmed, newPlayerAvatar);
      setNewPlayerName('');
      setNewPlayerAvatar('');
      setShowNewAvatarPicker(false);
    } finally {
      setBusyPlayerId(null);
    }
  };

  const handleExport = () => {
    const payload = buildRoomExportPayload(roomCode, players, matches);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rack8-${roomCode.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    if (file.size > MAX_IMPORT_BYTES) {
      setFeedback({ type: 'err', text: t.roomMenu.importError });
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseRoomImportPayload(text);
      if (!parsed.ok) {
        setFeedback({ type: 'err', text: t.roomMenu.importError });
        return;
      }
      const res = await onImportBackup(parsed.data);
      setFeedback({
        type: 'ok',
        text: t.roomMenu.importSuccess(res.importedPlayers, res.importedMatches),
      });
    } catch {
      setFeedback({ type: 'err', text: t.roomMenu.importError });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#070B0A]/65 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.roomMenu.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl club-card overflow-hidden">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#D5CFC2] dark:bg-white/15" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EAE6DA] dark:border-[#B6D6C6]/10 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-lg tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {t.roomMenu.title}
            </h2>
            <p className="font-mono tabular-nums font-semibold text-xs text-[#57635E] dark:text-[#9EB0A8]">{roomCode}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.roomMenu.close}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#57635E] dark:text-[#9EB0A8] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {/* Player Management (Stable IDs) */}
          <section className="space-y-3">
            <h3 className="font-bold text-sm tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {t.roomMenu.playersSection}
            </h3>

            {hasWriteAccess && (
              <form onSubmit={handleAddPlayer} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewAvatarPicker((v) => !v)}
                    aria-expanded={showNewAvatarPicker}
                    aria-label={t.roomMenu.avatarLabel}
                    title={t.roomMenu.avatarLabel}
                    className={`min-h-[44px] min-w-[44px] px-2 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      showNewAvatarPicker || newPlayerAvatar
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
                    placeholder={t.matchModal.addPlayerPlaceholder}
                    aria-label={t.roomMenu.addPlayerButton}
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#D8D2C3] dark:border-[#B6D6C6]/16 text-sm text-[#18201D] dark:text-[#F4F2EA] focus:outline-none focus:border-[#0F3D2E] dark:focus:border-[#C89D54] focus:ring-2 focus:ring-[#0F3D2E]/20 dark:focus:ring-[#C89D54]/25"
                  />
                  <button
                    type="submit"
                    disabled={busyPlayerId === '__new__' || !newPlayerName.trim()}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] disabled:opacity-45 dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.matchModal.addPlayerButton}</span>
                  </button>
                </div>

                {showNewAvatarPicker && (
                  <div className="rounded-xl bg-[#F5F4EF] dark:bg-[#0D1311] border border-[#E3DFD3] dark:border-[#B6D6C6]/14 p-3">
                    <EmojiAvatarPicker
                      compact
                      value={newPlayerAvatar}
                      onChange={setNewPlayerAvatar}
                      label={t.roomMenu.avatarLabel}
                      noneLabel={t.roomMenu.avatarNone}
                      customPlaceholder={t.roomMenu.avatarCustomPlaceholder}
                      previewName={newPlayerName || '?'}
                    />
                  </div>
                )}
              </form>
            )}

            <div className="divide-y divide-[#EAE6DA] dark:divide-[#B6D6C6]/10 rounded-xl border border-[#E3DFD3] dark:border-[#B6D6C6]/14 overflow-hidden">
              {sortedPlayers.length === 0 ? (
                <div className="px-4 py-3 text-sm text-[#57635E] dark:text-[#9EB0A8]">
                  {t.room.emptyLeaderboardTitle}
                </div>
              ) : (
                sortedPlayers.map((p) => {
                  const isEditingThis = editingId === p.playerId;
                  return (
                    <div
                      key={p.playerId}
                      className="px-3.5 py-2.5 bg-[#F5F4EF]/65 dark:bg-[#0D1311]/70"
                    >
                      {isEditingThis ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <PlayerAvatar
                              name={draftName || p.name}
                              avatar={draftAvatar}
                              size="sm"
                            />
                            <input
                              type="text"
                              maxLength={32}
                              autoFocus
                              value={draftName}
                              onChange={(e) => setDraftName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  void handleSaveEdit(p.playerId);
                                }
                              }}
                              placeholder={t.roomMenu.renamePlaceholder}
                              className="flex-1 min-h-[40px] px-3 rounded-lg bg-[#FDFCFA] dark:bg-[#141F1B] border border-[#0F3D2E] dark:border-[#C89D54] text-sm text-[#18201D] dark:text-[#F4F2EA] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={busyPlayerId === p.playerId || !draftName.trim()}
                              onClick={() => void handleSaveEdit(p.playerId)}
                              aria-label={t.roomMenu.saveRename}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#0F3D2E] dark:bg-[#1B684E] text-[#FAF8F2] cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setDraftName('');
                                setDraftAvatar('');
                              }}
                              aria-label={t.matchModal.cancelButton}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#57635E] dark:text-[#9EB0A8] cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <EmojiAvatarPicker
                            compact
                            value={draftAvatar}
                            onChange={setDraftAvatar}
                            label={t.roomMenu.avatarLabel}
                            noneLabel={t.roomMenu.avatarNone}
                            customPlaceholder={t.roomMenu.avatarCustomPlaceholder}
                            previewName={draftName || p.name}
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PlayerAvatar name={p.name} avatar={p.avatar} size="sm" />
                            <span className="text-sm font-medium text-[#18201D] dark:text-[#F4F2EA] truncate">
                              {p.name}
                            </span>
                          </div>
                          {hasWriteAccess && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(p.playerId);
                                setDraftName(p.name);
                                setDraftAvatar(p.avatar || '');
                              }}
                              aria-label={`${t.roomMenu.playersSection}: ${p.name}`}
                              className="min-h-[40px] min-w-[40px] -mr-1.5 flex items-center justify-center rounded-lg text-[#57635E] dark:text-[#9EB0A8] hover:bg-[#0F3D2E]/6 dark:hover:bg-white/6 cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* JSON Export & Import */}
          <section className="space-y-3 pt-1 border-t border-[#EAE6DA] dark:border-[#B6D6C6]/10">
            <h3 className="font-bold text-sm tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {t.roomMenu.backupSection}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="min-h-[44px] px-4 rounded-xl border border-[#DFDAD0] dark:border-[#B6D6C6]/14 bg-[#F5F4EF] dark:bg-[#0D1311] hover:bg-[#ECE9DF] dark:hover:bg-white/8 text-sm font-semibold text-[#18201D] dark:text-[#F4F2EA] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{t.roomMenu.exportJson}</span>
              </button>

              <button
                type="button"
                disabled={!hasWriteAccess}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-4 rounded-xl border border-[#DFDAD0] dark:border-[#B6D6C6]/14 bg-[#F5F4EF] dark:bg-[#0D1311] hover:bg-[#ECE9DF] dark:hover:bg-white/8 disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold text-[#18201D] dark:text-[#F4F2EA] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{t.roomMenu.importJson}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
            </div>

            {feedback && (
              <div
                role="status"
                className={`rounded-xl px-3.5 py-2.5 text-xs sm:text-sm ${
                  feedback.type === 'ok'
                    ? 'bg-[#0F3D2E]/10 dark:bg-[#1B684E]/25 text-[#0F3D2E] dark:text-[#B4E4CE] border border-[#0F3D2E]/20 dark:border-[#66C79F]/30'
                    : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-500/30'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </section>

          {/* Room Access & Leave */}
          <section className="space-y-2.5 pt-1 border-t border-[#EAE6DA] dark:border-[#B6D6C6]/10">
            <h3 className="font-bold text-sm tracking-tight text-[#18201D] dark:text-[#F4F2EA]">
              {t.roomMenu.accessSection}
            </h3>
            <div className="space-y-2">
              {hasWriteAccess ? (
                <button
                  type="button"
                  onClick={() => {
                    onLockWriteAccess();
                    onClose();
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl border border-[#DFDAD0] dark:border-[#B6D6C6]/14 text-sm font-medium text-[#46534E] dark:text-[#C5D2CC] hover:bg-[#ECE9DF] dark:hover:bg-white/5 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>{t.roomMenu.lockWriteAccess}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUnlockModal();
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#0F3D2E] hover:bg-[#14533E] dark:bg-[#1B684E] dark:hover:bg-[#227D5E] text-[#FAF8F2] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{t.roomMenu.unlockWriteAccess}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLeaveRoom();
                }}
                className="w-full min-h-[44px] px-4 rounded-xl border border-red-200 dark:border-red-500/25 text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.roomMenu.leaveRoom}</span>
              </button>
            </div>
          </section>

          {/* PWA Install Section */}
          <PWAInstallButton t={t} />
        </div>
      </div>
    </div>
  );
};
