import { ChangeEvent, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileJson,
  Image as ImageIcon,
  SlidersHorizontal,
  Upload,
  Video,
} from 'lucide-react';
import {
  CardTheme,
  CollectibleItem,
  EmbedConfig,
  StudioProfile,
  UserStatus,
} from '../types/collectible';
import { exportPngSnapshot, recordWebmClip } from '../utils/canvasExporter';
import { generatePortableEmbedCode, sanitizeElementId } from '../utils/embedGenerator';
import { exportCollectiblesJson } from '../utils/importExport';

interface InspectorPanelProps {
  profile: StudioProfile;
  onProfileChange: (next: Partial<StudioProfile>) => void;
  decoration: CollectibleItem | null;
  effect: CollectibleItem | null;
  nameplate: CollectibleItem | null;
  allItems: CollectibleItem[];
  cardTheme: CardTheme;
  embedConfig: EmbedConfig;
  onEmbedConfigChange: (next: Partial<EmbedConfig>) => void;
  onOpenEmbedTab: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

export function InspectorPanel({
  profile,
  onProfileChange,
  decoration,
  effect,
  nameplate,
  allItems,
  cardTheme,
  embedConfig,
  onEmbedConfigChange,
  onOpenEmbedTab,
  onNotify,
}: InspectorPanelProps) {
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [showProfileDetails, setShowProfileDetails] = useState(false);
  const [exportMode, setExportMode] = useState<'avatar' | 'card'>('card');
  const [recordDuration, setRecordDuration] = useState<3 | 5 | 8>(5);
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [copiedQuick, setCopiedQuick] = useState(false);

  const handleFileUpload = (
    e: ChangeEvent<HTMLInputElement>,
    field: 'avatarUrl' | 'bannerUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onProfileChange({
          [field]: reader.result,
          ...(field === 'avatarUrl'
            ? { avatarScale: 1, avatarOffsetX: 0, avatarOffsetY: 0 }
            : {}),
        });
        onNotify(field === 'avatarUrl' ? 'Avatar photo updated locally' : 'Banner updated locally');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownloadPng = async () => {
    const res = await exportPngSnapshot({
      profile,
      decoration,
      effect,
      cardTheme,
      mode: exportMode,
    });
    if (res.ok) {
      onNotify(`Downloaded ${exportMode === 'avatar' ? '512px Avatar' : 'Profile Card'} PNG`);
    } else {
      onNotify(res.error || 'PNG export failed', 'error');
    }
  };

  const handleRecordWebm = async () => {
    if (recordingPct !== null) return;
    setRecordingPct(0);
    const res = await recordWebmClip(
      {
        profile,
        decoration,
        effect,
        cardTheme,
        mode: exportMode,
      },
      recordDuration,
      (pct) => setRecordingPct(pct)
    );
    setRecordingPct(null);
    if (res.ok) {
      onNotify(`Recorded and downloaded ${recordDuration}s WebM clip`);
    } else {
      onNotify(res.error || 'WebM recording failed', 'error');
    }
  };

  const quickSnippet = generatePortableEmbedCode({
    decoration,
    effect,
    nameplate,
    config: { ...embedConfig, format: 'script' },
  });

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(quickSnippet);
      setCopiedQuick(true);
      onNotify(`Embed script copied for #${sanitizeElementId(embedConfig.targetId)}`);
      setTimeout(() => setCopiedQuick(false), 1800);
    } catch {
      onNotify('Clipboard access blocked', 'error');
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto bg-white dark:bg-[#14161A] divide-y divide-slate-200 dark:divide-[#242731]">
      {/* Section 1: Client-Side Photo Upload & Framing */}
      <section className="p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
            Your Photo & Profile
          </h3>
          <button
            type="button"
            onClick={() => setShowProfileDetails((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-[#949BA4] hover:text-slate-900 dark:hover:text-[#F4F5F7] cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3" />
            {showProfileDetails ? 'Hide details' : 'Edit text'}
          </button>
        </div>

        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleFileUpload(e, 'avatarUrl')}
          className="hidden"
        />
        <input
          ref={bannerInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleFileUpload(e, 'bannerUrl')}
          className="hidden"
        />

        <div className="flex items-center gap-3">
          <img
            src={profile.avatarUrl}
            alt="Uploaded avatar"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-[#242731] shrink-0"
          />
          <div className="flex-1 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#5865F2] text-white hover:bg-[#4752C4] transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Avatar Photo
            </button>
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-[#242731] text-slate-600 dark:text-[#B5BAC1] hover:border-slate-300 dark:hover:border-[#3A3F4D] transition-colors cursor-pointer"
            >
              Change Banner Image
            </button>
          </div>
        </div>

        {/* Zoom / Offset Sliders */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#949BA4]">
            <span>Photo Zoom</span>
            <span className="font-mono tabular-nums">{Math.round(profile.avatarScale * 100)}%</span>
          </div>
          <input
            type="range"
            min="1"
            max="2.2"
            step="0.05"
            value={profile.avatarScale}
            onChange={(e) => onProfileChange({ avatarScale: Number(e.target.value) })}
            className="w-full accent-[#5865F2]"
          />
        </div>

        {showProfileDetails && (
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-[#242731]">
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-[#949BA4] mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={profile.displayName}
                onChange={(e) => onProfileChange({ displayName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] focus:outline-none focus:border-[#5865F2]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-[#949BA4] mb-1">
                  Handle
                </label>
                <input
                  type="text"
                  value={profile.username}
                  onChange={(e) => onProfileChange({ username: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] focus:outline-none focus:border-[#5865F2]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-[#949BA4] mb-1">
                  Status
                </label>
                <select
                  value={profile.status}
                  onChange={(e) => onProfileChange({ status: e.target.value as UserStatus })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] focus:outline-none focus:border-[#5865F2]"
                >
                  <option value="online">Online</option>
                  <option value="idle">Idle</option>
                  <option value="dnd">Do Not Disturb</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-[#949BA4] mb-1">
                Bio
              </label>
              <textarea
                rows={2}
                value={profile.bio}
                onChange={(e) => onProfileChange({ bio: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] focus:outline-none focus:border-[#5865F2] resize-none"
              />
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Avatar ID & Portable Embed Script */}
      <section className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
            Avatar ID & Embed Script
          </h3>
          <button
            type="button"
            onClick={onOpenEmbedTab}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5865F2] hover:underline cursor-pointer"
          >
            <Code2 className="w-3 h-3" />
            Sandbox
          </button>
        </div>

        <div>
          <label
            htmlFor="inspector-avatar-id"
            className="block text-[11px] text-slate-500 dark:text-[#949BA4] mb-1"
          >
            Target Profile Image ID
          </label>
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400 dark:text-[#6D7480]">
              #
            </span>
            <input
              id="inspector-avatar-id"
              type="text"
              value={embedConfig.targetId}
              onChange={(e) => onEmbedConfigChange({ targetId: e.target.value })}
              placeholder="my-profile-avatar"
              className="w-full pl-6 pr-3 py-1.5 font-mono text-xs rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] focus:outline-none focus:border-[#5865F2]"
            />
          </div>
        </div>

        <pre className="p-2.5 rounded-lg bg-slate-950 dark:bg-[#0B0C0E] border border-slate-800 dark:border-[#242731] text-[11px] font-mono text-slate-300 overflow-x-auto max-h-[116px] leading-relaxed">
          {quickSnippet.slice(0, 320)}...
        </pre>

        <button
          type="button"
          onClick={handleCopySnippet}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#242731] bg-slate-50 dark:bg-[#1B1E24] text-slate-900 dark:text-[#F4F5F7] hover:border-[#5865F2] transition-colors cursor-pointer"
        >
          {copiedQuick ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              Script Copied
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy Portable Script
            </>
          )}
        </button>
      </section>

      {/* Section 3: Media & Data Export Engine */}
      <section className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">Export</h3>
          <div className="flex items-center gap-1 p-0.5 rounded-md bg-slate-100 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731]">
            <button
              type="button"
              onClick={() => setExportMode('card')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                exportMode === 'card'
                  ? 'bg-white dark:bg-[#1B1E24] text-slate-900 dark:text-[#F4F5F7]'
                  : 'text-slate-500 dark:text-[#949BA4]'
              }`}
            >
              Card
            </button>
            <button
              type="button"
              onClick={() => setExportMode('avatar')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                exportMode === 'avatar'
                  ? 'bg-white dark:bg-[#1B1E24] text-slate-900 dark:text-[#F4F5F7]'
                  : 'text-slate-500 dark:text-[#949BA4]'
              }`}
            >
              Avatar
            </button>
          </div>
        </div>

        {/* WebM Duration */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#949BA4]">
          <span>WebM Clip Length</span>
          <div className="flex items-center gap-1">
            {([3, 5, 8] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setRecordDuration(sec)}
                className={`px-2 py-0.5 rounded font-mono tabular-nums text-[11px] border cursor-pointer ${
                  recordDuration === sec
                    ? 'border-[#5865F2] bg-[#5865F2]/15 text-[#5865F2]'
                    : 'border-slate-200 dark:border-[#242731] text-slate-600 dark:text-[#949BA4]'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#242731] bg-slate-50 dark:bg-[#1B1E24] text-slate-900 dark:text-[#F4F5F7] hover:border-[#5865F2] transition-colors whitespace-nowrap cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            PNG
          </button>

          <button
            type="button"
            onClick={handleRecordWebm}
            disabled={recordingPct !== null}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              recordingPct !== null
                ? 'bg-[#ED4245] text-white'
                : 'bg-[#5865F2] text-white hover:bg-[#4752C4]'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            {recordingPct !== null ? (
              <span className="font-mono tabular-nums">REC {recordingPct}%</span>
            ) : (
              'WebM'
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            exportCollectiblesJson(allItems);
            onNotify(`Exported ${allItems.length} collectibles as JSON`);
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#242731] text-slate-700 dark:text-[#D1D5DB] hover:border-slate-300 dark:hover:border-[#3A3F4D] transition-colors cursor-pointer"
        >
          <FileJson className="w-3.5 h-3.5" />
          Export Library JSON ({allItems.length})
        </button>

        {decoration && !decoration.isBuiltIn && (
          <a
            href={decoration.assetUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium text-slate-500 dark:text-[#949BA4] hover:text-[#5865F2] transition-colors"
          >
            <Download className="w-3 h-3" />
            Open Raw Decoration Asset
          </a>
        )}
      </section>
    </div>
  );
}
