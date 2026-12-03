import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

type SpecTab = 'comparison' | 'models' | 'intents' | 'roadmap';

const KOTLIN_MODELS_CODE = `@Entity(tableName = "platforms")
data class PlatformEntity(
  @PrimaryKey val id: String,
  val name: String,
  val shortName: String,
  val manufacturer: String,
  val accentHex: String,
  val defaultExtensionsCsv: String,
  val isNativeAndroid: Boolean,
  val createdAt: Long
)

@Entity(tableName = "emulator_configs")
data class EmulatorConfigEntity(
  @PrimaryKey val id: String,
  val name: String,
  val platformIdsCsv: String,
  val packageName: String,
  val activityName: String,
  val intentAction: String,
  val uriMode: String,          // "saf_data_uri" | "file_path_extra" | "retroarch_core"
  val romUriExtraKey: String,
  val corePath: String,
  val mimeType: String,
  val supportedExtensionsCsv: String,
  val persistedTreeUri: String  // From Intent.ACTION_OPEN_DOCUMENT_TREE
)

@Entity(tableName = "games")
data class GameEntity(
  @PrimaryKey val id: String,
  val title: String,
  val sourceType: String,       // "native_android" | "emulator_rom"
  val platformId: String,
  val emulatorId: String?,
  val androidPackageName: String?,
  val androidLaunchActivity: String?,
  val romDocumentUri: String?,  // Scoped SAF content:// URI
  val romFileName: String?,
  val coverPath: String?,       // App-private filesDir/covers/<id>.jpg or URL
  val tagsCsv: String,
  val favorite: Boolean,
  val developer: String,
  val releaseYear: Int,
  val notes: String,
  val playtimeMinutes: Int,
  val playCount: Int,
  val lastPlayedAt: Long?,
  val addedAt: Long
)`;

const LAUNCHER_DISPATCHER_CODE = `class AndroidGameDispatcher(private val context: Context) {

  fun launchNativeGame(game: GameEntity) {
    val pkg = requireNotNull(game.androidPackageName)
    val intent = context.packageManager.getLaunchIntentForPackage(pkg)
      ?.apply {
        addFlags(
          Intent.FLAG_ACTIVITY_NEW_TASK or
          Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
        )
      } ?: throw ActivityNotFoundException("Package not installed: $pkg")

    context.startActivity(intent)
  }

  fun launchEmulatorRom(game: GameEntity, emulator: EmulatorConfigEntity) {
    val romUri = Uri.parse(requireNotNull(game.romDocumentUri))
    val intent = Intent(emulator.intentAction).apply {
      component = ComponentName(emulator.packageName, emulator.activityName)
      when (emulator.uriMode) {
        "saf_data_uri" -> setDataAndType(romUri, emulator.mimeType)
        "file_path_extra" -> putExtra(emulator.romUriExtraKey, romUri.toString())
        "retroarch_core" -> {
          putExtra("ROM", romUri.toString())
          putExtra("LIBRETRO", emulator.corePath)
        }
      }
      addFlags(
        Intent.FLAG_ACTIVITY_NEW_TASK or
        Intent.FLAG_GRANT_READ_URI_PERMISSION
      )
    }
    context.startActivity(intent)
  }
}`;

const MANIFEST_SAF_CODE = `<!-- AndroidManifest.xml (Android 11+ / API 30+ Package Visibility) -->
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <queries>
    <intent>
      <action android:name="android.intent.action.MAIN" />
      <category android:name="android.intent.category.LAUNCHER" />
    </intent>
    <package android:name="com.retroarch.aarch64" />
    <package android:name="org.dolphinemu.dolphinemu" />
    <package android:name="xyz.aethersx2.android" />
    <package android:name="org.ppsspp.ppssppgold" />
  </queries>
</manifest>

// Persisting SAF Folder Permissions in ActivityResultLauncher
val openTree = registerForActivityResult(ActivityResultContracts.OpenDocumentTree()) { uri ->
  uri?.let {
    val flags = Intent.FLAG_GRANT_READ_URI_PERMISSION
    contentResolver.takePersistableUriPermission(it, flags)
    // Scan DocumentFile.fromTreeUri(context, it) for matching ROM extensions
  }
}`;

export function ArchitectureSpecView() {
  const [activeTab, setActiveTab] = useState<SpecTab>('comparison');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyBlock = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failure in sandbox.
    }
  };

  return (
    <section className="mx-auto max-w-[1400px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-2 border-b border-white/10 pb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
          Android Architecture & Launch Specification
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
          Technical blueprint distinguishing this interactive browser prototype
          from a production Kotlin + Jetpack Compose Android launcher handling
          installed APKs and scoped Storage Access Framework (SAF) ROMs.
        </p>

        <div className="flex flex-wrap gap-2 pt-3">
          {(
            [
              { id: 'comparison', label: 'Prototype vs. Android' },
              { id: 'models', label: 'Room Data Models' },
              { id: 'intents', label: 'Intents & SAF Code' },
              { id: 'roadmap', label: 'Implementation Steps' },
            ] as { id: SpecTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#3B82F6] text-white'
                  : 'border border-white/10 bg-[#151922] text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'comparison' && (
        <div className="space-y-8">
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#151922]">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="px-5 py-4 font-semibold">Capability</th>
                  <th className="px-5 py-4 font-semibold">
                    Browser Prototype (Active Here)
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Native Android App (Kotlin / Compose)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-slate-300">
                <tr>
                  <td className="px-5 py-4 font-medium text-white">
                    Installed Android Games
                  </td>
                  <td className="px-5 py-4">
                    Manual entry with package/activity preview and simulated Play
                    Intent inspector.
                  </td>
                  <td className="px-5 py-4">
                    Automatic discovery via{' '}
                    <code className="font-mono text-xs text-blue-300">
                      PackageManager.queryIntentActivities()
                    </code>{' '}
                    filtering{' '}
                    <code className="font-mono text-xs text-blue-300">
                      ApplicationInfo.CATEGORY_GAME
                    </code>
                    .
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-4 font-medium text-white">
                    ROM Directory Scanning
                  </td>
                  <td className="px-5 py-4">
                    Single-file picker reads filename and constructs a realistic
                    SAF URI preview.
                  </td>
                  <td className="px-5 py-4">
                    Recursive directory scan using{' '}
                    <code className="font-mono text-xs text-blue-300">
                      ACTION_OPEN_DOCUMENT_TREE
                    </code>{' '}
                    +{' '}
                    <code className="font-mono text-xs text-blue-300">
                      takePersistableUriPermission()
                    </code>
                    .
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-4 font-medium text-white">
                    Launching Titles
                  </td>
                  <td className="px-5 py-4">
                    Increments playtime/counts in IndexedDB and outputs exact
                    Kotlin + ADB launch commands.
                  </td>
                  <td className="px-5 py-4">
                    Dispatches{' '}
                    <code className="font-mono text-xs text-blue-300">
                      startActivity(intent)
                    </code>{' '}
                    with{' '}
                    <code className="font-mono text-xs text-blue-300">
                      FLAG_GRANT_READ_URI_PERMISSION
                    </code>{' '}
                    to emulator or native APK.
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-4 font-medium text-white">
                    Cover Art & Persistence
                  </td>
                  <td className="px-5 py-4">
                    Real local IndexedDB storage for library state and uploaded
                    cover image blobs across sessions.
                  </td>
                  <td className="px-5 py-4">
                    Room SQLite database + Coil image caching into app-private{' '}
                    <code className="font-mono text-xs text-blue-300">
                      context.filesDir/covers/
                    </code>
                    .
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-4 font-medium text-white">
                    Session Playtime Tracking
                  </td>
                  <td className="px-5 py-4">
                    Recorded on Play trigger inside local IndexedDB state.
                  </td>
                  <td className="px-5 py-4">
                    Measured via{' '}
                    <code className="font-mono text-xs text-blue-300">
                      UsageStatsManager
                    </code>{' '}
                    or foreground Activity resume/pause lifecycle delta.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#151922] p-6">
              <h2 className="font-display text-lg font-semibold text-white">
                01. Native Android Package Launching
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Installed Android games run inside isolated sandboxes. The
                launcher never reads APK files directly—it resolves the app via{' '}
                <code className="font-mono text-xs text-blue-300">
                  PackageManager.getLaunchIntentForPackage(pkg)
                </code>{' '}
                using{' '}
                <code className="font-mono text-xs text-blue-300">
                  ACTION_MAIN
                </code>{' '}
                and{' '}
                <code className="font-mono text-xs text-blue-300">
                  CATEGORY_LAUNCHER
                </code>
                . On Android 11+ (API 30+), the launcher manifest must declare
                a{' '}
                <code className="font-mono text-xs text-blue-300">
                  &lt;queries&gt;
                </code>{' '}
                block or hold{' '}
                <code className="font-mono text-xs text-blue-300">
                  QUERY_ALL_PACKAGES
                </code>{' '}
                (standard for home-screen / game-hub apps) to enumerate installed
                games.
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#151922] p-6">
              <h2 className="font-display text-lg font-semibold text-white">
                02. Emulator ROM Launching via SAF
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Modern Android Scoped Storage prevents raw{' '}
                <code className="font-mono text-xs text-blue-300">file://</code>{' '}
                paths across app boundaries. Kestrel requests a ROM folder once
                via{' '}
                <code className="font-mono text-xs text-blue-300">
                  ACTION_OPEN_DOCUMENT_TREE
                </code>
                , stores the scoped{' '}
                <code className="font-mono text-xs text-blue-300">
                  content://
                </code>{' '}
                URI per game, and delegates read permission dynamically using{' '}
                <code className="font-mono text-xs text-blue-300">
                  Intent.FLAG_GRANT_READ_URI_PERMISSION
                </code>{' '}
                tailored to each emulator&apos;s activity signature (Data URI for
                PPSSPP/Sudachi,{' '}
                <code className="font-mono text-xs text-blue-300">bootPath</code>{' '}
                for NetherSX2,{' '}
                <code className="font-mono text-xs text-blue-300">
                  AutoStartFile
                </code>{' '}
                for Dolphin, and{' '}
                <code className="font-mono text-xs text-blue-300">
                  ROM + LIBRETRO
                </code>{' '}
                for RetroArch).
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'models' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">
              Kotlin Room Entities (SQLite Persistence)
            </h2>
            <button
              type="button"
              onClick={() => copyBlock('models', KOTLIN_MODELS_CODE)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#151922] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
            >
              {copiedId === 'models' ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedId === 'models' ? 'Copied' : 'Copy Kotlin'}</span>
            </button>
          </div>
          <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-[#11151C] p-5 font-mono text-xs leading-relaxed text-slate-200">
            {KOTLIN_MODELS_CODE}
          </pre>
        </div>
      )}

      {activeTab === 'intents' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                Unified Intent Launcher Dispatcher
              </h2>
              <button
                type="button"
                onClick={() => copyBlock('dispatcher', LAUNCHER_DISPATCHER_CODE)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#151922] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
              >
                {copiedId === 'dispatcher' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedId === 'dispatcher' ? 'Copied' : 'Copy Kotlin'}
                </span>
              </button>
            </div>
            <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-[#11151C] p-5 font-mono text-xs leading-relaxed text-slate-200">
              {LAUNCHER_DISPATCHER_CODE}
            </pre>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                Manifest Queries & Persisted SAF Tree Permission
              </h2>
              <button
                type="button"
                onClick={() => copyBlock('manifest', MANIFEST_SAF_CODE)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#151922] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
              >
                {copiedId === 'manifest' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedId === 'manifest' ? 'Copied' : 'Copy Code'}</span>
              </button>
            </div>
            <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-[#11151C] p-5 font-mono text-xs leading-relaxed text-slate-200">
              {MANIFEST_SAF_CODE}
            </pre>
          </div>
        </div>
      )}

      {activeTab === 'roadmap' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            {
              step: '01. Room Database & Repository Layer',
              body: 'Implement GameDao, PlatformDao, and EmulatorConfigDao in Kotlin with Flow streams so Compose UI updates reactively when titles, covers, or playtime change.',
            },
            {
              step: '02. Installed Game Discovery Worker',
              body: 'Scan PackageManager for LAUNCHER activities where ApplicationInfo.category == CATEGORY_GAME or CATEGORY_UNDEFINED with game heuristics, importing app icons as fallback covers.',
            },
            {
              step: '03. SAF DocumentTree ROM Scanner',
              body: 'Use WorkManager + DocumentFile.fromTreeUri() to match file extensions per EmulatorConfig, parsing clean display titles by stripping region codes like (USA) or [Rev 1].',
            },
            {
              step: '04. Custom Cover Art Pipeline',
              body: 'Use Photo Picker (PickVisualMedia) to copy user-selected local artwork into internal filesDir/covers/<gameId>.webp alongside optional URL downloads cached via Coil.',
            },
            {
              step: '05. Controller & Touch Compose UI',
              body: 'Build LazyVerticalGrid and HorizontalPager shelf views with D-pad focus rings (Modifier.focusable()), 48dp touch targets, and bottom-sheet metadata editors.',
            },
            {
              step: '06. Intent Verification & Error Handling',
              body: 'Wrap startActivity() with PackageManager.resolveActivity() checks so missing emulators or revoked SAF tree permissions guide the user straight to reconfiguration.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-white/10 bg-[#151922] p-5"
            >
              <h3 className="font-display text-base font-semibold text-white">
                {item.step}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
