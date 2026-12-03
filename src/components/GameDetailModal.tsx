import { useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Play,
  Star,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import type { EmulatorConfig, Game, Platform } from '../types/launcher';
import { buildAndroidIntentPayload } from '../storage/libraryDb';
import { CoverArtwork } from './CoverArtwork';

interface GameDetailModalProps {
  game: Game;
  platform?: Platform;
  emulator?: EmulatorConfig;
  coverBlobMap: Record<string, string>;
  onClose: () => void;
  onPlay: (game: Game) => void;
  onToggleFavorite: (gameId: string) => void;
  onEdit: (game: Game) => void;
  onDelete: (gameId: string) => void;
}

function formatPlaytime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = (minutes / 60).toFixed(1);
  return `${hrs} hrs`;
}

function formatRelativeTime(timestamp: number | null): string {
  if (!timestamp) return 'Never played';
  const diffMin = Math.max(1, Math.floor((Date.now() - timestamp) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function GameDetailModal({
  game,
  platform,
  emulator,
  coverBlobMap,
  onClose,
  onPlay,
  onToggleFavorite,
  onEdit,
  onDelete,
}: GameDetailModalProps) {
  const [launchTriggered, setLaunchTriggered] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'adb' | 'kotlin' | null>(null);

  const intentPayload = buildAndroidIntentPayload(game, platform, emulator);

  const handlePlayClick = () => {
    onPlay(game);
    setLaunchTriggered(true);
  };

  const handleCopy = async (text: string, key: 'adb' | 'kotlin') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard unavailable in restricted context.
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-[#151922] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close game details"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-lg bg-[#0D1015]/80 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-[240px_1fr] md:gap-8 md:p-8">
          <div className="space-y-4">
            <CoverArtwork
              game={game}
              platform={platform}
              coverBlobMap={coverBlobMap}
              className="aspect-[3/4] w-full rounded-xl border border-white/10 shadow-lg"
            />

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#11151C] p-3.5 text-xs">
              <div>
                <p className="text-slate-400">Playtime</p>
                <p className="mt-0.5 font-mono text-sm font-medium text-white tabular-nums">
                  {formatPlaytime(game.playtimeMinutes)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Launches</p>
                <p className="mt-0.5 font-mono text-sm font-medium text-white tabular-nums">
                  {game.playCount}
                </p>
              </div>
              <div className="col-span-2 border-t border-white/10 pt-2.5">
                <p className="text-slate-400">Last Played</p>
                <p className="mt-0.5 font-mono text-xs text-slate-200 tabular-nums">
                  {formatRelativeTime(game.lastPlayedAt)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="pr-10">
                <p className="text-xs font-medium text-slate-400">
                  {platform?.name || 'Unknown Platform'}
                  <span aria-hidden="true" className="mx-1.5">
                    ·
                  </span>
                  {game.sourceType === 'native_android'
                    ? 'Native Android APK'
                    : emulator?.name || 'Custom Emulator'}
                  {game.releaseYear ? (
                    <>
                      <span aria-hidden="true" className="mx-1.5">
                        ·
                      </span>
                      <span className="tabular-nums">{game.releaseYear}</span>
                    </>
                  ) : null}
                </p>

                <h2
                  id="game-detail-title"
                  className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance"
                >
                  {game.title}
                </h2>

                {game.developer && (
                  <p className="mt-1 text-sm text-slate-400">
                    Developed by {game.developer}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handlePlayClick}
                  className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl bg-[#3B82F6] px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#2563EB] active:scale-[0.98]"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Play Now</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(game.id)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                    game.favorite
                      ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Star
                    className={`h-4 w-4 ${game.favorite ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{game.favorite ? 'Favorited' : 'Favorite'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onEdit(game)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10"
                >
                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                  <span>Edit</span>
                </button>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Remove game from library"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-400 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5">
                    <span className="text-xs text-red-300">Remove title?</span>
                    <button
                      type="button"
                      onClick={() => onDelete(game.id)}
                      className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-500"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-md px-2 py-1 text-xs text-slate-300 hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              {game.notes && (
                <p className="text-sm leading-relaxed text-slate-300">
                  {game.notes}
                </p>
              )}

              {game.tags.length > 0 && (
                <div className="text-xs text-slate-400">
                  <span className="font-medium text-slate-300">Tags: </span>
                  {game.tags.join(' · ')}
                </div>
              )}

              <div className="space-y-2 rounded-xl border border-white/10 bg-[#11151C] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">
                    Launch Target
                  </span>
                  <span className="font-mono text-slate-400">
                    {game.sourceType === 'native_android'
                      ? 'PackageManager Intent'
                      : 'SAF Document URI'}
                  </span>
                </div>

                {game.sourceType === 'native_android' ? (
                  <div className="space-y-1 font-mono text-xs text-slate-300 break-all">
                    <p>Package: {game.androidPackageName || 'Not set'}</p>
                    <p className="text-slate-400">
                      Activity:{' '}
                      {game.androidLaunchActivity ||
                        `${game.androidPackageName}.MainActivity`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1 font-mono text-xs text-slate-300 break-all">
                    <p>File: {game.romFileName || 'Not set'}</p>
                    <p className="text-slate-400">
                      URI: {game.romUri || 'Scoped SAF content:// URI'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {launchTriggered && (
              <div className="space-y-3 rounded-xl border border-[#3B82F6]/30 bg-[#0D1015] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-400">
                    <Terminal className="h-4 w-4" aria-hidden="true" />
                    <span>
                      Browser Preview: Simulated Android Intent Dispatch
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    Recorded launch #{game.playCount}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-400">
                  Web browsers cannot execute Android package intents or access
                  local ROM storage directly. On Android, Kestrel dispatches the
                  exact Intent payload below:
                </p>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-300">
                      Kotlin Intent Dispatch
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(intentPayload.kotlinSnippet, 'kotlin')
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                    >
                      {copiedKey === 'kotlin' ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedKey === 'kotlin' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="overflow-x-auto rounded-lg border border-white/10 bg-[#11151C] p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                    {intentPayload.kotlinSnippet}
                  </pre>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-300">
                      ADB Verification Command
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(intentPayload.adbCommand, 'adb')
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                    >
                      {copiedKey === 'adb' ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedKey === 'adb' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="overflow-x-auto rounded-lg border border-white/10 bg-[#11151C] p-2.5 font-mono text-[11px] text-blue-300">
                    {intentPayload.adbCommand}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
