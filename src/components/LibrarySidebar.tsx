import {
  Clock,
  Cpu,
  Gamepad2,
  Layers,
  RotateCcw,
  Smartphone,
  Star,
  Tag,
} from 'lucide-react';
import type { EmulatorConfig, Game, Platform } from '../types/launcher';

export type QuickFilter =
  | 'all'
  | 'recent'
  | 'favorites'
  | 'native_android'
  | 'emulator_rom';

interface LibrarySidebarProps {
  games: Game[];
  platforms: Platform[];
  emulators: EmulatorConfig[];
  quickFilter: QuickFilter;
  selectedPlatformId: string | null;
  selectedEmulatorId: string | null;
  selectedTag: string | null;
  onSelectQuickFilter: (filter: QuickFilter) => void;
  onSelectPlatform: (id: string | null) => void;
  onSelectEmulator: (id: string | null) => void;
  onSelectTag: (tag: string | null) => void;
  onResetFilters: () => void;
  onResetDemoData: () => void;
}

export function LibrarySidebar({
  games,
  platforms,
  emulators,
  quickFilter,
  selectedPlatformId,
  selectedEmulatorId,
  selectedTag,
  onSelectQuickFilter,
  onSelectPlatform,
  onSelectEmulator,
  onSelectTag,
  onResetFilters,
  onResetDemoData,
}: LibrarySidebarProps) {
  const allTags = Array.from(
    new Set(games.flatMap((g) => g.tags))
  ).sort((a, b) => a.localeCompare(b));

  const counts = {
    all: games.length,
    recent: games.filter((g) => g.lastPlayedAt !== null).length,
    favorites: games.filter((g) => g.favorite).length,
    native_android: games.filter((g) => g.sourceType === 'native_android').length,
    emulator_rom: games.filter((g) => g.sourceType === 'emulator_rom').length,
  };

  const hasActiveFilter =
    quickFilter !== 'all' ||
    selectedPlatformId !== null ||
    selectedEmulatorId !== null ||
    selectedTag !== null;

  const quickItems: {
    id: QuickFilter;
    label: string;
    count: number;
    icon: typeof Gamepad2;
  }[] = [
    { id: 'all', label: 'All Titles', count: counts.all, icon: Gamepad2 },
    { id: 'recent', label: 'Recently Played', count: counts.recent, icon: Clock },
    { id: 'favorites', label: 'Favorites', count: counts.favorites, icon: Star },
    { id: 'native_android', label: 'Native Android', count: counts.native_android, icon: Smartphone },
    { id: 'emulator_rom', label: 'Emulated ROMs', count: counts.emulator_rom, icon: Cpu },
  ];

  return (
    <aside className="flex h-full flex-col justify-between gap-6 border-r border-white/10 bg-[#11151C] p-4">
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="flex items-center justify-between px-2 pb-1">
            <h2 className="text-xs font-semibold tracking-wide text-slate-400">
              Collections
            </h2>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-medium text-[#3B82F6] hover:text-blue-400 whitespace-nowrap"
              >
                Clear
              </button>
            )}
          </div>

          {quickItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              quickFilter === item.id &&
              !selectedPlatformId &&
              !selectedEmulatorId &&
              !selectedTag;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectQuickFilter(item.id)}
                className={`flex min-h-[40px] w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#3B82F6]/15 font-medium text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[#3B82F6]' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2 px-2 pb-1">
            <Layers className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <h2 className="text-xs font-semibold tracking-wide text-slate-400">
              Platforms
            </h2>
          </div>

          {platforms.map((platform) => {
            const count = games.filter((g) => g.platformId === platform.id).length;
            const isActive = selectedPlatformId === platform.id;
            return (
              <button
                key={platform.id}
                type="button"
                onClick={() =>
                  onSelectPlatform(isActive ? null : platform.id)
                }
                className={`flex min-h-[40px] w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#3B82F6]/15 font-medium text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span className="font-mono text-[11px] font-medium text-slate-400 w-8 text-left shrink-0">
                    {platform.shortName}
                  </span>
                  <span className="truncate">{platform.name}</span>
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2 px-2 pb-1">
            <Cpu className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <h2 className="text-xs font-semibold tracking-wide text-slate-400">
              Emulators
            </h2>
          </div>

          {emulators.map((emu) => {
            const count = games.filter((g) => g.emulatorId === emu.id).length;
            const isActive = selectedEmulatorId === emu.id;
            return (
              <button
                key={emu.id}
                type="button"
                onClick={() => onSelectEmulator(isActive ? null : emu.id)}
                className={`flex min-h-[40px] w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#3B82F6]/15 font-medium text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="truncate">{emu.name}</span>
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {allTags.length > 0 && (
          <div className="space-y-2 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2 px-2">
              <Tag className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <h2 className="text-xs font-semibold tracking-wide text-slate-400">
                Tags
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5 px-1">
              {allTags.map((tag) => {
                const isActive = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onSelectTag(isActive ? null : tag)}
                    className={`rounded-md px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#3B82F6] font-medium text-white'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={onResetDemoData}
          className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Starter Library</span>
        </button>
      </div>
    </aside>
  );
}
