import { useState } from 'react';
import { Edit3, Layers, Plus, Trash2, X } from 'lucide-react';
import type { Game, Platform } from '../types/launcher';

interface PlatformsManagerProps {
  platforms: Platform[];
  games: Game[];
  onSavePlatform: (platform: Platform) => void;
  onDeletePlatform: (id: string) => void;
}

const ACCENT_SWATCHES = [
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EF4444',
];

export function PlatformsManager({
  platforms,
  games,
  onSavePlatform,
  onDeletePlatform,
}: PlatformsManagerProps) {
  const [editing, setEditing] = useState<Platform | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [extensions, setExtensions] = useState('');
  const [accentHex, setAccentHex] = useState('#3B82F6');
  const [isNativeAndroid, setIsNativeAndroid] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setShortName('');
    setManufacturer('');
    setExtensions('.iso, .chd, .zip');
    setAccentHex('#3B82F6');
    setIsNativeAndroid(false);
    setIsCreating(true);
  };

  const openEdit = (plat: Platform) => {
    setEditing(plat);
    setName(plat.name);
    setShortName(plat.shortName);
    setManufacturer(plat.manufacturer);
    setExtensions(plat.defaultExtensions.join(', '));
    setAccentHex(plat.accentHex);
    setIsNativeAndroid(plat.isNativeAndroid);
    setIsCreating(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !shortName.trim()) return;

    const extList = extensions
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (s.startsWith('.') ? s : `.${s}`));

    onSavePlatform({
      id: editing?.id || `plat-${Date.now()}`,
      name: name.trim(),
      shortName: shortName.trim().toUpperCase().slice(0, 6),
      manufacturer: manufacturer.trim() || 'Custom System',
      accentHex,
      defaultExtensions: extList,
      isNativeAndroid,
      createdAt: editing?.createdAt || Date.now(),
    });

    setIsCreating(false);
    setEditing(null);
  };

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Platforms & Systems
          </h1>
          <p className="max-w-2xl text-sm text-slate-400">
            Define native Android targets and emulated hardware systems with
            default ROM file extensions and shelf accents.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2563EB]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Platform</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {platforms.map((plat) => {
          const gameCount = games.filter((g) => g.platformId === plat.id).length;
          return (
            <div
              key={plat.id}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#151922] p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: plat.accentHex }}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs font-medium text-slate-400">
                        {plat.shortName} · {plat.manufacturer}
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-semibold text-white">
                      {plat.name}
                    </h2>
                  </div>

                  <span className="font-mono text-sm font-medium text-slate-300 tabular-nums">
                    {gameCount} {gameCount === 1 ? 'title' : 'titles'}
                  </span>
                </div>

                <div className="text-xs text-slate-400">
                  <span className="text-slate-300">Extensions: </span>
                  <span className="font-mono">
                    {plat.defaultExtensions.join(' · ') || 'APK Package'}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs">
                <span className="text-slate-400">
                  {plat.isNativeAndroid ? 'Native Android Runtime' : 'External Emulator Target'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(plat)}
                    aria-label={`Edit ${plat.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  {gameCount === 0 && (
                    <button
                      type="button"
                      onClick={() => onDeletePlatform(plat.id)}
                      aria-label={`Delete ${plat.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isCreating && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setIsCreating(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#151922] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  {editing ? 'Edit Platform' : 'New Custom Platform'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_110px]">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Platform Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Sega Dreamcast"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Short Code
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    placeholder="SDC"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3 py-2 font-mono text-sm uppercase text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Manufacturer
                </label>
                <input
                  type="text"
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  placeholder="e.g. Sega"
                  className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Default ROM Extensions (comma-separated)
                </label>
                <input
                  type="text"
                  value={extensions}
                  onChange={(e) => setExtensions(e.target.value)}
                  placeholder=".cdi, .gdi, .chd"
                  className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium text-slate-300">
                  System Accent Color
                </span>
                <div className="flex items-center gap-2.5">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setAccentHex(hex)}
                      aria-label={`Select color ${hex}`}
                      className={`h-8 w-8 rounded-lg border-2 transition-transform ${
                        accentHex === hex
                          ? 'scale-110 border-white'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={isNativeAndroid}
                  onChange={(e) => setIsNativeAndroid(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-[#0D1015] accent-[#3B82F6]"
                />
                <span>Native Android App Platform (uses APK Package Intents)</span>
              </label>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="min-h-[40px] rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-xl bg-[#3B82F6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2563EB]"
                >
                  {editing ? 'Update Platform' : 'Create Platform'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
