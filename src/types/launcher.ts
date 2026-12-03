export type LaunchSourceType = 'native_android' | 'emulator_rom';

export type ViewMode = 'grid' | 'shelf' | 'list';

export type SortOption = 'recent' | 'title' | 'playtime' | 'added';

export type CoverDensity = 'compact' | 'comfortable' | 'showcase';

export type NavSection = 'library' | 'platforms' | 'emulators' | 'architecture';

export interface Platform {
  id: string;
  name: string;
  shortName: string;
  manufacturer: string;
  accentHex: string;
  defaultExtensions: string[];
  isNativeAndroid: boolean;
  createdAt: number;
}

export type EmulatorUriMode = 'saf_data_uri' | 'file_path_extra' | 'retroarch_core';

export interface EmulatorConfig {
  id: string;
  name: string;
  platformIds: string[];
  packageName: string;
  activityName: string;
  intentAction: string;
  uriMode: EmulatorUriMode;
  romUriExtraKey: string;
  corePath: string;
  mimeType: string;
  supportedExtensions: string[];
  romFolderUri: string;
  romFolderDisplay: string;
  createdAt: number;
}

export type CoverSource = 'asset' | 'url' | 'local_blob' | 'generated_typographic';

export interface Game {
  id: string;
  title: string;
  sourceType: LaunchSourceType;
  platformId: string;
  emulatorId?: string;
  androidPackageName?: string;
  androidLaunchActivity?: string;
  romUri?: string;
  romFileName?: string;
  coverSource: CoverSource;
  coverUrl: string;
  coverBlobId?: string;
  tags: string[];
  favorite: boolean;
  developer: string;
  releaseYear: number;
  notes: string;
  playtimeMinutes: number;
  playCount: number;
  lastPlayedAt: number | null;
  addedAt: number;
}

export interface LauncherPreferences {
  viewMode: ViewMode;
  sortBy: SortOption;
  coverDensity: CoverDensity;
  showPlatformLabel: boolean;
}

export interface LibraryState {
  games: Game[];
  platforms: Platform[];
  emulators: EmulatorConfig[];
  preferences: LauncherPreferences;
}

export interface AndroidIntentPayload {
  mode: LaunchSourceType;
  action: string;
  categories: string[];
  component: string;
  packageName: string;
  dataUri: string | null;
  mimeType: string | null;
  flags: string[];
  extras: Record<string, string>;
  adbCommand: string;
  kotlinSnippet: string;
  securityNotes: string[];
}
