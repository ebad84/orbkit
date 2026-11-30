import { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FolderArchive,
  Info,
  Layers,
  Puzzle,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { CollectibleItem, VencordConfig } from '../types/collectible';
import {
  buildCosmeticsPreset,
  buildWebCosmeticsExtensionFiles,
  downloadVencordPluginZip,
  downloadWebCosmeticsExtensionZip,
  generateVencordQuickCss,
  generateVencordUserPlugin,
} from '../utils/vencordGenerator';

interface VencordHubViewProps {
  decoration: CollectibleItem | null;
  effect: CollectibleItem | null;
  nameplate: CollectibleItem | null;
  config: VencordConfig;
  onConfigChange: (patch: Partial<VencordConfig>) => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

type IntegrationMode = 'web-extension' | 'vencord-plugin' | 'vencord-quickcss';

const MODE_STEPS: Record<IntegrationMode, { step: string; title: string; body: string }[]> = {
  'web-extension': [
    {
      step: '01',
      title: 'Download Web Cosmetics (.zip)',
      body: 'Click Download Web Extension (.zip) — it bundles your currently selected Studio Decoration, Profile Effect, and Nameplate.',
    },
    {
      step: '02',
      title: 'Load Unpacked in Browser',
      body: 'Extract the ZIP, open chrome://extensions (Chrome, Brave, Edge, Arc), enable Developer Mode, and click Load unpacked.',
    },
    {
      step: '03',
      title: 'Open Discord Web',
      body: 'Reload discord.com. If User ID is left blank, the extension auto-detects your logged-in account and applies all active animations.',
    },
    {
      step: '04',
      title: 'Swap Presets Anytime',
      body: 'Want new animations later? Click Copy Preset JSON here and paste it into the extension popup — no reinstall needed.',
    },
  ],
  'vencord-plugin': [
    {
      step: '01',
      title: 'Download or Copy index.tsx',
      body: 'Download the Vencord UserPlugin ZIP and place the orbkitCosmetics folder inside src/userplugins/ in your local Vencord clone.',
    },
    {
      step: '02',
      title: 'Build Vencord for Web or Desktop',
      body: 'Run pnpm install --frozen-lockfile then pnpm buildWeb (for Chrome/Firefox extension) or pnpm build (for Vencord Desktop).',
    },
    {
      step: '03',
      title: 'Install Built Extension',
      body: 'Load dist/extension-chrome.zip (unpacked) in chrome://extensions, or run pnpm inject for Desktop Discord.',
    },
    {
      step: '04',
      title: 'Enable in Vencord Settings',
      body: 'Open Discord Settings → Vencord → Plugins, toggle OrbKitCosmetics ON, and adjust URLs or User ID right inside plugin settings.',
    },
  ],
  'vencord-quickcss': [
    {
      step: '01',
      title: 'Enter Your Discord User ID',
      body: 'In Discord enable Developer Mode, right-click your profile, choose Copy User ID, and paste it into the User ID field above.',
    },
    {
      step: '02',
      title: 'Copy Generated QuickCSS',
      body: 'Click Copy QuickCSS below to copy the ready-to-use CSS targeting your profile avatars and popout cards.',
    },
    {
      step: '03',
      title: 'Paste into Stock Vencord',
      body: 'In Discord Web (with stock Vencord extension), go to Settings → Vencord → Edit QuickCSS and paste the CSS.',
    },
    {
      step: '04',
      title: 'Instant Zero-Build Preview',
      body: 'Animated APNG Decorations & Profile Effects apply immediately with no compilation. For WebM Nameplates, use Web Extension or UserPlugin.',
    },
  ],
};

export function VencordHubView({
  decoration,
  effect,
  nameplate,
  config,
  onConfigChange,
  onNotify,
}: VencordHubViewProps) {
  const [mode, setMode] = useState<IntegrationMode>('web-extension');
  const [selectedWebFile, setSelectedWebFile] = useState('cosmetics.js');
  const [downloading, setDownloading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const generatorInput = useMemo(
    () => ({ decoration, effect, nameplate, config }),
    [decoration, effect, nameplate, config]
  );

  const webFiles = useMemo(
    () => buildWebCosmeticsExtensionFiles(generatorInput),
    [generatorInput]
  );

  const vencordPluginCode = useMemo(
    () => generateVencordUserPlugin(generatorInput),
    [generatorInput]
  );

  const quickCssCode = useMemo(
    () => generateVencordQuickCss(generatorInput),
    [generatorInput]
  );

  const presetJson = useMemo(
    () => JSON.stringify(buildCosmeticsPreset(generatorInput), null, 2),
    [generatorInput]
  );

  const activeWebEntry =
    webFiles.find((f) => f.path === selectedWebFile) || webFiles[0];

  const activeCodeContent =
    mode === 'web-extension'
      ? activeWebEntry.content
      : mode === 'vencord-plugin'
      ? vencordPluginCode
      : quickCssCode;

  const activeCodeLabel =
    mode === 'web-extension'
      ? activeWebEntry.path
      : mode === 'vencord-plugin'
      ? 'src/userplugins/orbkitCosmetics/index.tsx'
      : 'vencord-quickcss.css';

  const copyText = async (text: string, key: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(message);
      setTimeout(() => setCopiedKey(null), 1700);
    } catch {
      onNotify('Clipboard write failed', 'error');
    }
  };

  const handleDownloadWebZip = async () => {
    setDownloading(true);
    try {
      await downloadWebCosmeticsExtensionZip(generatorInput);
      onNotify('Downloaded orbkit-web-cosmetics-extension.zip');
    } catch {
      onNotify('Failed to generate Web Cosmetics ZIP', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadVencordZip = async () => {
    setDownloading(true);
    try {
      await downloadVencordPluginZip(generatorInput);
      onNotify('Downloaded orbkit-vencord-userplugin.zip');
    } catch {
      onNotify('Failed to generate Vencord UserPlugin ZIP', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const hasAnyLayer =
    (config.includeDecoration && Boolean(decoration)) ||
    (config.includeEffect && Boolean(effect)) ||
    (config.includeNameplate && Boolean(nameplate));

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 max-w-[1360px] mx-auto w-full space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] p-6 lg:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-medium text-[#5865F2]">
            Discord Web &amp; Vencord Integration · Client-Side Cosmetics
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F4F5F7]">
            Use Your Free Animations on Discord Web &amp; Vencord
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#949BA4] leading-relaxed">
            Export your currently equipped Studio cosmetics directly as a ready-to-load{' '}
            <strong>Discord Web Chrome Extension</strong> (works instantly on{' '}
            <span className="font-mono">discord.com</span> with zero compilation), an authentic{' '}
            <strong>Vencord UserPlugin</strong> (<span className="font-mono">pnpm buildWeb</span> /
            Desktop), or zero-build <strong>Vencord QuickCSS</strong>.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadWebZip}
            disabled={downloading || !hasAnyLayer}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#5865F2] text-white hover:bg-[#4752C4] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FolderArchive className="w-4 h-4" />
            {downloading ? 'Packaging...' : 'Download Web Extension (.zip)'}
          </button>
          <button
            type="button"
            onClick={handleDownloadVencordZip}
            disabled={downloading || !hasAnyLayer}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-[#2A2E39] bg-slate-50 dark:bg-[#1B1E24] text-slate-800 dark:text-[#E2E5EB] hover:border-[#5865F2] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Vencord UserPlugin (.zip)
          </button>
        </div>
      </div>

      {/* Honest Client-Side Architecture Note */}
      <div className="rounded-xl border border-slate-200 dark:border-[#242731] bg-slate-50 dark:bg-[#111317] px-4 py-3 flex items-start gap-3 text-xs text-slate-600 dark:text-[#949BA4] leading-relaxed">
        <Info className="w-4 h-4 text-[#5865F2] shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-900 dark:text-[#F4F5F7]">How client-side cosmetics work:</strong>{' '}
          Discord validates paid Nitro/Shop items on its servers, so Vencord plugins and browser extensions apply animations{' '}
          <strong>locally in your browser</strong> with zero token access or account risk. To let friends see your cosmetics too, share your{' '}
          <strong>Preset JSON</strong> and have them load the same extension/plugin.
        </div>
      </div>

      {/* Configuration & Equipped Layers Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F5F7]">
              Target Profile Settings
            </h2>
            <button
              type="button"
              onClick={() =>
                copyText(presetJson, 'preset', 'Copied Preset JSON (paste in extension popup)')
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#242731] text-slate-700 dark:text-[#D1D5DB] hover:border-[#5865F2] transition-colors cursor-pointer"
            >
              {copiedKey === 'preset' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  Copied Preset
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Preset JSON
                </>
              )}
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="vencord-user-id"
                className="block text-xs font-medium text-slate-700 dark:text-[#D1D5DB] mb-1.5"
              >
                Discord User ID{' '}
                <span className="text-slate-400 dark:text-[#6D7480] font-normal">
                  (optional for Web Ext &amp; UserPlugin)
                </span>
              </label>
              <input
                id="vencord-user-id"
                type="text"
                inputMode="numeric"
                value={config.discordUserId}
                onChange={(e) =>
                  onConfigChange({ discordUserId: e.target.value.replace(/[^0-9]/g, '') })
                }
                placeholder="e.g. 748657088351174856 (blank = auto-detect self)"
                className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] placeholder:text-slate-400 dark:placeholder:text-[#6D7480] focus:outline-none focus:border-[#5865F2]"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-[#949BA4]">
                Required for QuickCSS. Enable Developer Mode in Discord → right-click yourself → Copy User ID.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-[#D1D5DB]">
                  Decoration Scale
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-[#949BA4]">
                  {config.decorationScale.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={1.08}
                max={1.45}
                step={0.02}
                value={config.decorationScale}
                onChange={(e) =>
                  onConfigChange({ decorationScale: parseFloat(e.target.value) })
                }
                className="w-full accent-[#5865F2]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-[#D1D5DB] cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={config.applyToSelfInVencord}
                onChange={(e) => onConfigChange({ applyToSelfInVencord: e.target.checked })}
                className="rounded border-slate-300 dark:border-[#3A3F4D] accent-[#5865F2]"
              />
              Auto-detect logged-in user via <span className="font-mono">UserStore.getCurrentUser()</span>
            </label>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F5F7] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#5865F2]" />
              Equipped Studio Layers to Export
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-[#949BA4]">
              Pick items in Studio or Catalog to update live
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                key: 'includeDecoration' as const,
                label: 'Avatar Decoration',
                item: decoration,
                checked: config.includeDecoration,
              },
              {
                key: 'includeEffect' as const,
                label: 'Profile Effect',
                item: effect,
                checked: config.includeEffect,
              },
              {
                key: 'includeNameplate' as const,
                label: 'Nameplate',
                item: nameplate,
                checked: config.includeNameplate,
              },
            ].map((slot) => (
              <label
                key={slot.key}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer ${
                  slot.checked && slot.item
                    ? 'border-[#5865F2] bg-[#5865F2]/6 dark:bg-[#5865F2]/10'
                    : 'border-slate-200 dark:border-[#242731] bg-slate-50/70 dark:bg-[#0B0C0E]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-[#949BA4]">
                    {slot.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={slot.checked}
                    disabled={!slot.item}
                    onChange={(e) => onConfigChange({ [slot.key]: e.target.checked })}
                    className="accent-[#5865F2]"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7] truncate">
                    {slot.item ? slot.item.name : 'None selected'}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-[#949BA4] mt-0.5 truncate">
                    {slot.item
                      ? slot.item.effectLayers?.length
                        ? `${slot.item.effectLayers.length} APNG layers`
                        : slot.item.mediaType.toUpperCase()
                      : 'Select in Studio'}
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#14161A] border border-slate-200 dark:border-[#242731]">
          {(
            [
              { id: 'web-extension', label: 'Discord Web Extension (.zip)', icon: Puzzle },
              { id: 'vencord-plugin', label: 'Vencord UserPlugin (.tsx)', icon: Code2 },
              { id: 'vencord-quickcss', label: 'Vencord QuickCSS (Instant)', icon: Sparkles },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === tab.id
                    ? 'bg-white dark:bg-[#242731] text-slate-900 dark:text-[#F4F5F7] shadow-xs'
                    : 'text-slate-600 dark:text-[#949BA4] hover:text-slate-900 dark:hover:text-[#F4F5F7]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4-Step Guide for Active Mode */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {MODE_STEPS[mode].map((item) => (
          <div
            key={item.step}
            className="rounded-xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] p-4 space-y-2"
          >
            <div className="font-mono text-xs font-semibold text-[#5865F2] tabular-nums">
              {item.step}.
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F5F7]">
              {item.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-[#949BA4] leading-relaxed">
              {item.body}
            </p>
          </div>
        ))}
      </div>

      {/* Live Generated Code / Bundle Inspector */}
      <div className="rounded-xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-[#242731]">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
            <Terminal className="w-4 h-4 text-[#5865F2]" />
            <span>{activeCodeLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                copyText(activeCodeContent, 'active-code', `Copied ${activeCodeLabel}`)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#242731] text-slate-700 dark:text-[#D1D5DB] hover:border-[#5865F2] transition-colors cursor-pointer"
            >
              {copiedKey === 'active-code' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Code
                </>
              )}
            </button>
            {mode === 'web-extension' && (
              <button
                type="button"
                onClick={handleDownloadWebZip}
                disabled={downloading || !hasAnyLayer}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#5865F2] text-white hover:bg-[#4752C4] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download .zip
              </button>
            )}
            {mode === 'vencord-plugin' && (
              <button
                type="button"
                onClick={handleDownloadVencordZip}
                disabled={downloading || !hasAnyLayer}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#5865F2] text-white hover:bg-[#4752C4] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Plugin .zip
              </button>
            )}
          </div>
        </div>

        {mode === 'web-extension' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 min-h-[420px]">
            <aside className="md:col-span-3 border-b md:border-b-0 md:border-r border-slate-200 dark:border-[#242731] p-2.5 space-y-1 bg-slate-50/70 dark:bg-[#111317]">
              {webFiles.map((file) => (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedWebFile(file.path)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                    file.path === activeWebEntry.path
                      ? 'bg-[#5865F2] text-white font-medium'
                      : 'text-slate-700 dark:text-[#B5BAC1] hover:bg-slate-200/70 dark:hover:bg-[#1B1E24]'
                  }`}
                >
                  {file.path}
                </button>
              ))}
            </aside>
            <div className="md:col-span-9 flex flex-col min-w-0">
              <div className="px-4 py-2.5 border-b border-slate-200 dark:border-[#242731] text-xs text-slate-600 dark:text-[#949BA4] flex items-center justify-between gap-4">
                <span className="truncate">{activeWebEntry.description}</span>
                <span className="font-mono text-[11px] tabular-nums shrink-0">
                  {activeWebEntry.content.split('\n').length} lines
                </span>
              </div>
              <pre className="flex-1 p-4 bg-[#0B0C0E] text-[#E2E5EB] font-mono text-xs leading-relaxed overflow-auto max-h-[460px]">
                {activeWebEntry.content}
              </pre>
            </div>
          </div>
        ) : (
          <pre className="p-4 bg-[#0B0C0E] text-[#E2E5EB] font-mono text-xs leading-relaxed overflow-auto max-h-[480px]">
            {activeCodeContent}
          </pre>
        )}
      </div>
    </div>
  );
}
