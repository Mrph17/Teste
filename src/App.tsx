import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Filter,
  LayoutGrid,
  List,
  Play,
  Rows3,
  Search,
  Star,
  X,
} from 'lucide-react';
import type {
  CoverDensity,
  EmulatorConfig,
  Game,
  LibraryState,
  NavSection,
  Platform,
  SortOption,
  ViewMode,
} from './types/launcher';
import {
  loadAllCoverBlobs,
  loadLibraryState,
  resetLibraryToSeed,
  saveLibraryState,
} from './storage/libraryDb';
import { createSeedLibraryState } from './data/seedLibrary';
import { TopBar } from './components/TopBar';
import { LibrarySidebar, type QuickFilter } from './components/LibrarySidebar';
import { CoverArtwork } from './components/CoverArtwork';
import { GameDetailModal } from './components/GameDetailModal';
import { GameEditorModal } from './components/GameEditorModal';
import { PlatformsManager } from './components/PlatformsManager';
import { EmulatorsManager } from './components/EmulatorsManager';
import { ArchitectureSpecView } from './components/ArchitectureSpecView';

function formatHours(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  return `${(minutes / 60).toFixed(1)}h`;
}

export default function App() {
  const [state, setState] = useState<LibraryState>(() =>
    createSeedLibraryState()
  );
  const [coverBlobMap, setCoverBlobMap] = useState<Record<string, string>>({});
  const [hydrated, setHydrated] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('library');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [selectedPlatformId, setSelectedPlatformId] = useState<string | null>(
    null
  );
  const [selectedEmulatorId, setSelectedEmulatorId] = useState<string | null>(
    null
  );
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [detailGameId, setDetailGameId] = useState<string | null>(null);
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([loadLibraryState(), loadAllCoverBlobs()]).then(
      ([loadedState, blobs]) => {
        if (!active) return;
        setState(loadedState);
        setCoverBlobMap(blobs);
        setHydrated(true);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void saveLibraryState(state);
  }, [state, hydrated]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const platformMap = useMemo(
    () => new Map(state.platforms.map((p) => [p.id, p])),
    [state.platforms]
  );

  const emulatorMap = useMemo(
    () => new Map(state.emulators.map((e) => [e.id, e])),
    [state.emulators]
  );

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matches = state.games.filter((game) => {
      if (selectedPlatformId && game.platformId !== selectedPlatformId) {
        return false;
      }
      if (selectedEmulatorId && game.emulatorId !== selectedEmulatorId) {
        return false;
      }
      if (selectedTag && !game.tags.includes(selectedTag)) {
        return false;
      }
      if (
        !selectedPlatformId &&
        !selectedEmulatorId &&
        !selectedTag
      ) {
        if (quickFilter === 'favorites' && !game.favorite) return false;
        if (quickFilter === 'recent' && game.lastPlayedAt === null) return false;
        if (
          quickFilter === 'native_android' &&
          game.sourceType !== 'native_android'
        ) {
          return false;
        }
        if (
          quickFilter === 'emulator_rom' &&
          game.sourceType !== 'emulator_rom'
        ) {
          return false;
        }
      }

      if (q) {
        const platName = platformMap.get(game.platformId)?.name.toLowerCase() || '';
        const emuName = game.emulatorId
          ? emulatorMap.get(game.emulatorId)?.name.toLowerCase() || ''
          : '';
        const haystack = [
          game.title,
          game.developer,
          platName,
          emuName,
          ...game.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...matches];
    switch (state.preferences.sortBy) {
      case 'recent':
        sorted.sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0));
        break;
      case 'title':
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'playtime':
        sorted.sort((a, b) => b.playtimeMinutes - a.playtimeMinutes);
        break;
      case 'added':
        sorted.sort((a, b) => b.addedAt - a.addedAt);
        break;
    }
    return sorted;
  }, [
    state.games,
    state.preferences.sortBy,
    quickFilter,
    selectedPlatformId,
    selectedEmulatorId,
    selectedTag,
    searchQuery,
    platformMap,
    emulatorMap,
  ]);

  const shelfGroups = useMemo(() => {
    const groups: { platform: Platform; games: Game[] }[] = [];
    for (const plat of state.platforms) {
      const items = filteredGames.filter((g) => g.platformId === plat.id);
      if (items.length > 0) {
        groups.push({ platform: plat, games: items });
      }
    }
    return groups;
  }, [state.platforms, filteredGames]);

  const activeDetailGame = useMemo(
    () => state.games.find((g) => g.id === detailGameId) || null,
    [state.games, detailGameId]
  );

  const handlePlayGame = (game: Game) => {
    setState((prev) => ({
      ...prev,
      games: prev.games.map((g) =>
        g.id === game.id
          ? {
              ...g,
              playCount: g.playCount + 1,
              playtimeMinutes: g.playtimeMinutes + 15,
              lastPlayedAt: Date.now(),
            }
          : g
      ),
    }));
  };

  const handleToggleFavorite = (gameId: string) => {
    setState((prev) => ({
      ...prev,
      games: prev.games.map((g) =>
        g.id === gameId ? { ...g, favorite: !g.favorite } : g
      ),
    }));
  };

  const handleSaveGame = (
    savedGame: Game,
    newCoverBlob?: { id: string; dataUrl: string }
  ) => {
    if (newCoverBlob) {
      setCoverBlobMap((prev) => ({
        ...prev,
        [newCoverBlob.id]: newCoverBlob.dataUrl,
      }));
    }

    setState((prev) => {
      const exists = prev.games.some((g) => g.id === savedGame.id);
      return {
        ...prev,
        games: exists
          ? prev.games.map((g) => (g.id === savedGame.id ? savedGame : g))
          : [savedGame, ...prev.games],
      };
    });

    setEditorOpen(false);
    setEditingGame(null);
    setDetailGameId(savedGame.id);
  };

  const handleDeleteGame = (gameId: string) => {
    setState((prev) => ({
      ...prev,
      games: prev.games.filter((g) => g.id !== gameId),
    }));
    if (detailGameId === gameId) setDetailGameId(null);
  };

  const handleSavePlatform = (plat: Platform) => {
    setState((prev) => {
      const exists = prev.platforms.some((p) => p.id === plat.id);
      return {
        ...prev,
        platforms: exists
          ? prev.platforms.map((p) => (p.id === plat.id ? plat : p))
          : [...prev.platforms, plat],
      };
    });
  };

  const handleDeletePlatform = (id: string) => {
    setState((prev) => ({
      ...prev,
      platforms: prev.platforms.filter((p) => p.id !== id),
    }));
  };

  const handleSaveEmulator = (emu: EmulatorConfig) => {
    setState((prev) => {
      const exists = prev.emulators.some((e) => e.id === emu.id);
      return {
        ...prev,
        emulators: exists
          ? prev.emulators.map((e) => (e.id === emu.id ? emu : e))
          : [...prev.emulators, emu],
      };
    });
  };

  const handleDeleteEmulator = (id: string) => {
    setState((prev) => ({
      ...prev,
      emulators: prev.emulators.filter((e) => e.id !== id),
    }));
  };

  const handleResetFilters = () => {
    setQuickFilter('all');
    setSelectedPlatformId(null);
    setSelectedEmulatorId(null);
    setSelectedTag(null);
    setSearchQuery('');
  };

  const handleResetDemoData = async () => {
    const fresh = await resetLibraryToSeed();
    setState(fresh);
    setCoverBlobMap({});
    handleResetFilters();
  };

  const setViewMode = (viewMode: ViewMode) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, viewMode },
    }));
  };

  const setSortBy = (sortBy: SortOption) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, sortBy },
    }));
  };

  const setCoverDensity = (coverDensity: CoverDensity) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, coverDensity },
    }));
  };

  const gridColsClass =
    state.preferences.coverDensity === 'compact'
      ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6'
      : state.preferences.coverDensity === 'showcase'
        ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4'
        : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5';

  const activeFilterSummary = useMemo(() => {
    if (selectedPlatformId) {
      return platformMap.get(selectedPlatformId)?.name || 'Platform';
    }
    if (selectedEmulatorId) {
      return emulatorMap.get(selectedEmulatorId)?.name || 'Emulator';
    }
    if (selectedTag) {
      return `Tag: ${selectedTag}`;
    }
    const labels: Record<QuickFilter, string> = {
      all: 'All Titles',
      recent: 'Recently Played',
      favorites: 'Favorites',
      native_android: 'Native Android',
      emulator_rom: 'Emulated ROMs',
    };
    return labels[quickFilter];
  }, [
    quickFilter,
    selectedPlatformId,
    selectedEmulatorId,
    selectedTag,
    platformMap,
    emulatorMap,
  ]);

  const featuredGame = useMemo(() => {
    const sortedByRecent = [...state.games].sort(
      (a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0)
    );
    return sortedByRecent[0] || null;
  }, [state.games]);

  return (
    <div className="min-h-screen bg-[#0D1015] pb-16 text-[#F1F5F9] md:pb-0">
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onOpenAddGame={() => {
          setEditingGame(null);
          setEditorOpen(true);
        }}
      />

      {activeSection === 'library' && (
        <div className="mx-auto flex max-w-[1600px]">
          {/* Desktop Sidebar */}
          <div className="hidden w-[260px] shrink-0 lg:block">
            <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
              <LibrarySidebar
                games={state.games}
                platforms={state.platforms}
                emulators={state.emulators}
                quickFilter={quickFilter}
                selectedPlatformId={selectedPlatformId}
                selectedEmulatorId={selectedEmulatorId}
                selectedTag={selectedTag}
                onSelectQuickFilter={(f) => {
                  setQuickFilter(f);
                  setSelectedPlatformId(null);
                  setSelectedEmulatorId(null);
                  setSelectedTag(null);
                }}
                onSelectPlatform={(id) => {
                  setSelectedPlatformId(id);
                  setSelectedEmulatorId(null);
                  setSelectedTag(null);
                }}
                onSelectEmulator={(id) => {
                  setSelectedEmulatorId(id);
                  setSelectedPlatformId(null);
                  setSelectedTag(null);
                }}
                onSelectTag={(tag) => {
                  setSelectedTag(tag);
                  setSelectedPlatformId(null);
                  setSelectedEmulatorId(null);
                }}
                onResetFilters={handleResetFilters}
                onResetDemoData={handleResetDemoData}
              />
            </div>
          </div>

          {/* Mobile Sidebar Sheet */}
          {mobileFilterOpen && (
            <div
              className="fixed inset-0 z-50 flex bg-black/70 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileFilterOpen(false)}
            >
              <div
                className="relative h-full w-[280px] overflow-y-auto bg-[#11151C]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <span className="font-display text-base font-semibold text-white">
                    Filter Library
                  </span>
                  <button
                    type="button"
                    aria-label="Close filters"
                    onClick={() => setMobileFilterOpen(false)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <LibrarySidebar
                  games={state.games}
                  platforms={state.platforms}
                  emulators={state.emulators}
                  quickFilter={quickFilter}
                  selectedPlatformId={selectedPlatformId}
                  selectedEmulatorId={selectedEmulatorId}
                  selectedTag={selectedTag}
                  onSelectQuickFilter={(f) => {
                    setQuickFilter(f);
                    setSelectedPlatformId(null);
                    setSelectedEmulatorId(null);
                    setSelectedTag(null);
                    setMobileFilterOpen(false);
                  }}
                  onSelectPlatform={(id) => {
                    setSelectedPlatformId(id);
                    setSelectedEmulatorId(null);
                    setSelectedTag(null);
                    setMobileFilterOpen(false);
                  }}
                  onSelectEmulator={(id) => {
                    setSelectedEmulatorId(id);
                    setSelectedPlatformId(null);
                    setSelectedTag(null);
                    setMobileFilterOpen(false);
                  }}
                  onSelectTag={(tag) => {
                    setSelectedTag(tag);
                    setSelectedPlatformId(null);
                    setSelectedEmulatorId(null);
                    setMobileFilterOpen(false);
                  }}
                  onResetFilters={() => {
                    handleResetFilters();
                    setMobileFilterOpen(false);
                  }}
                  onResetDemoData={handleResetDemoData}
                />
              </div>
            </div>
          )}

          {/* Main Library Stage */}
          <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {/* Playnite Resume Spotlight (only shown on unfiltered All Titles view with no active search) */}
            {featuredGame &&
              quickFilter === 'all' &&
              !selectedPlatformId &&
              !selectedEmulatorId &&
              !selectedTag &&
              !searchQuery && (
                <section className="mb-8 rounded-2xl border border-white/10 bg-[#151922] p-5 sm:p-6">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4 min-w-0">
                      <button
                        type="button"
                        onClick={() => setDetailGameId(featuredGame.id)}
                        className="h-24 w-[72px] shrink-0 overflow-hidden rounded-lg border border-white/10 focus-visible:outline-2 focus-visible:outline-[#3B82F6]"
                      >
                        <CoverArtwork
                          game={featuredGame}
                          platform={platformMap.get(featuredGame.platformId)}
                          coverBlobMap={coverBlobMap}
                          className="h-full w-full"
                        />
                      </button>

                      <div className="min-w-0 space-y-1">
                        <p className="text-xs font-medium text-slate-400">
                          Continue Playing
                          <span aria-hidden="true" className="mx-1.5">
                            ·
                          </span>
                          {platformMap.get(featuredGame.platformId)?.name}
                          <span aria-hidden="true" className="mx-1.5">
                            ·
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatHours(featuredGame.playtimeMinutes)}
                          </span>
                        </p>
                        <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl truncate">
                          {featuredGame.title}
                        </h1>
                        <p className="text-xs text-slate-400 truncate">
                          {featuredGame.sourceType === 'native_android'
                            ? featuredGame.androidPackageName
                            : `${
                                emulatorMap.get(featuredGame.emulatorId || '')
                                  ?.name || 'Emulator'
                              } · ${featuredGame.romFileName}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDetailGameId(featuredGame.id)}
                        className="min-h-[42px] rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handlePlayGame(featuredGame);
                          setDetailGameId(featuredGame.id);
                        }}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB] active:scale-[0.98] whitespace-nowrap"
                      >
                        <Play
                          className="h-4 w-4 fill-current"
                          aria-hidden="true"
                        />
                        <span>Play</span>
                      </button>
                    </div>
                  </div>
                </section>
              )}

            {/* Library Toolbar */}
            <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/10 bg-[#151922] px-3.5 py-2 text-sm font-medium text-slate-200 lg:hidden"
                >
                  <Filter className="h-4 w-4" aria-hidden="true" />
                  <span>Filters</span>
                </button>

                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    {activeFilterSummary}
                  </h2>
                  <p className="font-mono text-xs text-slate-400 tabular-nums">
                    {filteredGames.length}{' '}
                    {filteredGames.length === 1 ? 'title' : 'titles'} · Browser
                    preview with IndexedDB storage
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:w-64 sm:flex-none">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search games, tags... ( / )"
                    aria-label="Search games"
                    className="h-[42px] w-full rounded-xl border border-white/10 bg-[#151922] pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>

                <div className="relative">
                  <ArrowUpDown
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <select
                    aria-label="Sort games"
                    value={state.preferences.sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="h-[42px] rounded-xl border border-white/10 bg-[#151922] pl-8 pr-3 text-xs font-medium text-slate-200 focus:border-[#3B82F6] focus:outline-none"
                  >
                    <option value="recent">Recently Played</option>
                    <option value="title">Title (A–Z)</option>
                    <option value="playtime">Most Played</option>
                    <option value="added">Date Added</option>
                  </select>
                </div>

                {state.preferences.viewMode === 'grid' && (
                  <select
                    aria-label="Cover density"
                    value={state.preferences.coverDensity}
                    onChange={(e) =>
                      setCoverDensity(e.target.value as CoverDensity)
                    }
                    className="hidden h-[42px] rounded-xl border border-white/10 bg-[#151922] px-3 text-xs font-medium text-slate-200 sm:block focus:border-[#3B82F6] focus:outline-none"
                  >
                    <option value="compact">Compact Grid</option>
                    <option value="comfortable">Standard Grid</option>
                    <option value="showcase">Large Covers</option>
                  </select>
                )}

                <div
                  role="group"
                  aria-label="View layout"
                  className="flex items-center rounded-xl border border-white/10 bg-[#151922] p-1"
                >
                  <button
                    type="button"
                    aria-label="Grid view"
                    onClick={() => setViewMode('grid')}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                      state.preferences.viewMode === 'grid'
                        ? 'bg-[#3B82F6] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Shelf view"
                    onClick={() => setViewMode('shelf')}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                      state.preferences.viewMode === 'shelf'
                        ? 'bg-[#3B82F6] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Rows3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="List view"
                    onClick={() => setViewMode('list')}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                      state.preferences.viewMode === 'list'
                        ? 'bg-[#3B82F6] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Empty State */}
            {filteredGames.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#151922] px-6 py-16 text-center">
                <p className="font-display text-lg font-semibold text-white">
                  No matching games found
                </p>
                <p className="mt-1 max-w-md text-sm text-slate-400">
                  Adjust your active platform, emulator, or search query, or add
                  a new game manually to this library.
                </p>
                <div className="mt-5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[40px] rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/5"
                  >
                    Clear Filters
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGame(null);
                      setEditorOpen(true);
                    }}
                    className="min-h-[40px] rounded-xl bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2563EB]"
                  >
                    Add Game
                  </button>
                </div>
              </div>
            ) : state.preferences.viewMode === 'grid' ? (
              /* GRID VIEW */
              <div className={`grid gap-5 ${gridColsClass}`}>
                {filteredGames.map((game) => {
                  const platform = platformMap.get(game.platformId);
                  const emulator = game.emulatorId
                    ? emulatorMap.get(game.emulatorId)
                    : undefined;
                  return (
                    <article
                      key={game.id}
                      className="group flex flex-col space-y-2.5"
                    >
                      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#151922] transition-colors group-hover:border-[#3B82F6]/60">
                        <button
                          type="button"
                          onClick={() => setDetailGameId(game.id)}
                          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#3B82F6]"
                        >
                          <CoverArtwork
                            game={game}
                            platform={platform}
                            coverBlobMap={coverBlobMap}
                            className="aspect-[3/4] w-full"
                          />
                        </button>

                        {game.favorite && (
                          <button
                            type="button"
                            aria-label="Remove from favorites"
                            onClick={() => handleToggleFavorite(game.id)}
                            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D1015]/80 text-[#F59E0B] backdrop-blur-sm transition-transform hover:scale-105"
                          >
                            <Star className="h-4 w-4 fill-current" />
                          </button>
                        )}

                        <button
                          type="button"
                          aria-label={`Play ${game.title}`}
                          onClick={() => {
                            handlePlayGame(game);
                            setDetailGameId(game.id);
                          }}
                          className="absolute bottom-3 right-3 flex h-10 w-10 translate-y-1 items-center justify-center rounded-xl bg-[#3B82F6] text-white opacity-0 shadow-lg transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 hover:bg-[#2563EB]"
                        >
                          <Play className="h-4 w-4 fill-current" />
                        </button>
                      </div>

                      <div className="px-0.5">
                        <button
                          type="button"
                          onClick={() => setDetailGameId(game.id)}
                          className="w-full text-left font-display text-sm font-semibold leading-snug text-white hover:text-[#3B82F6] line-clamp-1"
                        >
                          {game.title}
                        </button>
                        <p className="mt-0.5 text-xs text-slate-400 truncate">
                          {platform?.shortName || 'SYS'}
                          <span aria-hidden="true" className="mx-1">
                            ·
                          </span>
                          {game.sourceType === 'native_android'
                            ? 'Android'
                            : emulator?.name || 'Emulator'}
                          <span aria-hidden="true" className="mx-1">
                            ·
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatHours(game.playtimeMinutes)}
                          </span>
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : state.preferences.viewMode === 'shelf' ? (
              /* PLAYNITE SHELF VIEW */
              <div className="space-y-8">
                {shelfGroups.map(({ platform, games: shelfGames }) => (
                  <section key={platform.id} className="space-y-3">
                    <div className="flex items-baseline justify-between border-b border-white/10 pb-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 rounded-sm"
                          style={{ backgroundColor: platform.accentHex }}
                          aria-hidden="true"
                        />
                        <h3 className="font-display text-base font-semibold text-white">
                          {platform.name}
                        </h3>
                      </div>
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {shelfGames.length}{' '}
                        {shelfGames.length === 1 ? 'title' : 'titles'}
                      </span>
                    </div>

                    <div className="flex gap-4 overflow-x-auto pb-3">
                      {shelfGames.map((game) => {
                        const emulator = game.emulatorId
                          ? emulatorMap.get(game.emulatorId)
                          : undefined;
                        return (
                          <article
                            key={game.id}
                            className="group w-[170px] shrink-0 space-y-2 sm:w-[190px]"
                          >
                            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#151922] transition-colors group-hover:border-[#3B82F6]/60">
                              <button
                                type="button"
                                onClick={() => setDetailGameId(game.id)}
                                className="block w-full text-left"
                              >
                                <CoverArtwork
                                  game={game}
                                  platform={platform}
                                  coverBlobMap={coverBlobMap}
                                  className="aspect-[3/4] w-full"
                                />
                              </button>
                              <button
                                type="button"
                                aria-label={`Play ${game.title}`}
                                onClick={() => {
                                  handlePlayGame(game);
                                  setDetailGameId(game.id);
                                }}
                                className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#3B82F6] text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 hover:bg-[#2563EB]"
                              >
                                <Play className="h-4 w-4 fill-current" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => setDetailGameId(game.id)}
                              className="w-full text-left font-display text-sm font-semibold text-white hover:text-[#3B82F6] truncate block"
                            >
                              {game.title}
                            </button>
                            <p className="text-xs text-slate-400 truncate">
                              {game.sourceType === 'native_android'
                                ? 'Native APK'
                                : emulator?.name || 'Emulator'}{' '}
                              ·{' '}
                              <span className="font-mono tabular-nums">
                                {formatHours(game.playtimeMinutes)}
                              </span>
                            </p>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              /* LIST VIEW */
              <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#151922]">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-slate-400">
                      <th className="px-4 py-3 font-semibold">Title</th>
                      <th className="px-4 py-3 font-semibold">Platform</th>
                      <th className="px-4 py-3 font-semibold">Target</th>
                      <th className="px-4 py-3 text-right font-semibold">
                        Playtime
                      </th>
                      <th className="px-4 py-3 text-right font-semibold">
                        Launch
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredGames.map((game) => {
                      const platform = platformMap.get(game.platformId);
                      const emulator = game.emulatorId
                        ? emulatorMap.get(game.emulatorId)
                        : undefined;
                      return (
                        <tr
                          key={game.id}
                          className="transition-colors hover:bg-white/[0.03]"
                        >
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => setDetailGameId(game.id)}
                              className="flex items-center gap-3 text-left"
                            >
                              <div className="h-12 w-9 shrink-0 overflow-hidden rounded border border-white/10">
                                <CoverArtwork
                                  game={game}
                                  platform={platform}
                                  coverBlobMap={coverBlobMap}
                                  className="h-full w-full"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 font-display font-semibold text-white hover:text-[#3B82F6]">
                                  <span className="truncate">{game.title}</span>
                                  {game.favorite && (
                                    <Star className="h-3.5 w-3.5 shrink-0 fill-[#F59E0B] text-[#F59E0B]" />
                                  )}
                                </div>
                                <p className="text-xs text-slate-400 truncate">
                                  {game.tags.join(' · ') || game.developer}
                                </p>
                              </div>
                            </button>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-300 whitespace-nowrap">
                            {platform?.name || 'System'}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-400 max-w-[240px] truncate">
                            {game.sourceType === 'native_android'
                              ? game.androidPackageName
                              : `${emulator?.name || 'Emu'} · ${game.romFileName}`}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                            {formatHours(game.playtimeMinutes)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                handlePlayGame(game);
                                setDetailGameId(game.id);
                              }}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#3B82F6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2563EB]"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              <span>Play</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </main>
        </div>
      )}

      {activeSection === 'platforms' && (
        <PlatformsManager
          platforms={state.platforms}
          games={state.games}
          onSavePlatform={handleSavePlatform}
          onDeletePlatform={handleDeletePlatform}
        />
      )}

      {activeSection === 'emulators' && (
        <EmulatorsManager
          emulators={state.emulators}
          platforms={state.platforms}
          games={state.games}
          onSaveEmulator={handleSaveEmulator}
          onDeleteEmulator={handleDeleteEmulator}
        />
      )}

      {activeSection === 'architecture' && <ArchitectureSpecView />}

      {activeDetailGame && (
        <GameDetailModal
          game={activeDetailGame}
          platform={platformMap.get(activeDetailGame.platformId)}
          emulator={
            activeDetailGame.emulatorId
              ? emulatorMap.get(activeDetailGame.emulatorId)
              : undefined
          }
          coverBlobMap={coverBlobMap}
          onClose={() => setDetailGameId(null)}
          onPlay={handlePlayGame}
          onToggleFavorite={handleToggleFavorite}
          onEdit={(g) => {
            setDetailGameId(null);
            setEditingGame(g);
            setEditorOpen(true);
          }}
          onDelete={handleDeleteGame}
        />
      )}

      {editorOpen && (
        <GameEditorModal
          initialGame={editingGame}
          platforms={state.platforms}
          emulators={state.emulators}
          coverBlobMap={coverBlobMap}
          onSave={handleSaveGame}
          onClose={() => {
            setEditorOpen(false);
            setEditingGame(null);
          }}
        />
      )}
    </div>
  );
}
