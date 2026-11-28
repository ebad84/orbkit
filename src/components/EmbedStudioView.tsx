import { useMemo, useState } from 'react';
import { Check, Copy, Download, Eye, Moon, Sun } from 'lucide-react';
import {
  CollectibleItem,
  EffectTriggerMode,
  EmbedConfig,
  EmbedOutputFormat,
  StudioProfile,
} from '../types/collectible';
import { generatePortableEmbedCode, sanitizeElementId } from '../utils/embedGenerator';
import { MediaAsset } from './MediaAsset';
import { ProfileEffectPlayer } from './ProfileEffectPlayer';

interface EmbedStudioViewProps {
  profile: StudioProfile;
  decoration: CollectibleItem | null;
  effect: CollectibleItem | null;
  nameplate: CollectibleItem | null;
  config: EmbedConfig;
  onConfigChange: (next: Partial<EmbedConfig>) => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

export function EmbedStudioView({
  profile,
  decoration,
  effect,
  nameplate,
  config,
  onConfigChange,
  onNotify,
}: EmbedStudioViewProps) {
  const [copied, setCopied] = useState(false);
  const [sandboxBg, setSandboxBg] = useState<'dark' | 'light'>('dark');
  const [sandboxHovered, setSandboxHovered] = useState(false);
  const [sandboxClicked, setSandboxClicked] = useState(false);

  const safeId = sanitizeElementId(config.targetId);

  const generatedCode = useMemo(
    () =>
      generatePortableEmbedCode({
        decoration,
        effect,
        nameplate,
        config,
      }),
    [decoration, effect, nameplate, config]
  );

  const effectVisibleInSandbox =
    config.includeEffect &&
    Boolean(effect) &&
    (config.effectTrigger === 'always' ||
      (config.effectTrigger === 'hover' && sandboxHovered) ||
      (config.effectTrigger === 'click' && sandboxClicked));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      onNotify(`Copied embed code targeting #${safeId}`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Clipboard write failed', 'error');
    }
  };

  const handleDownloadDemoHtml = () => {
    const htmlCode = generatePortableEmbedCode({
      decoration,
      effect,
      nameplate,
      config: { ...config, format: 'html' },
    });
    const fullDoc = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OrbKit Embed Demo — #${safeId}</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0B0C0E; color: #F4F5F7; font-family: system-ui, sans-serif; }
    .card { display: flex; align-items: center; gap: 20px; padding: 28px 32px; border-radius: 16px; background: #14161A; border: 1px solid #242731; }
  </style>
</head>
<body>
  <div class="card">
    ${htmlCode.replace('YOUR_AVATAR_IMAGE.jpg', profile.avatarUrl)}
    <div>
      <div style="font-weight:700;font-size:18px;">${profile.displayName}</div>
      <div style="color:#949BA4;font-size:13px;">Target element: #${safeId}</div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([fullDoc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orbkit-embed-${safeId}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    onNotify(`Downloaded standalone demo orbkit-embed-${safeId}.html`);
  };

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 max-w-[1360px] mx-auto w-full">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-[#F4F5F7]">
            Portable Avatar ID Embed Studio
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-[#949BA4] max-w-2xl">
            Assign any HTML element ID to your profile image, customize layer scaling and playback
            triggers, and paste the zero-dependency script into any website.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadDemoHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] text-slate-900 dark:text-[#F4F5F7] hover:border-[#5865F2] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Demo HTML
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#5865F2] text-white hover:bg-[#4752C4] transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Embed Script'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Target ID & Layer Configuration */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] p-5 space-y-5">
          <div>
            <label
              htmlFor="embed-target-id"
              className="block text-xs font-semibold text-slate-900 dark:text-[#F4F5F7] mb-1.5"
            >
              Profile Image Element ID
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400 dark:text-[#6D7480]">
                #
              </span>
              <input
                id="embed-target-id"
                type="text"
                value={config.targetId}
                onChange={(e) => onConfigChange({ targetId: e.target.value })}
                placeholder="my-profile-avatar"
                className="w-full pl-7 pr-3 py-2 font-mono text-xs rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] focus:outline-none focus:border-[#5865F2]"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-[#949BA4]">
              Matches <code className="font-mono text-[#5865F2]">&lt;img id="{safeId}" /&gt;</code>{' '}
              anywhere on your host page.
            </p>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-[#242731]">
            <div className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
              Included Layers
            </div>

            <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-[#D1D5DB] cursor-pointer">
              <span>
                Avatar Decoration{' '}
                <span className="text-slate-400 dark:text-[#6D7480]">
                  · {decoration ? decoration.name : 'None selected'}
                </span>
              </span>
              <input
                type="checkbox"
                checked={config.includeDecoration}
                onChange={(e) => onConfigChange({ includeDecoration: e.target.checked })}
                className="accent-[#5865F2] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-[#D1D5DB] cursor-pointer">
              <span>
                Profile Effect{' '}
                <span className="text-slate-400 dark:text-[#6D7480]">
                  · {effect ? effect.name : 'None selected'}
                </span>
              </span>
              <input
                type="checkbox"
                checked={config.includeEffect}
                onChange={(e) => onConfigChange({ includeEffect: e.target.checked })}
                className="accent-[#5865F2] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-[#D1D5DB] cursor-pointer">
              <span>
                Nameplate Backdrop{' '}
                <span className="text-slate-400 dark:text-[#6D7480]">
                  · {nameplate ? nameplate.name : 'None selected'}
                </span>
              </span>
              <input
                type="checkbox"
                checked={config.includeNameplate}
                onChange={(e) => onConfigChange({ includeNameplate: e.target.checked })}
                className="accent-[#5865F2] w-4 h-4"
              />
            </label>
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-[#242731]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-[#D1D5DB]">
                Decoration Scale
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-[#949BA4]">
                {Math.round(config.decorationScale * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="1.1"
              max="1.45"
              step="0.02"
              value={config.decorationScale}
              onChange={(e) => onConfigChange({ decorationScale: Number(e.target.value) })}
              className="w-full accent-[#5865F2]"
            />
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-[#242731]">
            <div className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
              Profile Effect Trigger
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'always', label: 'Always' },
                  { id: 'hover', label: 'On Hover' },
                  { id: 'click', label: 'On Click' },
                ] as { id: EffectTriggerMode; label: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onConfigChange({ effectTrigger: mode.id })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    config.effectTrigger === mode.id
                      ? 'border-[#5865F2] bg-[#5865F2]/12 text-[#5865F2]'
                      : 'border-slate-200 dark:border-[#242731] text-slate-600 dark:text-[#949BA4]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-[#242731]">
            <div className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
              Output Format
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'script', label: 'Script Tag Only' },
                  { id: 'html', label: 'HTML + Script' },
                ] as { id: EmbedOutputFormat; label: string }[]
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => onConfigChange({ format: fmt.id })}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    config.format === fmt.id
                      ? 'border-[#5865F2] bg-[#5865F2]/12 text-[#5865F2]'
                      : 'border-slate-200 dark:border-[#242731] text-slate-600 dark:text-[#949BA4]'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Live Host Sandbox + Generated Code */}
        <div className="lg:col-span-8 space-y-6">
          {/* Interactive Live Sandbox */}
          <div className="rounded-xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#242731]">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
                <Eye className="w-3.5 h-3.5 text-[#5865F2]" />
                Live Host Page Sandbox
                <span className="font-mono font-normal text-slate-500 dark:text-[#949BA4]">
                  · #{safeId}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSandboxBg((b) => (b === 'dark' ? 'light' : 'dark'))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-[#242731] text-slate-600 dark:text-[#B5BAC1] cursor-pointer"
              >
                {sandboxBg === 'dark' ? (
                  <>
                    <Sun className="w-3 h-3" />
                    Test on Light Page
                  </>
                ) : (
                  <>
                    <Moon className="w-3 h-3" />
                    Test on Dark Page
                  </>
                )}
              </button>
            </div>

            <div
              className={`p-8 flex flex-col sm:flex-row items-center justify-center gap-6 transition-colors ${
                sandboxBg === 'dark' ? 'bg-[#0B0C0E] text-[#F4F5F7]' : 'bg-[#F8FAFC] text-[#0F172A]'
              }`}
            >
              <div
                onMouseEnter={() => setSandboxHovered(true)}
                onMouseLeave={() => setSandboxHovered(false)}
                onClick={() => {
                  if (config.effectTrigger === 'click') {
                    setSandboxClicked((v) => !v);
                  }
                }}
                className={`relative flex items-center gap-4 px-5 py-4 rounded-2xl border overflow-visible transition-colors ${
                  config.effectTrigger === 'click' ? 'cursor-pointer' : ''
                } ${
                  sandboxBg === 'dark'
                    ? 'bg-[#14161A] border-[#242731]'
                    : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                {config.includeNameplate && nameplate && (
                  <div className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden z-0">
                    <MediaAsset
                      src={nameplate.assetUrl}
                      fallbackSrc={nameplate.fallbackUrl || nameplate.staticUrl}
                      poster={nameplate.staticUrl || nameplate.thumbnailUrl}
                      mediaType={nameplate.mediaType}
                      alt=""
                      className="w-full h-full object-cover opacity-80"
                    />
                  </div>
                )}

                <div className="relative z-10 inline-flex items-center justify-center w-20 h-20 shrink-0">
                  <img
                    id={`sandbox-preview-${safeId}`}
                    src={profile.avatarUrl}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-full object-cover"
                  />
                  {config.includeDecoration && decoration && (
                    <div
                      style={{
                        width: `${Math.round(config.decorationScale * 100)}%`,
                        height: `${Math.round(config.decorationScale * 100)}%`,
                      }}
                      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
                    >
                      <MediaAsset
                        src={decoration.assetUrl}
                        fallbackSrc={decoration.staticUrl}
                        mediaType={decoration.mediaType}
                        alt={decoration.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="relative z-10">
                  <div className="text-base font-bold">{profile.displayName}</div>
                  <div
                    className={`text-xs font-mono mt-0.5 ${
                      sandboxBg === 'dark' ? 'text-[#949BA4]' : 'text-slate-500'
                    }`}
                  >
                    &lt;img id="{safeId}" /&gt;
                  </div>
                  <div
                    className={`text-[11px] mt-1.5 ${
                      sandboxBg === 'dark' ? 'text-[#949BA4]' : 'text-slate-500'
                    }`}
                  >
                    {config.effectTrigger === 'hover'
                      ? 'Hover this card to trigger the Profile Effect'
                      : config.effectTrigger === 'click'
                      ? 'Click this card to toggle the Profile Effect'
                      : 'Animations are running continuously'}
                  </div>
                </div>

                {effectVisibleInSandbox && effect && (
                  <ProfileEffectPlayer
                    effect={effect}
                    replayNonce={sandboxHovered || sandboxClicked ? 1 : 0}
                    className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden z-30"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Copyable Script Panel */}
          <div className="rounded-xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#242731]">
              <span className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
                Generated Zero-Dependency Script
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-[#949BA4]">
                {generatedCode.split('\n').length} lines
              </span>
            </div>
            <pre className="p-4 bg-[#0B0C0E] text-[#E2E5EB] font-mono text-xs leading-relaxed overflow-x-auto max-h-[380px]">
              {generatedCode}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
