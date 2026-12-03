import { useState } from 'react';
import { Cpu, Edit3, FolderOpen, Plus, Trash2, X } from 'lucide-react';
import type {
  EmulatorConfig,
  EmulatorUriMode,
  Game,
  Platform,
} from '../types/launcher';

interface EmulatorsManagerProps {
  emulators: EmulatorConfig[];
  platforms: Platform[];
  games: Game[];
  onSaveEmulator: (emulator: EmulatorConfig) => void;
  onDeleteEmulator: (id: string) => void;
}

export function EmulatorsManager({
  emulators,
  platforms,
  games,
  onSaveEmulator,
  onDeleteEmulator,
}: EmulatorsManagerProps) {
  const [editing, setEditing] = useState<EmulatorConfig | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [selectedPlatformIds, setSelectedPlatformIds] = useState<string[]>([]);
  const [packageName, setPackageName] = useState('');
  const [activityName, setActivityName] = useState('');
  const [intentAction, setIntentAction] = useState('android.intent.action.VIEW');
  const [uriMode, setUriMode] = useState<EmulatorUriMode>('saf_data_uri');
  const [romUriExtraKey, setRomUriExtraKey] = useState('');
  const [corePath, setCorePath] = useState('');
  const [mimeType, setMimeType] = useState('application/octet-stream');
  const [supportedExtensions, setSupportedExtensions] = useState('');
  const [romFolderDisplay, setRomFolderDisplay] = useState('');
  const [romFolderUri, setRomFolderUri] = useState('');

  const nonNativePlatforms = platforms.filter((p) => !p.isNativeAndroid);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSelectedPlatformIds(
      nonNativePlatforms[0] ? [nonNativePlatforms[0].id] : []
    );
    setPackageName('');
    setActivityName('');
    setIntentAction('android.intent.action.VIEW');
    setUriMode('saf_data_uri');
    setRomUriExtraKey('bootPath');
    setCorePath('');
    setMimeType('application/octet-stream');
    setSupportedExtensions('.iso, .chd');
    setRomFolderDisplay('/storage/emulated/0/ROMs/Custom');
    setRomFolderUri(
      'content://com.android.externalstorage.documents/tree/primary%3AROMs%2FCustom'
    );
    setIsModalOpen(true);
  };

  const openEdit = (emu: EmulatorConfig) => {
    setEditing(emu);
    setName(emu.name);
    setSelectedPlatformIds(emu.platformIds);
    setPackageName(emu.packageName);
    setActivityName(emu.activityName);
    setIntentAction(emu.intentAction);
    setUriMode(emu.uriMode);
    setRomUriExtraKey(emu.romUriExtraKey);
    setCorePath(emu.corePath);
    setMimeType(emu.mimeType);
    setSupportedExtensions(emu.supportedExtensions.join(', '));
    setRomFolderDisplay(emu.romFolderDisplay);
    setRomFolderUri(emu.romFolderUri);
    setIsModalOpen(true);
  };

  const togglePlatform = (id: string) => {
    setSelectedPlatformIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !packageName.trim()) return;

    const exts = supportedExtensions
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (s.startsWith('.') ? s : `.${s}`));

    onSaveEmulator({
      id: editing?.id || `emu-${Date.now()}`,
      name: name.trim(),
      platformIds: selectedPlatformIds,
      packageName: packageName.trim(),
      activityName: activityName.trim() || `${packageName.trim()}.MainActivity`,
      intentAction: intentAction.trim() || 'android.intent.action.VIEW',
      uriMode,
      romUriExtraKey: romUriExtraKey.trim(),
      corePath: corePath.trim(),
      mimeType: mimeType.trim() || '*/*',
      supportedExtensions: exts,
      romFolderDisplay: romFolderDisplay.trim(),
      romFolderUri: romFolderUri.trim(),
      createdAt: editing?.createdAt || Date.now(),
    });

    setIsModalOpen(false);
    setEditing(null);
  };

  return (
    <section className="mx-auto max-w-[1400px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Emulator Profiles & Intents
          </h1>
          <p className="max-w-2xl text-sm text-slate-400">
            Configure Android emulator packages, launch activities, SAF ROM
            directories, supported extensions, and URI Intent passing modes.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2563EB]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Emulator Profile</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {emulators.map((emu) => {
          const linkedGames = games.filter((g) => g.emulatorId === emu.id).length;
          const platNames = emu.platformIds
            .map((pid) => platforms.find((p) => p.id === pid)?.shortName)
            .filter(Boolean)
            .join(' · ');

          return (
            <div
              key={emu.id}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#151922] p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-slate-400">
                      {platNames || 'Unassigned'} · {emu.uriMode === 'saf_data_uri'
                        ? 'Intent Data URI'
                        : emu.uriMode === 'retroarch_core'
                          ? 'RetroArch Core + LIBRETRO'
                          : `Extra: ${emu.romUriExtraKey}`}
                    </p>
                    <h2 className="mt-1 font-display text-lg font-semibold text-white">
                      {emu.name}
                    </h2>
                  </div>

                  <span className="font-mono text-xs text-slate-300 tabular-nums">
                    {linkedGames} {linkedGames === 1 ? 'game' : 'games'}
                  </span>
                </div>

                <div className="space-y-1.5 rounded-xl border border-white/10 bg-[#0D1015] p-3 font-mono text-xs">
                  <p className="text-slate-200 break-all">
                    Component: {emu.packageName}/{emu.activityName}
                  </p>
                  <p className="text-slate-400 break-all">
                    Action: {emu.intentAction} · MIME: {emu.mimeType}
                  </p>
                  {emu.corePath && (
                    <p className="text-blue-300 break-all">
                      Core: {emu.corePath}
                    </p>
                  )}
                  <div className="flex items-center gap-1.5 pt-1 text-slate-400">
                    <FolderOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{emu.romFolderDisplay}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-400">
                  <span className="text-slate-300">Extensions: </span>
                  <span className="font-mono">
                    {emu.supportedExtensions.join(' · ')}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end gap-1 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(emu)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Configure</span>
                </button>
                {linkedGames === 0 && (
                  <button
                    type="button"
                    onClick={() => onDeleteEmulator(emu.id)}
                    aria-label={`Delete ${emu.name}`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#151922] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  {editing ? 'Edit Emulator Profile' : 'New Emulator Profile'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Emulator Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. DuckStation"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Android Package Name
                  </label>
                  <input
                    type="text"
                    required
                    value={packageName}
                    onChange={(e) => setPackageName(e.target.value)}
                    placeholder="com.github.stenzek.duckstation"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Target Activity
                  </label>
                  <input
                    type="text"
                    value={activityName}
                    onChange={(e) => setActivityName(e.target.value)}
                    placeholder="com.github.stenzek.duckstation.EmulationActivity"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Intent Action
                  </label>
                  <input
                    type="text"
                    value={intentAction}
                    onChange={(e) => setIntentAction(e.target.value)}
                    placeholder="android.intent.action.VIEW"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    URI Passing Strategy
                  </label>
                  <select
                    value={uriMode}
                    onChange={(e) =>
                      setUriMode(e.target.value as EmulatorUriMode)
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  >
                    <option value="saf_data_uri">
                      Intent.setDataAndType(SAF URI)
                    </option>
                    <option value="file_path_extra">
                      Intent.putExtra(key, ROM URI)
                    </option>
                    <option value="retroarch_core">
                      RetroArch (ROM + LIBRETRO core)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    MIME Type
                  </label>
                  <input
                    type="text"
                    value={mimeType}
                    onChange={(e) => setMimeType(e.target.value)}
                    placeholder="application/octet-stream"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              {uriMode !== 'saf_data_uri' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Intent Extra Key
                    </label>
                    <input
                      type="text"
                      value={romUriExtraKey}
                      onChange={(e) => setRomUriExtraKey(e.target.value)}
                      placeholder="bootPath / AutoStartFile / ROM"
                      className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                  {uriMode === 'retroarch_core' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        Libretro Core Path
                      </label>
                      <input
                        type="text"
                        value={corePath}
                        onChange={(e) => setCorePath(e.target.value)}
                        placeholder="/data/data/com.retroarch.aarch64/cores/..."
                        className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <span className="mb-2 block text-xs font-medium text-slate-300">
                  Target Platforms
                </span>
                <div className="flex flex-wrap gap-2">
                  {nonNativePlatforms.map((plat) => {
                    const active = selectedPlatformIds.includes(plat.id);
                    return (
                      <button
                        key={plat.id}
                        type="button"
                        onClick={() => togglePlatform(plat.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#3B82F6] bg-[#3B82F6]/20 text-white'
                            : 'border-white/10 bg-[#0D1015] text-slate-400 hover:text-white'
                        }`}
                      >
                        {plat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Supported File Extensions
                  </label>
                  <input
                    type="text"
                    value={supportedExtensions}
                    onChange={(e) => setSupportedExtensions(e.target.value)}
                    placeholder=".chd, .iso, .cso"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    ROM Folder Display Path
                  </label>
                  <input
                    type="text"
                    value={romFolderDisplay}
                    onChange={(e) => setRomFolderDisplay(e.target.value)}
                    placeholder="/storage/emulated/0/ROMs/PS2"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Persisted SAF Tree URI
                </label>
                <input
                  type="text"
                  value={romFolderUri}
                  onChange={(e) => setRomFolderUri(e.target.value)}
                  placeholder="content://com.android.externalstorage.documents/tree/..."
                  className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-xs text-slate-300 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[40px] rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-xl bg-[#3B82F6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2563EB]"
                >
                  {editing ? 'Update Profile' : 'Save Emulator Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
