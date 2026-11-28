// OrbKit Collector — Isolated Content Script
// Bridges passive MAIN-world API captures AND runs a strict, blocklist-protected DOM scanner.

(() => {
  let isCapturing = false;
  let mutationObserver = null;
  let scanTimer = null;
  let hudEl = null;
  let totalCount = 0;
  const seenDomUrls = new Set();

  // Never misclassify regular user avatars, emojis, server/nitro badges, or static JPEGs
  const BLOCKED_PATH_SEGMENTS = [
    '/avatars/',
    '/emojis/',
    '/badge-icons/',
    '/clan-badges/',
    '/icons/',
    '/banners/',
    '/channel-icons/',
    '/app-icons/',
    '/attachments/',
    '/guild-events/',
    '/role-icons/',
    '/splashes/',
    '/stickers/',
    'bundle-fg-static',
  ];

  function isBlockedUrl(url) {
    const lower = url.toLowerCase();
    if (lower.endsWith('.svg') || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return true;
    return BLOCKED_PATH_SEGMENTS.some((seg) => lower.includes(seg));
  }

  function extractContextMeta(el) {
    let sourceUser = '';
    let sourceContext = window.location.pathname.includes('/shop') ? 'Discord Shop' : 'Discord Profile';

    if (el && el.closest) {
      const profileRoot =
        el.closest('[class*="userProfile"]') ||
        el.closest('[class*="userPopout"]') ||
        el.closest('[role="dialog"]');

      if (profileRoot) {
        const nameNode = profileRoot.querySelector(
          '[class*="nickname"], [class*="userTagUsername"], h1, h2'
        );
        if (nameNode && nameNode.textContent) {
          sourceUser = nameNode.textContent.trim().slice(0, 40);
        }
      }

      const shopCard = el.closest('[class*="card"], [class*="product"]');
      if (shopCard) {
        sourceContext = 'Discord Shop';
        const titleNode = shopCard.querySelector('[class*="productName"], [class*="title"], h2, h3');
        if (titleNode && titleNode.textContent) {
          return {
            sourceUser: '',
            sourceContext,
            hintName: titleNode.textContent.trim().slice(0, 48),
          };
        }
      }
    }

    return { sourceUser, sourceContext, hintName: '' };
  }

  function classifyDomMedia(rawUrl, el) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;

    let parsed;
    try {
      parsed = new URL(rawUrl, window.location.origin);
    } catch {
      return null;
    }

    const host = parsed.hostname.toLowerCase();
    if (!host.includes('discordapp.com') && !host.includes('discordapp.net')) return null;

    const path = parsed.pathname;
    const lowerPath = path.toLowerCase();
    if (isBlockedUrl(lowerPath)) return null;

    const meta = extractContextMeta(el);
    const now = new Date().toISOString();
    const isVideoEl = Boolean(el && (el.tagName === 'VIDEO' || el.tagName === 'SOURCE'));

    // 1. Avatar Decorations (always force animated APNG passthrough)
    if (lowerPath.includes('/avatar-decoration-presets/') || lowerPath.includes('/avatar-decorations/')) {
      const filePart = path.split('/').pop() || '';
      const hash = filePart.replace(/\.(png|webp|gif)$/i, '');
      if (!hash) return null;
      return {
        id: `decoration:${hash}`,
        type: 'decoration',
        name: meta.hintName || `Avatar Decoration ${hash.slice(0, 8)}`,
        assetUrl: `https://cdn.discordapp.com/avatar-decoration-presets/${hash}.png?size=240&passthrough=true`,
        mediaType: 'apng',
        sourceUser: meta.sourceUser,
        sourceContext: meta.sourceContext,
        capturedAt: now,
      };
    }

    // 2. 2026 Discord Nameplates served at /media/v1/collectibles-shop/{skuId}/video
    const shopVideoMatch = path.match(/\/media\/v1\/collectibles-shop\/(\d+)\/video$/i);
    if (shopVideoMatch) {
      const skuId = shopVideoMatch[1];
      return {
        id: `nameplate:${skuId}`,
        skuId,
        type: 'nameplate',
        name: meta.hintName || `Nameplate ${skuId.slice(-6)}`,
        assetUrl: `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/video`,
        staticUrl: `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/static`,
        thumbnailUrl: `https://cdn.discordapp.com/media/v1/collectibles-shop/${skuId}/static`,
        mediaType: 'webm',
        sourceUser: meta.sourceUser,
        sourceContext: meta.sourceContext,
        capturedAt: now,
      };
    }

    // 3. Legacy Nameplates at /assets/collectibles/nameplates/...
    if (lowerPath.includes('/collectibles/nameplates/') || lowerPath.includes('/nameplates/')) {
      const segments = path.split('/').filter(Boolean);
      const slug = segments.length >= 2 ? segments[segments.length - 2] : segments[0] || 'plate';
      const cleanUrl = `https://cdn.discordapp.com${path}`;
      const isWebm = lowerPath.endsWith('.webm') || isVideoEl;
      return {
        id: `nameplate:${slug}`,
        type: 'nameplate',
        name: meta.hintName || slug.replace(/[-_]+/g, ' '),
        assetUrl: cleanUrl,
        staticUrl: lowerPath.includes('static') ? cleanUrl : undefined,
        mediaType: isWebm ? 'webm' : 'png',
        sourceUser: meta.sourceUser,
        sourceContext: meta.sourceContext,
        capturedAt: now,
      };
    }

    // 4. Direct Profile Effect image/video layers (STRICTLY inside effect layer nodes, never avatars/badges)
    if (
      (lowerPath.includes('/profile_effects/') ||
        lowerPath.includes('/media/v1/collectibles-shop/') ||
        lowerPath.includes('/assets/content/')) &&
      el &&
      el.closest
    ) {
      const className = typeof el.className === 'string' ? el.className.toLowerCase() : '';
      const inEffectLayer =
        className.includes('effect') ||
        Boolean(el.closest('[class*="profileEffects_"], [class*="profileEffect_"]'));

      // Skip static thumbnail-only paths or small UI icons
      if (
        inEffectLayer &&
        !lowerPath.endsWith('/static') &&
        !lowerPath.includes('bundle-fg') &&
        !el.closest('[class*="avatar"], [class*="badge"], [class*="emoji"]')
      ) {
        const hash = (path.split('/').pop() || '').replace(/\.(png|webp|webm)$/i, '');
        if (!hash || hash.length < 8) return null;
        const cleanUrl = `https://cdn.discordapp.com${path}`;
        const isWebm = lowerPath.endsWith('.webm') || isVideoEl;
        return {
          id: `effect:${hash}`,
          type: 'effect',
          name: meta.hintName || (meta.sourceUser ? `${meta.sourceUser}'s Effect` : `Profile Effect ${hash.slice(0, 8)}`),
          assetUrl: cleanUrl,
          loopUrl: cleanUrl,
          effectLayers: [{ src: cleanUrl, loop: true, start: 0, duration: 4000, loopDelay: 0, zIndex: 100 }],
          mediaType: isWebm ? 'webm' : 'apng',
          sourceUser: meta.sourceUser,
          sourceContext: meta.sourceContext,
          capturedAt: now,
        };
      }
    }

    return null;
  }

  function sendBatchToBackground(items) {
    if (!items.length || !isCapturing) return;
    chrome.runtime.sendMessage({ type: 'ORBKIT_CAPTURE_BATCH', items }, (res) => {
      if (chrome.runtime.lastError || !res) return;
      totalCount = res.total;
      updateHud();
    });
  }

  function scanDom() {
    if (!isCapturing) return;
    const found = [];
    const mediaNodes = document.querySelectorAll('img[src], video[src], video source[src]');
    mediaNodes.forEach((node) => {
      const src = node.getAttribute('src') || node.currentSrc || '';
      if (!src || seenDomUrls.has(src)) return;
      const item = classifyDomMedia(src, node);
      if (item) {
        seenDomUrls.add(src);
        found.push(item);
      }
    });
    sendBatchToBackground(found);
  }

  function requestInterceptorBuffer() {
    window.postMessage({ source: 'ORBKIT_CONTENT', type: 'REQUEST_BUFFER' }, '*');
  }

  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = window.setTimeout(() => {
      scanTimer = null;
      scanDom();
    }, 400);
  }

  function updateHud() {
    if (!isCapturing) {
      if (hudEl) {
        hudEl.remove();
        hudEl = null;
      }
      return;
    }

    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'orbkit-collector-hud';
      Object.assign(hudEl.style, {
        position: 'fixed',
        right: '16px',
        bottom: '16px',
        zIndex: '2147483647',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '8px 12px',
        borderRadius: '10px',
        background: '#14161A',
        color: '#F4F5F7',
        border: '1px solid #2A2E39',
        boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '12px',
        fontWeight: '600',
      });
      document.body.appendChild(hudEl);
    }

    hudEl.innerHTML = `
      <span style="width:8px;height:8px;border-radius:999px;background:#5865F2;display:inline-block;"></span>
      <span>OrbKit Capturing</span>
      <span style="font-family:monospace;color:#949BA4;">${totalCount} saved</span>
      <button id="orbkit-hud-pause" style="background:#242731;color:#F4F5F7;border:none;border-radius:6px;padding:3px 8px;font-size:11px;cursor:pointer;">Pause</button>
    `;

    const pauseBtn = hudEl.querySelector('#orbkit-hud-pause');
    if (pauseBtn) {
      pauseBtn.onclick = () => {
        chrome.runtime.sendMessage({ type: 'ORBKIT_SET_ACTIVE', active: false });
      };
    }
  }

  function startCapturing() {
    if (!mutationObserver) {
      mutationObserver = new MutationObserver(scheduleScan);
      mutationObserver.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['src'],
      });
    }
    requestInterceptorBuffer();
    scanDom();
    updateHud();
  }

  function stopCapturing() {
    if (mutationObserver) {
      mutationObserver.disconnect();
      mutationObserver = null;
    }
    if (scanTimer) {
      clearTimeout(scanTimer);
      scanTimer = null;
    }
    updateHud();
  }

  function applyActiveState(active, count) {
    isCapturing = Boolean(active);
    if (typeof count === 'number') totalCount = count;
    if (isCapturing) {
      startCapturing();
    } else {
      stopCapturing();
    }
  }

  // Receive passive API captures from MAIN-world interceptor.js
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source === 'ORBKIT_INTERCEPTOR' && event.data.type === 'ITEMS') {
      if (isCapturing && Array.isArray(event.data.items)) {
        sendBatchToBackground(event.data.items);
      }
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === 'ORBKIT_ACTIVE_CHANGED') {
      applyActiveState(msg.active);
    }
    if (msg.type === 'ORBKIT_SCAN_NOW') {
      if (isCapturing) {
        seenDomUrls.clear();
        requestInterceptorBuffer();
        scanDom();
      }
      sendResponse({ ok: true });
    }
  });

  chrome.runtime.sendMessage({ type: 'ORBKIT_GET_STATE' }, (res) => {
    if (chrome.runtime.lastError || !res) return;
    applyActiveState(res.active, Array.isArray(res.items) ? res.items.length : 0);
  });
})();
