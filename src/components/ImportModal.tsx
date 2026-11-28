import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import { FileJson, Link2, Upload, X } from 'lucide-react';
import { CollectibleItem, CollectibleType } from '../types/collectible';
import { classifyUrlToCollectible, parseCollectiblesInput } from '../utils/importExport';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  existingIds: Set<string>;
  onImportItems: (items: CollectibleItem[], summaryMsg: string) => void;
}

const SAMPLE_DISCORD_JSON = JSON.stringify(
  {
    schema: 'orbkit-collectibles-v1',
    exportedAt: new Date().toISOString(),
    items: [
      {
        id: 'sample:decoration:cyber-ring',
        type: 'decoration',
        name: 'Cyber Halo (Sample Export)',
        assetUrl:
          'data:image/svg+xml;utf8,' +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><circle cx="120" cy="120" r="96" fill="none" stroke="#10B981" stroke-width="7"/><circle cx="120" cy="120" r="105" fill="none" stroke="#34D399" stroke-width="2.5" stroke-dasharray="22 14"><animateTransform attributeName="transform" type="rotate" from="0 120 120" to="360 120 120" dur="7s" repeatCount="indefinite"/></circle></svg>'
          ),
        mediaType: 'svg',
        sourceUser: 'MurixXx',
        sourceContext: 'Discord Profile',
      },
      {
        id: 'sample:effect:emerald-pulse',
        type: 'effect',
        name: 'Emerald Pulse FX (Sample Export)',
        assetUrl:
          'data:image/svg+xml;utf8,' +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540" preserveAspectRatio="none"><rect width="360" height="540" fill="#10B981" fill-opacity="0.14"/><circle cx="180" cy="120" r="40" fill="none" stroke="#34D399" stroke-width="3"><animate attributeName="r" values="40;260" dur="3.6s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values="0.8;0" dur="3.6s" repeatCount="indefinite"/></circle></svg>'
          ),
        mediaType: 'svg',
        sourceUser: 'MurixXx',
        sourceContext: 'Discord Profile',
      },
    ],
  },
  null,
  2
);

export function ImportModal({ open, onClose, existingIds, onImportItems }: ImportModalProps) {
  const [tab, setTab] = useState<'json' | 'local'>('json');
  const [rawInput, setRawInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Local asset uploader state
  const [localType, setLocalType] = useState<CollectibleType>('decoration');
  const [localName, setLocalName] = useState('');
  const jsonFileRef = useRef<HTMLInputElement>(null);
  const localMediaRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const processRawText = (text: string) => {
    setErrorMsg(null);
    const result = parseCollectiblesInput(text, existingIds);
    if (!result.added.length) {
      if (result.skipped > 0) {
        setErrorMsg(`All ${result.skipped} items are already in your library.`);
      } else {
        setErrorMsg(result.errors[0] || 'No valid collectibles found.');
      }
      return;
    }

    const summary =
      result.skipped > 0
        ? `Imported ${result.added.length} new items (${result.skipped} duplicates skipped)`
        : `Imported ${result.added.length} collectibles into your library`;
    onImportItems(result.added, summary);
    setRawInput('');
    onClose();
  };

  const handleJsonFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawInput(reader.result);
        processRawText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleJsonFile(file);
  };

  const handleLocalAssetUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const fallbackTitle = file.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ');
        const item = classifyUrlToCollectible(
          reader.result,
          localType,
          localName.trim() || fallbackTitle
        );
        if (item) {
          onImportItems([item], `Added local ${localType}: ${item.name}`);
          setLocalName('');
          onClose();
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Import Discord Collectibles"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-[#242731]">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-[#F4F5F7]">
              Import Collectibles
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#949BA4]">
              Load JSON exported by OrbKit Collector, paste Discord CDN URLs, or upload local APNG/WebM files.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-[#949BA4] dark:hover:text-[#F4F5F7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center gap-1 px-5 pt-4">
          <button
            type="button"
            onClick={() => {
              setTab('json');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              tab === 'json'
                ? 'bg-[#5865F2] text-white'
                : 'text-slate-600 dark:text-[#949BA4] hover:bg-slate-100 dark:hover:bg-[#1B1E24]'
            }`}
          >
            <FileJson className="w-3.5 h-3.5" />
            Extension JSON / CDN URLs
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('local');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              tab === 'local'
                ? 'bg-[#5865F2] text-white'
                : 'text-slate-600 dark:text-[#949BA4] hover:bg-slate-100 dark:hover:bg-[#1B1E24]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Local APNG / WebM
          </button>
        </div>

        {tab === 'json' ? (
          <div className="p-5 space-y-4">
            <input
              ref={jsonFileRef}
              type="file"
              accept=".json,.har,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleJsonFile(file);
                e.target.value = '';
              }}
              className="hidden"
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => jsonFileRef.current?.click()}
              className={`rounded-xl border border-dashed p-5 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-[#5865F2] bg-[#5865F2]/10'
                  : 'border-slate-300 dark:border-[#2F3340] bg-slate-50 dark:bg-[#0B0C0E] hover:border-[#5865F2]'
              }`}
            >
              <FileJson className="w-6 h-6 mx-auto text-[#5865F2] mb-2" />
              <div className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
                Drop orbkit-discord-export.json or Discord .har file here
              </div>
              <div className="text-[11px] text-slate-500 dark:text-[#949BA4] mt-0.5">
                Supports OrbKit v2 JSON, raw Discord Shop API JSON, and DevTools HAR captures locally
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-[#D1D5DB] inline-flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />
                  Or paste JSON / Discord CDN URLs (one per line)
                </label>
                <button
                  type="button"
                  onClick={() => setRawInput(SAMPLE_DISCORD_JSON)}
                  className="text-[11px] font-medium text-[#5865F2] hover:underline cursor-pointer"
                >
                  Load sample JSON
                </button>
              </div>
              <textarea
                rows={6}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder='{"schema":"orbkit-collectibles-v1","items":[...]} or https://cdn.discordapp.com/avatar-decoration-presets/...'
                className="w-full p-3 font-mono text-xs rounded-xl bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] placeholder:text-slate-400 dark:placeholder:text-[#6D7480] focus:outline-none focus:border-[#5865F2]"
              />
            </div>

            {errorMsg && (
              <div className="px-3 py-2 rounded-lg bg-[#ED4245]/10 border border-[#ED4245]/40 text-xs text-[#ED4245]">
                {errorMsg}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-[#949BA4] hover:text-slate-900 dark:hover:text-[#F4F5F7] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => processRawText(rawInput)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5865F2] text-white hover:bg-[#4752C4] transition-colors cursor-pointer"
              >
                Import into Library
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <input
              ref={localMediaRef}
              type="file"
              accept="image/png,image/webp,image/gif,image/svg+xml,video/webm"
              onChange={handleLocalAssetUpload}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#D1D5DB] mb-1">
                  Collectible Category
                </label>
                <select
                  value={localType}
                  onChange={(e) => setLocalType(e.target.value as CollectibleType)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] focus:outline-none focus:border-[#5865F2]"
                >
                  <option value="decoration">Avatar Decoration (Orb)</option>
                  <option value="effect">Profile Effect (Card FX)</option>
                  <option value="nameplate">Nameplate</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-[#D1D5DB] mb-1">
                  Custom Label (optional)
                </label>
                <input
                  type="text"
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  placeholder="e.g. Dark Moon Frame"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] focus:outline-none focus:border-[#5865F2]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => localMediaRef.current?.click()}
              className="w-full py-8 rounded-xl border border-dashed border-slate-300 dark:border-[#2F3340] bg-slate-50 dark:bg-[#0B0C0E] hover:border-[#5865F2] transition-colors flex flex-col items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-6 h-6 text-[#5865F2]" />
              <span className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
                Select Local APNG, PNG, WebP, GIF, or WebM File
              </span>
              <span className="text-[11px] text-slate-500 dark:text-[#949BA4]">
                Works completely offline and supports full PNG/WebM canvas exports
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
