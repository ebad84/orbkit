import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { CollectibleItem, CollectibleType } from '../types/collectible';
import { preloadEffectAssets } from '../utils/effectPreloader';
import { MediaAsset } from './MediaAsset';

interface CatalogSidebarProps {
  items: CollectibleItem[];
  selectedDecorationId: string | null;
  selectedEffectId: string | null;
  selectedNameplateId: string | null;
  onSelectItem: (item: CollectibleItem) => void;
  onClearType: (type: CollectibleType) => void;
  onDeleteItem: (id: string) => void;
  onOpenImport: () => void;
  fullWidthMode?: boolean;
}

export function CatalogSidebar({
  items,
  selectedDecorationId,
  selectedEffectId,
  selectedNameplateId,
  onSelectItem,
  onClearType,
  onDeleteItem,
  onOpenImport,
  fullWidthMode = false,
}: CatalogSidebarProps) {
  const [activeType, setActiveType] = useState<CollectibleType>('decoration');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'imported' | 'starter'>('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(
    () => ({
      decoration: items.filter((i) => i.type === 'decoration').length,
      effect: items.filter((i) => i.type === 'effect').length,
      nameplate: items.filter((i) => i.type === 'nameplate').length,
    }),
    [items]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (item.type !== activeType) return false;
      if (sourceFilter === 'imported' && item.isBuiltIn) return false;
      if (sourceFilter === 'starter' && !item.isBuiltIn) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.sourceUser || '').toLowerCase().includes(q) ||
        (item.sourceContext || '').toLowerCase().includes(q)
      );
    });
  }, [items, activeType, sourceFilter, query]);

  const activeSelectionId =
    activeType === 'decoration'
      ? selectedDecorationId
      : activeType === 'effect'
      ? selectedEffectId
      : selectedNameplateId;

  return (
    <div className="flex flex-col h-full min-h-0 bg-white dark:bg-[#14161A]">
      {/* Category Tabs */}
      <div className="p-3.5 border-b border-slate-200 dark:border-[#242731] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F4F5F7]">
            Collectibles Library
          </h2>
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5865F2] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add / Import
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731]">
          {(
            [
              { id: 'decoration', label: 'Orbs', count: counts.decoration },
              { id: 'effect', label: 'Effects', count: counts.effect },
              { id: 'nameplate', label: 'Plates', count: counts.nameplate },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveType(tab.id)}
              className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeType === tab.id
                  ? 'bg-white dark:bg-[#1B1E24] text-slate-900 dark:text-[#F4F5F7] shadow-xs'
                  : 'text-slate-600 dark:text-[#949BA4] hover:text-slate-900 dark:hover:text-[#F4F5F7]'
              }`}
            >
              {tab.label}{' '}
              <span className="font-mono tabular-nums opacity-70">{tab.count}</span>
            </button>
          ))}
        </div>

        {/* Search + Source Filter */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#6D7480]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${activeType}s...`}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-900 dark:text-[#F4F5F7] placeholder:text-slate-400 dark:placeholder:text-[#6D7480] focus:outline-none focus:border-[#5865F2]"
            />
          </div>
          <select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | 'imported' | 'starter')}
            className="px-2 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#242731] text-slate-700 dark:text-[#D1D5DB] focus:outline-none focus:border-[#5865F2]"
          >
            <option value="all">All</option>
            <option value="imported">Imported</option>
            <option value="starter">Starter</option>
          </select>
        </div>

        {activeSelectionId && (
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#949BA4] pt-0.5">
            <span>Active {activeType} applied</span>
            <button
              type="button"
              onClick={() => onClearType(activeType)}
              className="inline-flex items-center gap-1 text-slate-600 dark:text-[#D1D5DB] hover:text-[#ED4245] transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
              Remove layer
            </button>
          </div>
        )}
      </div>

      {/* Items Grid */}
      <div className="flex-1 overflow-y-auto p-3.5">
        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3 border border-dashed border-slate-200 dark:border-[#242731] rounded-xl">
            <p className="text-xs text-slate-500 dark:text-[#949BA4]">
              {sourceFilter === 'imported'
                ? 'No imported collectibles in this category yet. Export JSON from the Chrome Extension to populate your library.'
                : 'No collectibles match your current search filter.'}
            </p>
            <button
              type="button"
              onClick={onOpenImport}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#5865F2] text-white hover:bg-[#4752C4] transition-colors cursor-pointer"
            >
              Import Discord JSON
            </button>
          </div>
        ) : (
          <div
            className={
              fullWidthMode
                ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5'
                : activeType === 'nameplate'
                ? 'grid grid-cols-1 gap-2.5'
                : 'grid grid-cols-2 gap-2.5'
            }
          >
            {filtered.map((item) => {
              const isSelected = item.id === activeSelectionId;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectItem(item)}
                  onMouseEnter={() => {
                    if (item.type === 'effect') preloadEffectAssets(item);
                  }}
                  onFocus={() => {
                    if (item.type === 'effect') preloadEffectAssets(item);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectItem(item);
                    }
                  }}
                  className={`group relative rounded-xl border p-2.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2] ${
                    isSelected
                      ? 'border-[#5865F2] bg-[#5865F2]/8 dark:bg-[#5865F2]/12'
                      : 'border-slate-200 dark:border-[#242731] bg-slate-50/70 dark:bg-[#0B0C0E] hover:border-slate-300 dark:hover:border-[#3A3F4D]'
                  }`}
                >
                  {/* Preview Thumb */}
                  <div
                    className={`relative w-full rounded-lg overflow-hidden bg-slate-900/90 dark:bg-[#111317] flex items-center justify-center ${
                      item.type === 'nameplate'
                        ? 'h-14'
                        : item.type === 'effect'
                        ? 'aspect-[4/5]'
                        : 'aspect-square p-2'
                    }`}
                  >
                    <MediaAsset
                      src={
                        item.type === 'effect'
                          ? item.thumbnailUrl || item.loopUrl || item.assetUrl
                          : item.assetUrl
                      }
                      fallbackSrc={item.fallbackUrl || item.staticUrl}
                      poster={item.staticUrl || item.thumbnailUrl}
                      mediaType={
                        item.type === 'effect' && item.thumbnailUrl ? 'png' : item.mediaType
                      }
                      alt={item.name}
                      fallbackLabel={item.mediaType.toUpperCase()}
                      className={
                        item.type === 'decoration'
                          ? 'w-full h-full object-contain'
                          : 'w-full h-full object-cover'
                      }
                    />
                  </div>

                  {/* Clean unboxed metadata */}
                  <div className="mt-2 min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-[#F4F5F7] truncate">
                      {item.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-[#949BA4] truncate">
                      {item.type === 'effect' && item.effectLayers?.length
                        ? `${item.effectLayers.length} layers`
                        : item.mediaType.toUpperCase()}{' '}
                      · {item.sourceUser || item.sourceContext || 'Discord'}
                    </div>
                  </div>

                  {/* Delete imported item button */}
                  {!item.isBuiltIn && (
                    <button
                      type="button"
                      title="Delete item"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteItem(item.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 p-1 rounded-md bg-black/70 text-white hover:bg-[#ED4245] transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
