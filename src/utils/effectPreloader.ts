import { CollectibleItem } from '../types/collectible';

const inflightCache = new Map<string, Promise<boolean>>();
const loadedUrls = new Set<string>();
const MAX_CACHE_ENTRIES = 80;

function trimCachesIfNeeded(): void {
  if (inflightCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = inflightCache.keys().next().value;
    if (oldestKey) {
      inflightCache.delete(oldestKey);
      loadedUrls.delete(oldestKey);
    }
  }
}

export function isImagePreloaded(url: string): boolean {
  return Boolean(url && loadedUrls.has(url));
}

export function preloadImageUrl(url: string): Promise<boolean> {
  if (!url) return Promise.resolve(false);
  if (loadedUrls.has(url)) return Promise.resolve(true);

  const existing = inflightCache.get(url);
  if (existing) return existing;

  trimCachesIfNeeded();

  const promise = new Promise<boolean>((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (ok) {
        loadedUrls.add(url);
      } else {
        inflightCache.delete(url);
      }
      resolve(ok);
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(
          () => finish(true),
          () => finish(true)
        );
      } else {
        finish(true);
      }
    };

    img.onerror = () => finish(false);
    img.src = url;

    if (img.complete && img.naturalWidth > 0) {
      finish(true);
    }
  });

  inflightCache.set(url, promise);
  return promise;
}

export function preloadEffectAssets(item: CollectibleItem): void {
  if (item.type !== 'effect') return;

  const urls = new Set<string>();
  if (item.staticUrl) urls.add(item.staticUrl);
  if (item.reducedMotionUrl) urls.add(item.reducedMotionUrl);

  if (item.effectLayers && item.effectLayers.length > 0) {
    for (const layer of item.effectLayers) {
      if (layer.src) urls.add(layer.src);
    }
  } else {
    if (item.introUrl) urls.add(item.introUrl);
    if (item.loopUrl) urls.add(item.loopUrl);
    if (item.assetUrl) urls.add(item.assetUrl);
  }

  urls.forEach((url) => {
    void preloadImageUrl(url);
  });
}
