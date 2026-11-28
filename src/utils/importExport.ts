import {
  CollectibleItem,
  CollectibleType,
  EffectLayer,
  ImportResult,
  MediaType,
} from '../types/collectible';

function inferMediaType(url: string): MediaType {
  const lower = url.toLowerCase();
  if (
    lower.includes('.webm') ||
    /\/video(\?|$)/i.test(lower) ||
    lower.includes('bundle-fg-video') ||
    lower.startsWith('data:video/')
  ) {
    return 'webm';
  }
  if (lower.includes('.gif')) return 'gif';
  if (lower.includes('.webp')) return 'webp';
  if (lower.startsWith('data:image/svg') || lower.includes('.svg')) return 'svg';
  if (
    lower.includes('avatar-decoration') ||
    lower.includes('profile_effects') ||
    lower.includes('collectibles-shop') ||
    lower.includes('assets/content') ||
    lower.includes('.apng')
  ) {
    return 'apng';
  }
  return 'png';
}

function titleize(raw: string): string {
  return raw
    .replace(/\.(png|webp|webm|gif|apng|svg)$/i, '')
    .replace(/^a_/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

function normalizeLayers(raw: unknown): EffectLayer[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const layers: EffectLayer[] = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i] as Record<string, unknown> | null;
    if (!entry || typeof entry.src !== 'string' || !entry.src.trim()) continue;
    layers.push({
      src: entry.src.trim(),
      loop: Boolean(entry.loop),
      start: typeof entry.start === 'number' ? entry.start : 0,
      duration: typeof entry.duration === 'number' ? entry.duration : 3000,
      loopDelay: typeof entry.loopDelay === 'number' ? entry.loopDelay : 0,
      zIndex: typeof entry.zIndex === 'number' ? entry.zIndex : 100 + i,
      width: typeof entry.width === 'number' ? entry.width : undefined,
      height: typeof entry.height === 'number' ? entry.height : undefined,
    });
  }
  return layers.length ? layers : undefined;
}

function extractDiscordRawItem(
  itemObj: Record<string, unknown>,
  nameHint: string,
  sourceContext: string
): CollectibleItem | null {
  const now = new Date().toISOString();
  const t = itemObj.type;
  const skuId = itemObj.sku_id ? String(itemObj.sku_id) : undefined;

  // Type 0: Avatar Decoration
  if (t === 0 && typeof itemObj.asset === 'string') {
    const cleanAsset = itemObj.asset.replace(/\.(png|webp|gif)$/i, '');
    return {
      id: `decoration:${cleanAsset}`,
      skuId,
      type: 'decoration',
      name: nameHint || titleize(cleanAsset) || 'Avatar Decoration',
      assetUrl: `https://cdn.discordapp.com/avatar-decoration-presets/${cleanAsset}.png?size=240&passthrough=true`,
      staticUrl: skuId
        ? `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/static`
        : undefined,
      mediaType: 'apng',
      sourceContext,
      capturedAt: now,
    };
  }

  // Type 1: Multi-layer Profile Effect
  if (t === 1 && Array.isArray(itemObj.effects)) {
    const layers = normalizeLayers(itemObj.effects);
    if (!layers || !layers.length) return null;
    const idKey = skuId || layers[0].src.split('/').pop() || String(Date.now());
    const intro = layers.find((l) => !l.loop);
    const loop = layers.find((l) => l.loop) || layers[layers.length - 1];
    return {
      id: `effect:${idKey}`,
      skuId,
      type: 'effect',
      name:
        (typeof itemObj.title === 'string' && itemObj.title) ||
        nameHint ||
        `Profile Effect ${idKey.slice(0, 8)}`,
      assetUrl: loop.src,
      introUrl: intro?.src,
      loopUrl: loop.src,
      effectLayers: layers,
      thumbnailUrl:
        (typeof itemObj.thumbnailPreviewSrc === 'string' && itemObj.thumbnailPreviewSrc) ||
        (typeof itemObj.staticFrameSrc === 'string' && itemObj.staticFrameSrc) ||
        undefined,
      staticUrl:
        (typeof itemObj.staticFrameSrc === 'string' && itemObj.staticFrameSrc) ||
        (typeof itemObj.reducedMotionSrc === 'string' && itemObj.reducedMotionSrc) ||
        undefined,
      reducedMotionUrl:
        typeof itemObj.reducedMotionSrc === 'string' ? itemObj.reducedMotionSrc : undefined,
      mediaType: inferMediaType(loop.src),
      sourceContext,
      capturedAt: now,
    };
  }

  // Type 2: Nameplate
  if (t === 2 && (skuId || typeof itemObj.asset === 'string')) {
    const rawAsset = typeof itemObj.asset === 'string' ? itemObj.asset.replace(/^\/+/, '') : '';
    const withSlash = rawAsset && !rawAsset.endsWith('/') ? `${rawAsset}/` : rawAsset;
    const idKey = skuId || rawAsset.replace(/[^a-zA-Z0-9_-]/g, '_');
    return {
      id: `nameplate:${idKey}`,
      skuId,
      type: 'nameplate',
      name: nameHint || titleize(rawAsset.split('/')[1] || idKey) || 'Nameplate',
      assetUrl: skuId
        ? `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/video`
        : `https://cdn.discordapp.com/assets/collectibles/${withSlash}asset.webm`,
      fallbackUrl: withSlash
        ? `https://cdn.discordapp.com/assets/collectibles/${withSlash}asset.webm`
        : undefined,
      staticUrl: skuId
        ? `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/static`
        : withSlash
        ? `https://cdn.discordapp.com/assets/collectibles/${withSlash}static.png`
        : undefined,
      thumbnailUrl: skuId
        ? `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/static`
        : undefined,
      palette: typeof itemObj.palette === 'string' ? itemObj.palette : undefined,
      mediaType: 'webm',
      sourceContext,
      capturedAt: now,
    };
  }

  return null;
}

function extractFromDiscordApiObject(parsed: Record<string, unknown>, sourceLabel: string): CollectibleItem[] {
  const out: CollectibleItem[] = [];

  // 1. Storefront SKUs: { products: [...] }
  if (Array.isArray(parsed.products)) {
    for (const prod of parsed.products as Record<string, unknown>[]) {
      const prodName = typeof prod?.name === 'string' ? prod.name : '';
      const skus = Array.isArray(prod?.skus) ? (prod.skus as Record<string, unknown>[]) : [];
      for (const sku of skus) {
        const skuName = (typeof sku?.name === 'string' && sku.name) || prodName;
        const tm = sku?.tenant_metadata as Record<string, unknown> | undefined;
        const col = tm?.collectibles as Record<string, unknown> | undefined;
        const item = col?.item as Record<string, unknown> | undefined;
        if (!item) continue;
        const extracted = extractDiscordRawItem(item, skuName, sourceLabel);
        if (extracted) out.push(extracted);
      }
    }
  }

  // 2. Single Collectible Product detail: { sku_id, name, items: [...] }
  if (Array.isArray(parsed.items) && parsed.sku_id) {
    const prodName = typeof parsed.name === 'string' ? parsed.name : '';
    for (const it of parsed.items as Record<string, unknown>[]) {
      const extracted = extractDiscordRawItem(it, prodName, sourceLabel);
      if (extracted) out.push(extracted);
    }
  }

  // 3. Profile Effect Configs: { profile_effect_configs: [...] }
  if (Array.isArray(parsed.profile_effect_configs)) {
    for (const cfg of parsed.profile_effect_configs as Record<string, unknown>[]) {
      const extracted = extractDiscordRawItem({ ...cfg, type: 1 }, '', sourceLabel);
      if (extracted) out.push(extracted);
    }
  }

  // 4. HAR Archive JSON: { log: { entries: [...] } }
  const harLog = parsed.log as Record<string, unknown> | undefined;
  if (harLog && Array.isArray(harLog.entries)) {
    for (const entry of harLog.entries as Record<string, unknown>[]) {
      const req = entry?.request as Record<string, unknown> | undefined;
      const res = entry?.response as Record<string, unknown> | undefined;
      const content = res?.content as Record<string, unknown> | undefined;
      const url = typeof req?.url === 'string' ? req.url : '';
      const text = typeof content?.text === 'string' ? content.text : '';
      if (!text || !url.includes('/api/v')) continue;
      if (
        url.includes('storefront/products') ||
        url.includes('collectibles-products') ||
        url.includes('user-profile-effects') ||
        url.includes('collectibles-shop')
      ) {
        try {
          const inner = JSON.parse(text);
          if (inner && typeof inner === 'object') {
            out.push(...extractFromDiscordApiObject(inner as Record<string, unknown>, 'HAR Import'));
          }
        } catch {
          // Ignore non-JSON response bodies
        }
      }
    }
  }

  return out;
}

export function classifyUrlToCollectible(
  rawUrl: string,
  overrideType?: CollectibleType,
  overrideName?: string
): CollectibleItem | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const now = new Date().toISOString();
  const isDataUri = trimmed.startsWith('data:');

  if (isDataUri) {
    const type: CollectibleType = overrideType || 'decoration';
    const mediaType: MediaType = trimmed.startsWith('data:video/webm')
      ? 'webm'
      : trimmed.startsWith('data:image/svg')
      ? 'svg'
      : trimmed.startsWith('data:image/gif')
      ? 'gif'
      : 'apng';
    return {
      id: `local:${type}:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      name:
        overrideName?.trim() ||
        `Local ${type === 'decoration' ? 'Decoration' : type === 'effect' ? 'Profile FX' : 'Nameplate'}`,
      assetUrl: trimmed,
      loopUrl: type === 'effect' ? trimmed : undefined,
      mediaType,
      sourceContext: 'Local Upload',
      capturedAt: now,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const lowerPath = parsed.pathname.toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);
  const filePart = segments[segments.length - 1] || 'asset';
  const parentPart = segments.length >= 2 ? segments[segments.length - 2] : filePart;

  // Handle /media/v1/collectibles-shop/{skuId}/video directly
  const shopVideoMatch = parsed.pathname.match(/\/media\/v1\/collectibles-shop\/(\d+)\/video$/i);
  if (shopVideoMatch && (!overrideType || overrideType === 'nameplate')) {
    const skuId = shopVideoMatch[1];
    return {
      id: `nameplate:${skuId}`,
      skuId,
      type: 'nameplate',
      name: overrideName?.trim() || `Nameplate ${skuId.slice(-6)}`,
      assetUrl: trimmed,
      staticUrl: `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/static`,
      thumbnailUrl: `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/static`,
      mediaType: 'webm',
      sourceContext: 'Discord CDN',
      capturedAt: now,
    };
  }

  let detectedType: CollectibleType = overrideType || 'decoration';
  if (!overrideType) {
    if (
      lowerPath.includes('profile_effects') ||
      lowerPath.includes('profile-effects') ||
      lowerPath.includes('/assets/content/') ||
      lowerPath.includes('/media/v1/collectibles-shop/')
    ) {
      detectedType = 'effect';
    } else if (lowerPath.includes('nameplate')) {
      detectedType = 'nameplate';
    } else {
      detectedType = 'decoration';
    }
  }

  const mediaType = inferMediaType(trimmed);
  const slug = detectedType === 'decoration' ? filePart.replace(/\.\w+$/, '') : parentPart;
  const cleanName = overrideName?.trim() || titleize(slug) || 'Imported Collectible';

  // Ensure avatar decorations always request animated passthrough
  let normalizedUrl = trimmed;
  if (detectedType === 'decoration' && lowerPath.includes('avatar-decoration-presets')) {
    normalizedUrl = `${parsed.origin}${parsed.pathname}?size=240&passthrough=true`;
  }

  const item: CollectibleItem = {
    id: `imported:${detectedType}:${slug || Date.now()}`,
    type: detectedType,
    name: cleanName,
    assetUrl: normalizedUrl,
    mediaType,
    sourceContext: parsed.hostname.includes('discordapp') ? 'Discord CDN' : parsed.hostname,
    capturedAt: now,
  };

  if (detectedType === 'effect') {
    if (filePart.toLowerCase().includes('intro')) {
      item.introUrl = normalizedUrl;
    } else {
      item.loopUrl = normalizedUrl;
    }
  }

  return item;
}

export function parseCollectiblesInput(
  rawText: string,
  existingIds: Set<string>
): ImportResult {
  const added: CollectibleItem[] = [];
  const errors: string[] = [];
  let skipped = 0;

  const trimmed = rawText.trim();
  if (!trimmed) {
    return { added, skipped, errors: ['Input is empty. Paste JSON, HAR, or Discord CDN URLs.'] };
  }

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      const seenLocal = new Set<string>(existingIds);

      // Check for raw Discord API payloads or HAR files first
      if (parsed && !Array.isArray(parsed) && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown>;
        if (obj.products || obj.profile_effect_configs || obj.log || (obj.sku_id && obj.items)) {
          const extracted = extractFromDiscordApiObject(obj, 'Discord API JSON');
          for (const item of extracted) {
            if (seenLocal.has(item.id)) {
              skipped += 1;
              continue;
            }
            seenLocal.add(item.id);
            added.push(item);
          }
          if (added.length > 0 || skipped > 0) {
            return { added, skipped, errors };
          }
        }
      }

      const rawArray: unknown[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray((parsed as Record<string, unknown>)?.items)
        ? ((parsed as Record<string, unknown>).items as unknown[])
        : [];

      if (!rawArray.length) {
        return {
          added,
          skipped,
          errors: ['JSON parsed successfully, but no collectible items were found.'],
        };
      }

      for (const entry of rawArray) {
        if (typeof entry === 'string') {
          const item = classifyUrlToCollectible(entry);
          if (!item) {
            errors.push(`Skipped invalid URL: ${entry.slice(0, 60)}`);
            continue;
          }
          if (seenLocal.has(item.id)) {
            skipped += 1;
            continue;
          }
          seenLocal.add(item.id);
          added.push(item);
          continue;
        }

        if (entry && typeof entry === 'object') {
          const obj = entry as Record<string, unknown>;
          const assetUrl =
            typeof obj.assetUrl === 'string'
              ? obj.assetUrl
              : typeof obj.loopUrl === 'string'
              ? obj.loopUrl
              : typeof obj.url === 'string'
              ? obj.url
              : '';

          if (!assetUrl) {
            errors.push('Skipped an entry missing assetUrl.');
            continue;
          }

          const rawType = typeof obj.type === 'string' ? obj.type.toLowerCase() : '';
          const type: CollectibleType =
            rawType === 'effect' || rawType === 'profile_effect'
              ? 'effect'
              : rawType === 'nameplate'
              ? 'nameplate'
              : 'decoration';

          const id =
            typeof obj.id === 'string' && obj.id.trim()
              ? obj.id.trim()
              : `imported:${type}:${assetUrl.slice(-24)}`;

          if (seenLocal.has(id)) {
            skipped += 1;
            continue;
          }

          seenLocal.add(id);
          added.push({
            id,
            skuId: typeof obj.skuId === 'string' ? obj.skuId : undefined,
            type,
            name:
              typeof obj.name === 'string' && obj.name.trim()
                ? obj.name.trim()
                : titleize(id.split(':').pop() || 'Collectible'),
            assetUrl,
            introUrl: typeof obj.introUrl === 'string' ? obj.introUrl : undefined,
            loopUrl: typeof obj.loopUrl === 'string' ? obj.loopUrl : undefined,
            staticUrl: typeof obj.staticUrl === 'string' ? obj.staticUrl : undefined,
            thumbnailUrl: typeof obj.thumbnailUrl === 'string' ? obj.thumbnailUrl : undefined,
            reducedMotionUrl:
              typeof obj.reducedMotionUrl === 'string' ? obj.reducedMotionUrl : undefined,
            fallbackUrl: typeof obj.fallbackUrl === 'string' ? obj.fallbackUrl : undefined,
            palette: typeof obj.palette === 'string' ? obj.palette : undefined,
            effectLayers: normalizeLayers(obj.effectLayers),
            mediaType:
              typeof obj.mediaType === 'string'
                ? (obj.mediaType as MediaType)
                : inferMediaType(assetUrl),
            sourceUser: typeof obj.sourceUser === 'string' ? obj.sourceUser : undefined,
            sourceContext:
              typeof obj.sourceContext === 'string' ? obj.sourceContext : 'Imported JSON',
            capturedAt:
              typeof obj.capturedAt === 'string' ? obj.capturedAt : new Date().toISOString(),
            isBuiltIn: false,
          });
        }
      }

      return { added, skipped, errors };
    } catch {
      return {
        added,
        skipped,
        errors: ['Invalid JSON syntax. Verify the file exported from OrbKit Collector or HAR.'],
      };
    }
  }

  // Fallback: line-by-line URLs
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const seenLocal = new Set<string>(existingIds);
  for (const line of lines) {
    const item = classifyUrlToCollectible(line);
    if (!item) {
      errors.push(`Unrecognized line: ${line.slice(0, 60)}`);
      continue;
    }
    if (seenLocal.has(item.id)) {
      skipped += 1;
      continue;
    }
    seenLocal.add(item.id);
    added.push(item);
  }

  return { added, skipped, errors };
}

export function exportCollectiblesJson(
  items: CollectibleItem[],
  filenamePrefix = 'orbkit-library'
): void {
  const payload = {
    schema: 'orbkit-collectibles-v2',
    exportedAt: new Date().toISOString(),
    count: items.length,
    items: items.map(({ isBuiltIn: _unused, ...rest }) => rest),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
