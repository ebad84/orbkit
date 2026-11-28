// OrbKit Collector — MAIN-World Passive Network Response Interceptor
// Passively observes Discord's own API JSON responses (shop, storefront SKUs, user profiles,
// profile effects catalog, messages/members) without making extra requests or reading tokens.

(() => {
  if (window.__ORBKIT_INTERCEPTOR_INSTALLED__) return;
  window.__ORBKIT_INTERCEPTOR_INSTALLED__ = true;

  const bufferMap = new Map();
  const profileEffectCatalog = new Map();

  function normalizeAvatarDecoration(asset, skuId, name, sourceUser, sourceContext) {
    if (!asset || typeof asset !== 'string') return null;
    const cleanAsset = asset.replace(/\.(png|webp|gif)$/i, '');
    return {
      id: `decoration:${cleanAsset}`,
      skuId: skuId ? String(skuId) : undefined,
      type: 'decoration',
      name: name || `Avatar Decoration ${cleanAsset.slice(0, 8)}`,
      assetUrl: `https://cdn.discordapp.com/avatar-decoration-presets/${cleanAsset}.png?size=240&passthrough=true`,
      staticUrl: skuId
        ? `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/static`
        : `https://cdn.discordapp.com/avatar-decoration-presets/${cleanAsset}.png?size=240&passthrough=false`,
      mediaType: 'apng',
      sourceUser: sourceUser || '',
      sourceContext: sourceContext || 'Discord',
      capturedAt: new Date().toISOString(),
    };
  }

  function normalizeNameplate(assetPath, skuId, name, palette, sourceUser, sourceContext) {
    if (!skuId && !assetPath) return null;
    const idKey = skuId ? String(skuId) : String(assetPath).replace(/[^a-zA-Z0-9_-]/g, '_');
    const cleanPath = typeof assetPath === 'string' ? assetPath.replace(/^\/+/, '') : '';
    const pathWithSlash = cleanPath && !cleanPath.endsWith('/') ? `${cleanPath}/` : cleanPath;

    const primaryVideoUrl = skuId
      ? `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/video`
      : `https://cdn.discordapp.com/assets/collectibles/${pathWithSlash}asset.webm`;

    const fallbackVideoUrl = pathWithSlash
      ? `https://cdn.discordapp.com/assets/collectibles/${pathWithSlash}asset.webm`
      : undefined;

    const staticUrl = skuId
      ? `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/static`
      : pathWithSlash
      ? `https://cdn.discordapp.com/assets/collectibles/${pathWithSlash}static.png`
      : undefined;

    return {
      id: `nameplate:${idKey}`,
      skuId: skuId ? String(skuId) : undefined,
      type: 'nameplate',
      name: name || (cleanPath ? cleanPath.split('/')[1] || 'Discord Nameplate' : `Nameplate ${idKey}`),
      assetUrl: primaryVideoUrl,
      fallbackUrl: fallbackVideoUrl,
      staticUrl,
      thumbnailUrl: staticUrl,
      palette: palette || undefined,
      mediaType: 'webm',
      sourceUser: sourceUser || '',
      sourceContext: sourceContext || 'Discord',
      capturedAt: new Date().toISOString(),
    };
  }

  function normalizeProfileEffect(fxObj, fallbackName, sourceUser, sourceContext) {
    if (!fxObj || typeof fxObj !== 'object') return null;
    const rawEffects = Array.isArray(fxObj.effects) ? fxObj.effects : [];
    const layers = rawEffects
      .filter((layer) => layer && typeof layer.src === 'string' && layer.src.length > 0)
      .map((layer, idx) => ({
        src: layer.src,
        loop: Boolean(layer.loop),
        start: typeof layer.start === 'number' ? layer.start : 0,
        duration: typeof layer.duration === 'number' ? layer.duration : 3000,
        loopDelay: typeof layer.loopDelay === 'number' ? layer.loopDelay : 0,
        zIndex: typeof layer.zIndex === 'number' ? layer.zIndex : 100 + idx,
        width: typeof layer.width === 'number' ? layer.width : undefined,
        height: typeof layer.height === 'number' ? layer.height : undefined,
      }));

    if (!layers.length) return null;

    const skuId = fxObj.sku_id || fxObj.id;
    const idKey = skuId ? String(skuId) : layers[0].src.split('/').pop() || String(Date.now());
    const introLayer = layers.find((l) => !l.loop);
    const loopLayer = layers.find((l) => l.loop) || layers[layers.length - 1];
    const primarySrc = loopLayer ? loopLayer.src : layers[0].src;
    const isWebm = /\.webm(\?|$)/i.test(primarySrc) || /\/video(\?|$)/i.test(primarySrc);

    const record = {
      id: `effect:${idKey}`,
      skuId: skuId ? String(skuId) : undefined,
      type: 'effect',
      name: fxObj.title || fxObj.name || fallbackName || `Profile Effect ${idKey.slice(0, 8)}`,
      assetUrl: primarySrc,
      introUrl: introLayer ? introLayer.src : undefined,
      loopUrl: loopLayer ? loopLayer.src : primarySrc,
      effectLayers: layers,
      thumbnailUrl: fxObj.thumbnailPreviewSrc || fxObj.staticFrameSrc || fxObj.reducedMotionSrc || undefined,
      staticUrl: fxObj.staticFrameSrc || fxObj.reducedMotionSrc || undefined,
      reducedMotionUrl: fxObj.reducedMotionSrc || undefined,
      mediaType: isWebm ? 'webm' : 'apng',
      sourceUser: sourceUser || '',
      sourceContext: sourceContext || 'Discord',
      capturedAt: new Date().toISOString(),
    };

    if (skuId) {
      profileEffectCatalog.set(String(skuId), record);
    }
    if (fxObj.id) {
      profileEffectCatalog.set(String(fxObj.id), record);
    }
    return record;
  }

  function extractFromCollectibleItem(item, nameHint, sourceUser, sourceContext) {
    if (!item || typeof item !== 'object') return null;
    const t = item.type;
    if (t === 0 && item.asset) {
      return normalizeAvatarDecoration(
        item.asset,
        item.sku_id,
        nameHint || item.name || item.title,
        sourceUser,
        sourceContext
      );
    }
    if (t === 1 && Array.isArray(item.effects) && item.effects.length) {
      return normalizeProfileEffect(item, nameHint, sourceUser, sourceContext);
    }
    if (t === 2 && (item.sku_id || item.asset)) {
      return normalizeNameplate(
        item.asset,
        item.sku_id,
        nameHint || item.name || item.title,
        item.palette,
        sourceUser,
        sourceContext
      );
    }
    return null;
  }

  function extractFromUserObject(userObj, sourceContext) {
    const out = [];
    if (!userObj || typeof userObj !== 'object') return out;
    const userName = userObj.global_name || userObj.username || '';

    if (userObj.avatar_decoration_data && userObj.avatar_decoration_data.asset) {
      const dec = normalizeAvatarDecoration(
        userObj.avatar_decoration_data.asset,
        userObj.avatar_decoration_data.sku_id,
        userName ? `${userName}'s Decoration` : undefined,
        userName,
        sourceContext
      );
      if (dec) out.push(dec);
    }

    const plate = userObj.collectibles && userObj.collectibles.nameplate;
    if (plate && (plate.sku_id || plate.asset)) {
      const np = normalizeNameplate(
        plate.asset,
        plate.sku_id,
        plate.label ? plate.label.slice(0, 42) : userName ? `${userName}'s Nameplate` : undefined,
        plate.palette,
        userName,
        sourceContext
      );
      if (np) out.push(np);
    }

    return out;
  }

  function parseApiPayload(url, data) {
    const collected = [];
    if (!data || typeof data !== 'object') return collected;

    const lowerUrl = String(url).toLowerCase();

    // 1. Storefront SKUs: /api/v9/storefront/products/skus
    if (Array.isArray(data.products)) {
      for (const prod of data.products) {
        const prodName = prod && prod.name ? prod.name : '';
        const skus = Array.isArray(prod && prod.skus) ? prod.skus : [];
        for (const sku of skus) {
          const skuName = (sku && sku.name) || prodName;
          const col = sku && sku.tenant_metadata && sku.tenant_metadata.collectibles;
          if (!col || !col.item) continue;
          const variant =
            Array.isArray(sku.selected_options) && sku.selected_options[0]
              ? sku.selected_options[0].option_value
              : '';
          const fullName =
            variant && variant !== 'default' && variant !== 'Original' && !skuName.includes(variant)
              ? `${skuName} (${variant})`
              : skuName;
          const item = extractFromCollectibleItem(col.item, fullName, '', 'Discord Shop');
          if (item) collected.push(item);
        }
      }
    }

    // 2. Single Collectible Product detail: /api/v9/collectibles-products/{sku_id}
    if (Array.isArray(data.items) && (data.sku_id || lowerUrl.includes('collectibles-products'))) {
      for (const it of data.items) {
        const extracted = extractFromCollectibleItem(
          it,
          data.name || it.title,
          '',
          'Discord Shop'
        );
        if (extracted) collected.push(extracted);
      }
    }

    // 3. Collectibles Shop / Categories
    if (Array.isArray(data.categories)) {
      for (const cat of data.categories) {
        const prods = Array.isArray(cat && cat.products) ? cat.products : [];
        for (const prod of prods) {
          const items = Array.isArray(prod && prod.items) ? prod.items : [];
          for (const it of items) {
            const extracted = extractFromCollectibleItem(
              it,
              prod.name || it.title,
              '',
              cat.name ? `Shop · ${cat.name}` : 'Discord Shop'
            );
            if (extracted) collected.push(extracted);
          }
          const variants = Array.isArray(prod && prod.variants) ? prod.variants : [];
          for (const v of variants) {
            const vItems = Array.isArray(v && v.items) ? v.items : [];
            for (const it of vItems) {
              const extracted = extractFromCollectibleItem(
                it,
                v.name || prod.name,
                '',
                cat.name ? `Shop · ${cat.name}` : 'Discord Shop'
              );
              if (extracted) collected.push(extracted);
            }
          }
        }
      }
    }

    // 4. Profile Effects Catalog: /api/v9/user-profile-effects
    if (Array.isArray(data.profile_effect_configs)) {
      for (const cfg of data.profile_effect_configs) {
        const fx = normalizeProfileEffect(cfg, cfg.title, '', 'Discord Effects Catalog');
        if (fx) collected.push(fx);
      }
    }

    // 5. User Profile Popout: /api/v9/users/{id}/profile
    if (data.user && typeof data.user === 'object') {
      const userName = data.user.global_name || data.user.username || '';
      collected.push(...extractFromUserObject(data.user, 'Discord Profile'));

      const profFx = data.user_profile && data.user_profile.profile_effect;
      if (profFx && (profFx.id || profFx.sku_id)) {
        const key = String(profFx.sku_id || profFx.id);
        const known = profileEffectCatalog.get(key);
        if (known) {
          collected.push({
            ...known,
            sourceUser: userName || known.sourceUser,
            sourceContext: 'Discord Profile',
            capturedAt: new Date().toISOString(),
          });
        }
      }
    }

    // 6. Channel messages or guild members lists
    if (Array.isArray(data)) {
      for (const row of data) {
        if (!row || typeof row !== 'object') continue;
        if (row.author) {
          collected.push(...extractFromUserObject(row.author, 'Discord Chat'));
        } else if (row.user) {
          collected.push(...extractFromUserObject(row.user, 'Discord Server'));
        } else if (row.avatar_decoration_data || row.collectibles) {
          collected.push(...extractFromUserObject(row, 'Discord'));
        }
      }
    }

    return collected;
  }

  function recordAndEmit(items) {
    if (!items || !items.length) return;
    const uniqueBatch = [];
    for (const item of items) {
      if (!item || !item.id || !item.assetUrl) continue;
      bufferMap.set(item.id, item);
      uniqueBatch.push(item);
    }
    if (uniqueBatch.length) {
      window.postMessage(
        {
          source: 'ORBKIT_INTERCEPTOR',
          type: 'ITEMS',
          items: uniqueBatch,
        },
        '*'
      );
    }
  }

  function shouldInspectUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return (
      url.includes('/api/v') &&
      (url.includes('storefront/products') ||
        url.includes('collectibles-shop') ||
        url.includes('collectibles-products') ||
        url.includes('collectibles-categories') ||
        url.includes('user-profile-effects') ||
        url.includes('/profile') ||
        url.includes('/messages') ||
        url.includes('/members'))
    );
  }

  // Hook window.fetch passively
  const origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (...args) {
      const req = args[0];
      const reqUrl = typeof req === 'string' ? req : req && req.url ? req.url : '';
      const promise = origFetch.apply(this, args);
      if (shouldInspectUrl(reqUrl)) {
        promise
          .then((response) => {
            if (!response || !response.ok) return;
            const cloned = response.clone();
            cloned
              .json()
              .then((json) => {
                const items = parseApiPayload(reqUrl, json);
                recordAndEmit(items);
              })
              .catch(() => {});
          })
          .catch(() => {});
      }
      return promise;
    };
  }

  // Hook XMLHttpRequest passively
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__orbkitUrl = typeof url === 'string' ? url : String(url || '');
    return origOpen.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.send = function (...args) {
    if (shouldInspectUrl(this.__orbkitUrl)) {
      this.addEventListener('load', () => {
        if (this.status >= 200 && this.status < 300) {
          try {
            const text =
              this.responseType === '' || this.responseType === 'text'
                ? this.responseText
                : '';
            if (text && (text.startsWith('{') || text.startsWith('['))) {
              const json = JSON.parse(text);
              const items = parseApiPayload(this.__orbkitUrl, json);
              recordAndEmit(items);
            }
          } catch {
            // Ignore non-JSON payloads
          }
        }
      });
    }
    return origSend.apply(this, args);
  };

  // Respond when content.js asks for everything already buffered during this tab session
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source === 'ORBKIT_CONTENT' && event.data.type === 'REQUEST_BUFFER') {
      const allBuffered = Array.from(bufferMap.values());
      if (allBuffered.length) {
        window.postMessage(
          {
            source: 'ORBKIT_INTERCEPTOR',
            type: 'ITEMS',
            items: allBuffered,
          },
          '*'
        );
      }
    }
  });
})();
