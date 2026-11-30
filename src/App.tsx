import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { CatalogSidebar } from './components/CatalogSidebar';
import { DiscordProfileStage } from './components/DiscordProfileStage';
import { EmbedStudioView } from './components/EmbedStudioView';
import { ExtensionHubView } from './components/ExtensionHubView';
import { ImportModal } from './components/ImportModal';
import { InspectorPanel } from './components/InspectorPanel';
import { VencordHubView } from './components/VencordHubView';
import { DEFAULT_PROFILE, STARTER_COLLECTIBLES } from './data/starterCollectibles';
import {
  CardTheme,
  CollectibleItem,
  CollectibleType,
  EmbedConfig,
  StudioProfile,
  StudioTab,
  StudioTheme,
  VencordConfig,
} from './types/collectible';

const STORAGE_ITEMS_KEY = 'orbkit_studio_imported_items_v1';
const STORAGE_PROFILE_KEY = 'orbkit_studio_profile_v1';
const STORAGE_THEME_KEY = 'orbkit_studio_theme_v1';

function loadImportedItems(): CollectibleItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_ITEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedProfile(): StudioProfile {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('studio');
  const [studioTheme, setStudioTheme] = useState<StudioTheme>(() => {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });
  const [cardTheme, setCardTheme] = useState<CardTheme>('dark');

  const [importedItems, setImportedItems] = useState<CollectibleItem[]>(loadImportedItems);
  const [profile, setProfile] = useState<StudioProfile>(loadSavedProfile);

  const [selectedDecorationId, setSelectedDecorationId] = useState<string | null>(
    'starter:decoration:nova-surge'
  );
  const [selectedEffectId, setSelectedEffectId] = useState<string | null>(
    'starter:effect:midnight-aurora'
  );
  const [selectedNameplateId, setSelectedNameplateId] = useState<string | null>(
    'starter:nameplate:mystic-rose-petals'
  );

  const [embedConfig, setEmbedConfig] = useState<EmbedConfig>({
    targetId: 'my-profile-avatar',
    decorationScale: 1.24,
    includeDecoration: true,
    includeEffect: true,
    includeNameplate: false,
    effectTrigger: 'hover',
    format: 'script',
  });

  const [vencordConfig, setVencordConfig] = useState<VencordConfig>({
    discordUserId: '',
    discordUsername: '',
    includeDecoration: true,
    includeEffect: true,
    includeNameplate: true,
    applyToSelfInVencord: true,
    decorationScale: 1.24,
  });

  const [replayNonce, setReplayNonce] = useState(0);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'error' } | null>(null);

  const allItems = useMemo(
    () => [...importedItems, ...STARTER_COLLECTIBLES],
    [importedItems]
  );

  const existingIds = useMemo(() => new Set(allItems.map((i) => i.id)), [allItems]);

  const activeDecoration = useMemo(
    () => allItems.find((i) => i.id === selectedDecorationId) || null,
    [allItems, selectedDecorationId]
  );
  const activeEffect = useMemo(
    () => allItems.find((i) => i.id === selectedEffectId) || null,
    [allItems, selectedEffectId]
  );
  const activeNameplate = useMemo(
    () => allItems.find((i) => i.id === selectedNameplateId) || null,
    [allItems, selectedNameplateId]
  );

  useEffect(() => {
    const root = document.documentElement;
    if (studioTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_THEME_KEY, studioTheme);
  }, [studioTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(importedItems));
    } catch {
      // Ignore quota exceeded if user imports massive local media
    }
  }, [importedItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore quota exceeded for very large uploaded images
    }
  }, [profile]);

  const notify = (msg: string, tone: 'info' | 'error' = 'info') => {
    setToast({ msg, tone });
    window.clearTimeout((notify as { _t?: number })._t);
    (notify as { _t?: number })._t = window.setTimeout(() => setToast(null), 3200);
  };

  const handleSelectItem = (item: CollectibleItem) => {
    if (item.type === 'decoration') {
      setSelectedDecorationId((cur) => (cur === item.id ? null : item.id));
    } else if (item.type === 'effect') {
      setSelectedEffectId((cur) => (cur === item.id ? null : item.id));
      setReplayNonce((n) => n + 1);
    } else {
      setSelectedNameplateId((cur) => (cur === item.id ? null : item.id));
    }
    if (activeTab === 'catalog') {
      setActiveTab('studio');
    }
  };

  const handleClearType = (type: CollectibleType) => {
    if (type === 'decoration') setSelectedDecorationId(null);
    if (type === 'effect') setSelectedEffectId(null);
    if (type === 'nameplate') setSelectedNameplateId(null);
  };

  const handleDeleteItem = (id: string) => {
    setImportedItems((prev) => prev.filter((item) => item.id !== id));
    if (selectedDecorationId === id) setSelectedDecorationId(null);
    if (selectedEffectId === id) setSelectedEffectId(null);
    if (selectedNameplateId === id) setSelectedNameplateId(null);
    notify('Removed collectible from library');
  };

  const handleImportItems = (newItems: CollectibleItem[], summaryMsg: string) => {
    setImportedItems((prev) => [...newItems, ...prev]);
    // Immediately apply the first imported item of each type for instant feedback
    const firstDec = newItems.find((i) => i.type === 'decoration');
    const firstFx = newItems.find((i) => i.type === 'effect');
    const firstPlate = newItems.find((i) => i.type === 'nameplate');
    if (firstDec) setSelectedDecorationId(firstDec.id);
    if (firstFx) {
      setSelectedEffectId(firstFx.id);
      setReplayNonce((n) => n + 1);
    }
    if (firstPlate) setSelectedNameplateId(firstPlate.id);
    notify(summaryMsg);
  };

  const navItems: { id: StudioTab; label: string }[] = [
    { id: 'studio', label: 'Studio' },
    { id: 'catalog', label: 'Catalog' },
    { id: 'embed', label: 'Embed Script' },
    { id: 'vencord', label: 'Vencord & Web' },
    { id: 'extension', label: 'Collector Ext' },
  ];

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#F8FAFC] dark:bg-[#0B0C0E] text-[#0F172A] dark:text-[#F4F5F7]">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="h-14 shrink-0 flex items-center justify-between gap-8 px-6 border-b border-slate-200 dark:border-[#242731] bg-white dark:bg-[#111317]">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('studio')}
          className="text-base font-bold tracking-tight text-slate-900 dark:text-[#F4F5F7] whitespace-nowrap shrink-0 cursor-pointer"
        >
          OrbKit
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav className="flex items-center gap-6 overflow-x-auto">
          {navItems.map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveTab(nav.id)}
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === nav.id
                  ? 'text-slate-900 dark:text-[#F4F5F7]'
                  : 'text-slate-500 dark:text-[#949BA4] hover:text-slate-900 dark:hover:text-[#F4F5F7]'
              }`}
            >
              {nav.label}
              {activeTab === nav.id && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#5865F2]" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5865F2] text-white hover:bg-[#4752C4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Import JSON
          </button>
        </div>
      </header>

      {/* Main Workspace Viewport */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'studio' && (
          <div className="h-full grid grid-cols-1 lg:grid-cols-12">
            {/* Left Catalog Rail */}
            <aside className="lg:col-span-3 min-h-0 h-full border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[#242731] overflow-hidden">
              <CatalogSidebar
                items={allItems}
                selectedDecorationId={selectedDecorationId}
                selectedEffectId={selectedEffectId}
                selectedNameplateId={selectedNameplateId}
                onSelectItem={handleSelectItem}
                onClearType={handleClearType}
                onDeleteItem={handleDeleteItem}
                onOpenImport={() => setImportModalOpen(true)}
              />
            </aside>

            {/* Center Discord Live Stage */}
            <section className="lg:col-span-6 min-h-0 h-full overflow-hidden">
              <DiscordProfileStage
                profile={profile}
                decoration={activeDecoration}
                effect={activeEffect}
                nameplate={activeNameplate}
                cardTheme={cardTheme}
                onCardThemeChange={setCardTheme}
                studioTheme={studioTheme}
                onStudioThemeChange={setStudioTheme}
                replayNonce={replayNonce}
                onReplayEffect={() => setReplayNonce((n) => n + 1)}
              />
            </section>

            {/* Right Inspector Panel */}
            <aside className="lg:col-span-3 min-h-0 h-full border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-[#242731] overflow-hidden">
              <InspectorPanel
                profile={profile}
                onProfileChange={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
                decoration={activeDecoration}
                effect={activeEffect}
                nameplate={activeNameplate}
                allItems={allItems}
                cardTheme={cardTheme}
                embedConfig={embedConfig}
                onEmbedConfigChange={(patch) => setEmbedConfig((prev) => ({ ...prev, ...patch }))}
                onOpenEmbedTab={() => setActiveTab('embed')}
                onNotify={notify}
              />
            </aside>
          </div>
        )}

        {activeTab === 'catalog' && (
          <div className="h-full max-w-[1360px] mx-auto w-full border-x border-slate-200 dark:border-[#242731]">
            <CatalogSidebar
              items={allItems}
              selectedDecorationId={selectedDecorationId}
              selectedEffectId={selectedEffectId}
              selectedNameplateId={selectedNameplateId}
              onSelectItem={handleSelectItem}
              onClearType={handleClearType}
              onDeleteItem={handleDeleteItem}
              onOpenImport={() => setImportModalOpen(true)}
              fullWidthMode
            />
          </div>
        )}

        {activeTab === 'embed' && (
          <EmbedStudioView
            profile={profile}
            decoration={activeDecoration}
            effect={activeEffect}
            nameplate={activeNameplate}
            config={embedConfig}
            onConfigChange={(patch) => setEmbedConfig((prev) => ({ ...prev, ...patch }))}
            onNotify={notify}
          />
        )}

        {activeTab === 'vencord' && (
          <VencordHubView
            decoration={activeDecoration}
            effect={activeEffect}
            nameplate={activeNameplate}
            config={vencordConfig}
            onConfigChange={(patch) => setVencordConfig((prev) => ({ ...prev, ...patch }))}
            onNotify={notify}
          />
        )}

        {activeTab === 'extension' && <ExtensionHubView onNotify={notify} />}
      </main>

      {/* Import Modal */}
      <ImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        existingIds={existingIds}
        onImportItems={handleImportItems}
      />

      {/* Action Feedback Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium shadow-xl ${
            toast.tone === 'error'
              ? 'bg-[#14161A] border-[#ED4245] text-[#F4F5F7]'
              : 'bg-[#14161A] border-[#5865F2] text-[#F4F5F7]'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#ED4245] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#5865F2] shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
