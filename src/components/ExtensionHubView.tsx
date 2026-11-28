import { useState } from 'react';
import { Check, Copy, Download, FolderArchive, Terminal } from 'lucide-react';
import { downloadChromeExtensionZip, EXTENSION_FILES } from '../utils/extensionBundler';

interface ExtensionHubViewProps {
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

const INSTALL_STEPS = [
  {
    step: '01',
    title: 'Download & Unzip Extension Bundle',
    body: 'Click Download Extension (.zip) and extract it into a folder (e.g. orbkit-chrome-extension). manifest.json is placed directly at the root of the archive.',
  },
  {
    step: '02',
    title: 'Open Chrome Extensions Page',
    body: 'Navigate to chrome://extensions (works on Chrome, Brave, Edge, and Arc) and switch Developer Mode ON in the top-right corner.',
  },
  {
    step: '03',
    title: 'Load Unpacked Folder',
    body: 'Click Load unpacked and select the extracted folder that directly contains manifest.json.',
  },
  {
    step: '04',
    title: 'Capture on Discord & Import Here',
    body: 'Open discord.com, click the OrbKit Collector icon, toggle Start Capture ON, click user profiles or browse the Shop, then Export JSON and import it into OrbKit Studio.',
  },
];

export function ExtensionHubView({ onNotify }: ExtensionHubViewProps) {
  const [selectedFile, setSelectedFile] = useState(EXTENSION_FILES[0].path);
  const [downloading, setDownloading] = useState(false);
  const [copiedFile, setCopiedFile] = useState(false);

  const activeEntry =
    EXTENSION_FILES.find((f) => f.path === selectedFile) || EXTENSION_FILES[0];

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadChromeExtensionZip();
      onNotify('Downloaded orbkit-chrome-extension.zip (Manifest V3 ready)');
    } catch {
      onNotify('Could not package extension zip', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeEntry.content);
      setCopiedFile(true);
      onNotify(`Copied ${activeEntry.path}`);
      setTimeout(() => setCopiedFile(false), 1600);
    } catch {
      onNotify('Clipboard write failed', 'error');
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 max-w-[1360px] mx-auto w-full space-y-8">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] p-6 lg:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-medium text-[#5865F2]">
            Manifest V3 v2.0 · Chrome / Brave / Edge
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F4F5F7]">
            OrbKit Collector Chrome Extension
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#949BA4] leading-relaxed">
            Passively intercepts Discord's own storefront, collectibles-shop, and user-profile API
            responses in-page alongside a clean DOM scanner—capturing real animated Avatar
            Decorations (APNG), multi-layer Profile Effects (<span className="font-mono">effects[]</span>{' '}
            timelines), and WebM Nameplates with zero junk avatars or emojis. Reload{' '}
            <span className="font-mono">discord.com</span> once after loading the extension, click{' '}
            <strong>Start Capture</strong> (or <strong>Sync Tab</strong>), and export JSON.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloading}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#5865F2] text-white hover:bg-[#4752C4] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FolderArchive className="w-4 h-4" />
            {downloading ? 'Packaging .zip...' : 'Download Extension (.zip)'}
          </button>
          <span className="text-[11px] text-slate-500 dark:text-[#949BA4] tabular-nums">
            Includes {EXTENSION_FILES.length} source files + generated PNG icons
          </span>
        </div>
      </div>

      {/* 4-Step Load Unpacked Guide */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {INSTALL_STEPS.map((item) => (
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

      {/* Live Source Code Inspector */}
      <div className="rounded-xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-[#242731]">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-[#F4F5F7]">
            <Terminal className="w-4 h-4 text-[#5865F2]" />
            Extension Source Inspector
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyFile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-[#242731] text-slate-700 dark:text-[#D1D5DB] hover:border-[#5865F2] transition-colors cursor-pointer"
            >
              {copiedFile ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy {activeEntry.path}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 dark:bg-[#1B1E24] text-white border border-slate-800 dark:border-[#2F3340] hover:border-[#5865F2] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              .zip
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[420px]">
          <aside className="md:col-span-3 border-b md:border-b-0 md:border-r border-slate-200 dark:border-[#242731] p-2.5 space-y-1 bg-slate-50/70 dark:bg-[#111317]">
            {EXTENSION_FILES.map((file) => (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedFile(file.path)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                  file.path === activeEntry.path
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
              <span className="truncate">{activeEntry.description}</span>
              <span className="font-mono text-[11px] tabular-nums shrink-0">
                {activeEntry.content.split('\n').length} lines
              </span>
            </div>
            <pre className="flex-1 p-4 bg-[#0B0C0E] text-[#E2E5EB] font-mono text-xs leading-relaxed overflow-auto max-h-[460px]">
              {activeEntry.content}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
