import { useRef, useState } from 'react';
import { FolderOpen, ImagePlus, Link2, Sparkles, Upload, X } from 'lucide-react';
import type {
  CoverSource,
  EmulatorConfig,
  Game,
  LaunchSourceType,
  Platform,
} from '../types/launcher';
import { saveCoverBlob } from '../storage/libraryDb';
import { CoverArtwork } from './CoverArtwork';

interface GameEditorModalProps {
  initialGame?: Game | null;
  platforms: Platform[];
  emulators: EmulatorConfig[];
  coverBlobMap: Record<string, string>;
  onSave: (game: Game, newCoverBlob?: { id: string; dataUrl: string }) => void;
  onClose: () => void;
}

export function GameEditorModal({
  initialGame,
  platforms,
  emulators,
  coverBlobMap,
  onSave,
  onClose,
}: GameEditorModalProps) {
  const isEditing = Boolean(initialGame);
  const firstNativePlat = platforms.find((p) => p.isNativeAndroid)?.id || platforms[0]?.id || '';
  const firstEmuPlat = platforms.find((p) => !p.isNativeAndroid)?.id || platforms[0]?.id || '';

  const [title, setTitle] = useState(initialGame?.title || '');
  const [sourceType, setSourceType] = useState<LaunchSourceType>(
    initialGame?.sourceType || 'emulator_rom'
  );
  const [platformId, setPlatformId] = useState(
    initialGame?.platformId ||
      (sourceType === 'native_android' ? firstNativePlat : firstEmuPlat)
  );
  const [emulatorId, setEmulatorId] = useState(
    initialGame?.emulatorId || emulators[0]?.id || ''
  );
  const [androidPackageName, setAndroidPackageName] = useState(
    initialGame?.androidPackageName || ''
  );
  const [androidLaunchActivity, setAndroidLaunchActivity] = useState(
    initialGame?.androidLaunchActivity || ''
  );
  const [romFileName, setRomFileName] = useState(initialGame?.romFileName || '');
  const [romUri, setRomUri] = useState(initialGame?.romUri || '');
  const [developer, setDeveloper] = useState(initialGame?.developer || '');
  const [releaseYear, setReleaseYear] = useState(
    String(initialGame?.releaseYear || new Date().getFullYear())
  );
  const [tagsText, setTagsText] = useState(
    initialGame?.tags.join(', ') || ''
  );
  const [notes, setNotes] = useState(initialGame?.notes || '');
  const [favorite, setFavorite] = useState(initialGame?.favorite || false);

  const [coverSource, setCoverSource] = useState<CoverSource>(
    initialGame?.coverSource || 'generated_typographic'
  );
  const [coverUrl, setCoverUrl] = useState(initialGame?.coverUrl || '');
  const [coverBlobId, setCoverBlobId] = useState(initialGame?.coverBlobId || '');
  const [pendingBlobPreview, setPendingBlobPreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const romPickerRef = useRef<HTMLInputElement>(null);

  const activePlatform = platforms.find((p) => p.id === platformId);
  const matchingEmulators = emulators.filter((e) =>
    e.platformIds.includes(platformId)
  );
  const emulatorOptions =
    matchingEmulators.length > 0 ? matchingEmulators : emulators;

  const handleSourceTypeChange = (nextType: LaunchSourceType) => {
    setSourceType(nextType);
    if (nextType === 'native_android') {
      const nativePlat = platforms.find((p) => p.isNativeAndroid);
      if (nativePlat) setPlatformId(nativePlat.id);
    } else {
      const emuPlat = platforms.find((p) => !p.isNativeAndroid);
      if (emuPlat) {
        setPlatformId(emuPlat.id);
        const match = emulators.find((e) => e.platformIds.includes(emuPlat.id));
        if (match) setEmulatorId(match.id);
      }
    }
  };

  const handlePlatformChange = (nextPlatformId: string) => {
    setPlatformId(nextPlatformId);
    const plat = platforms.find((p) => p.id === nextPlatformId);
    if (plat?.isNativeAndroid) {
      setSourceType('native_android');
    } else {
      setSourceType('emulator_rom');
      const match = emulators.find((e) => e.platformIds.includes(nextPlatformId));
      if (match) setEmulatorId(match.id);
    }
  };

  const handleLocalCoverUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobId = `cover-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const dataUrl = await saveCoverBlob(blobId, file);
    setCoverBlobId(blobId);
    setCoverSource('local_blob');
    setPendingBlobPreview(dataUrl);
  };

  const handleRomFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRomFileName(file.name);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }
    const emu = emulators.find((item) => item.id === emulatorId);
    const treeBase =
      emu?.romFolderUri ||
      'content://com.android.externalstorage.documents/tree/primary%3AROMs';
    setRomUri(`${treeBase}/document/${encodeURIComponent(file.name)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter a game title.');
      return;
    }
    if (sourceType === 'native_android' && !androidPackageName.trim()) {
      setErrorMsg('Please enter an Android package name (e.g. com.studio.game).');
      return;
    }

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const parsedYear = Number.parseInt(releaseYear, 10);
    const now = Date.now();

    const nextGame: Game = {
      id: initialGame?.id || `game-${now}`,
      title: title.trim(),
      sourceType,
      platformId,
      emulatorId: sourceType === 'emulator_rom' ? emulatorId : undefined,
      androidPackageName:
        sourceType === 'native_android' ? androidPackageName.trim() : undefined,
      androidLaunchActivity:
        sourceType === 'native_android' && androidLaunchActivity.trim()
          ? androidLaunchActivity.trim()
          : undefined,
      romFileName:
        sourceType === 'emulator_rom'
          ? romFileName.trim() || `${title.trim().replace(/\s+/g, '_')}.rom`
          : undefined,
      romUri:
        sourceType === 'emulator_rom'
          ? romUri.trim() ||
            `content://com.android.externalstorage.documents/tree/primary%3AROMs/document/${encodeURIComponent(
              romFileName.trim() || `${title.trim()}.rom`
            )}`
          : undefined,
      coverSource,
      coverUrl: coverSource === 'url' || coverSource === 'asset' ? coverUrl.trim() : '',
      coverBlobId: coverSource === 'local_blob' ? coverBlobId : undefined,
      tags: parsedTags,
      favorite,
      developer: developer.trim(),
      releaseYear: Number.isFinite(parsedYear) ? parsedYear : 2026,
      notes: notes.trim(),
      playtimeMinutes: initialGame?.playtimeMinutes ?? 0,
      playCount: initialGame?.playCount ?? 0,
      lastPlayedAt: initialGame?.lastPlayedAt ?? null,
      addedAt: initialGame?.addedAt ?? now,
    };

    const blobEntry =
      coverSource === 'local_blob' && coverBlobId && pendingBlobPreview
        ? { id: coverBlobId, dataUrl: pendingBlobPreview }
        : undefined;

    onSave(nextGame, blobEntry);
  };

  const previewGame: Game = {
    id: 'preview',
    title: title || 'Untitled Game',
    sourceType,
    platformId,
    coverSource,
    coverUrl,
    coverBlobId,
    tags: [],
    favorite,
    developer: developer || 'Developer',
    releaseYear: 2026,
    notes: '',
    playtimeMinutes: 0,
    playCount: 0,
    lastPlayedAt: null,
    addedAt: Date.now(),
  };

  const mergedBlobMap = pendingBlobPreview && coverBlobId
    ? { ...coverBlobMap, [coverBlobId]: pendingBlobPreview }
    : coverBlobMap;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-editor-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-[#151922] p-6 shadow-2xl md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2
            id="game-editor-title"
            className="font-display text-xl font-bold text-white"
          >
            {isEditing ? 'Edit Game Metadata & Cover' : 'Add Game to Library'}
          </h2>
          <button
            type="button"
            aria-label="Close editor"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-[190px_1fr]">
            {/* Cover Art Column */}
            <div className="space-y-3">
              <CoverArtwork
                game={previewGame}
                platform={activePlatform}
                coverBlobMap={mergedBlobMap}
                className="aspect-[3/4] w-full rounded-xl border border-white/10"
              />

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLocalCoverUpload}
              />

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/10"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upload Local Cover</span>
                </button>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCoverSource('url')}
                    className={`flex min-h-[36px] items-center justify-center gap-1 rounded-lg border text-xs transition-colors ${
                      coverSource === 'url' || coverSource === 'asset'
                        ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-white'
                        : 'border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Link2 className="h-3 w-3" aria-hidden="true" />
                    <span>URL</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoverSource('generated_typographic')}
                    className={`flex min-h-[36px] items-center justify-center gap-1 rounded-lg border text-xs transition-colors ${
                      coverSource === 'generated_typographic'
                        ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-white'
                        : 'border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Sleeve</span>
                  </button>
                </div>

                {(coverSource === 'url' || coverSource === 'asset') && (
                  <input
                    type="url"
                    value={coverUrl}
                    onChange={(e) => {
                      setCoverSource('url');
                      setCoverUrl(e.target.value);
                    }}
                    placeholder="https://... cover image URL"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                )}
              </div>
            </div>

            {/* Metadata Fields Column */}
            <div className="space-y-4">
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-300">
                  Launch Type
                </span>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#0D1015] p-1">
                  <button
                    type="button"
                    onClick={() => handleSourceTypeChange('emulator_rom')}
                    className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors ${
                      sourceType === 'emulator_rom'
                        ? 'bg-[#3B82F6] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Emulator ROM / ISO
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSourceTypeChange('native_android')}
                    className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors ${
                      sourceType === 'native_android'
                        ? 'bg-[#3B82F6] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Native Android App
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="game-title-input"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Game Title
                </label>
                <input
                  id="game-title-input"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Metroid Prime Remastered"
                  className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="game-platform-select"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Platform / System
                  </label>
                  <select
                    id="game-platform-select"
                    value={platformId}
                    onChange={(e) => handlePlatformChange(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  >
                    {platforms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.shortName})
                      </option>
                    ))}
                  </select>
                </div>

                {sourceType === 'emulator_rom' ? (
                  <div>
                    <label
                      htmlFor="game-emulator-select"
                      className="mb-1.5 block text-xs font-medium text-slate-300"
                    >
                      Emulator Profile
                    </label>
                    <select
                      id="game-emulator-select"
                      value={emulatorId}
                      onChange={(e) => setEmulatorId(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                    >
                      {emulatorOptions.map((emu) => (
                        <option key={emu.id} value={emu.id}>
                          {emu.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="game-package-input"
                      className="mb-1.5 block text-xs font-medium text-slate-300"
                    >
                      Android Package Name
                    </label>
                    <input
                      id="game-package-input"
                      type="text"
                      value={androidPackageName}
                      onChange={(e) => setAndroidPackageName(e.target.value)}
                      placeholder="com.studio.gamename"
                      className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {sourceType === 'emulator_rom' ? (
                <div className="space-y-3 rounded-xl border border-white/10 bg-[#11151C] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-300">
                      ROM / ISO File & SAF Document URI
                    </span>
                    <input
                      ref={romPickerRef}
                      type="file"
                      className="hidden"
                      onChange={handleRomFilePicked}
                    />
                    <button
                      type="button"
                      onClick={() => romPickerRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pick Local File</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={romFileName}
                    onChange={(e) => setRomFileName(e.target.value)}
                    placeholder="Filename (e.g. GameTitle_USA.chd)"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={romUri}
                    onChange={(e) => setRomUri(e.target.value)}
                    placeholder="content://com.android.externalstorage.documents/tree/..."
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3 py-2 font-mono text-xs text-slate-300 placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="game-activity-input"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Launch Activity (Optional)
                  </label>
                  <input
                    id="game-activity-input"
                    type="text"
                    value={androidLaunchActivity}
                    onChange={(e) => setAndroidLaunchActivity(e.target.value)}
                    placeholder="Defaults to PackageManager.getLaunchIntentForPackage()"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="game-dev-input"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Developer
                  </label>
                  <input
                    id="game-dev-input"
                    type="text"
                    value={developer}
                    onChange={(e) => setDeveloper(e.target.value)}
                    placeholder="Studio name"
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="game-year-input"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Release Year
                  </label>
                  <input
                    id="game-year-input"
                    type="number"
                    min={1975}
                    max={2035}
                    value={releaseYear}
                    onChange={(e) => setReleaseYear(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 font-mono text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="game-tags-input"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Tags (comma-separated)
                </label>
                <input
                  id="game-tags-input"
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="JRPG, Controller Ready, 60 FPS"
                  className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="game-notes-input"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Notes / Emulator Config
                </label>
                <textarea
                  id="game-notes-input"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Shader presets, controller mapping, or Driver notes"
                  className="w-full rounded-lg border border-white/15 bg-[#0D1015] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={favorite}
                  onChange={(e) => setFavorite(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-[#0D1015] accent-[#F59E0B]"
                />
                <span>Pin to Favorites</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2563EB]"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              <span>{isEditing ? 'Save Changes' : 'Add to Library'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
