// OrbKit Collector — Manifest V3 Service Worker v2.0
// Deduplicates, merges multi-layer Profile Effects & Nameplates, persists to chrome.storage.local.

const STORAGE_KEY_ITEMS = 'orbkit_collected_items';
const STORAGE_KEY_ACTIVE = 'orbkit_capture_active';

async function getState() {
  const result = await chrome.storage.local.get([STORAGE_KEY_ITEMS, STORAGE_KEY_ACTIVE]);
  return {
    items: Array.isArray(result[STORAGE_KEY_ITEMS]) ? result[STORAGE_KEY_ITEMS] : [],
    active: Boolean(result[STORAGE_KEY_ACTIVE]),
  };
}

async function updateBadge(items, active) {
  const count = items.length;
  await chrome.action.setBadgeText({
    text: active ? (count > 0 ? String(count) : 'ON') : count > 0 ? String(count) : '',
  });
  await chrome.action.setBadgeBackgroundColor({
    color: active ? '#5865F2' : '#4E5058',
  });
}

function isGenericName(name) {
  if (!name) return true;
  return /^(Avatar Decoration|Profile Effect|Nameplate|Captured)\s/i.test(name);
}

function mergeCollectible(existingItems, incoming) {
  const index = existingItems.findIndex(
    (item) =>
      item.id === incoming.id ||
      (incoming.skuId && item.skuId && item.skuId === incoming.skuId && item.type === incoming.type)
  );

  if (index === -1) {
    return { items: [incoming, ...existingItems], added: true };
  }

  const current = existingItems[index];
  const currentLayers = Array.isArray(current.effectLayers) ? current.effectLayers : [];
  const incomingLayers = Array.isArray(incoming.effectLayers) ? incoming.effectLayers : [];
  const bestLayers = incomingLayers.length > currentLayers.length ? incomingLayers : currentLayers;

  const merged = {
    ...current,
    skuId: current.skuId || incoming.skuId,
    name: !isGenericName(incoming.name) && isGenericName(current.name)
      ? incoming.name
      : current.name || incoming.name,
    assetUrl:
      incoming.mediaType === 'webm' && current.mediaType !== 'webm'
        ? incoming.assetUrl
        : current.assetUrl || incoming.assetUrl,
    introUrl: current.introUrl || incoming.introUrl,
    loopUrl: current.loopUrl || incoming.loopUrl,
    staticUrl: current.staticUrl || incoming.staticUrl,
    thumbnailUrl: current.thumbnailUrl || incoming.thumbnailUrl,
    reducedMotionUrl: current.reducedMotionUrl || incoming.reducedMotionUrl,
    fallbackUrl: current.fallbackUrl || incoming.fallbackUrl,
    palette: current.palette || incoming.palette,
    effectLayers: bestLayers.length ? bestLayers : undefined,
    mediaType:
      incoming.mediaType === 'webm' ? 'webm' : current.mediaType || incoming.mediaType,
    sourceUser: current.sourceUser || incoming.sourceUser,
    sourceContext: current.sourceContext || incoming.sourceContext,
  };

  const next = [...existingItems];
  next[index] = merged;
  return { items: next, added: false };
}

chrome.runtime.onInstalled.addListener(async () => {
  const state = await getState();
  await updateBadge(state.items, state.active);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    const state = await getState();

    if (message.type === 'ORBKIT_GET_STATE') {
      sendResponse(state);
      return;
    }

    if (message.type === 'ORBKIT_SET_ACTIVE') {
      const nextActive = Boolean(message.active);
      await chrome.storage.local.set({ [STORAGE_KEY_ACTIVE]: nextActive });
      await updateBadge(state.items, nextActive);

      const tabs = await chrome.tabs.query({
        url: [
          'https://discord.com/*',
          'https://ptb.discord.com/*',
          'https://canary.discord.com/*',
        ],
      });
      for (const tab of tabs) {
        if (tab.id) {
          chrome.tabs
            .sendMessage(tab.id, { type: 'ORBKIT_ACTIVE_CHANGED', active: nextActive })
            .catch(() => {});
        }
      }

      sendResponse({ active: nextActive, count: state.items.length });
      return;
    }

    if (message.type === 'ORBKIT_CAPTURE_BATCH') {
      if (!state.active) {
        sendResponse({ addedCount: 0, total: state.items.length });
        return;
      }

      let items = state.items;
      let addedCount = 0;
      const incomingList = Array.isArray(message.items) ? message.items : [];

      for (const incoming of incomingList) {
        if (!incoming || !incoming.id || !incoming.assetUrl) continue;
        const result = mergeCollectible(items, incoming);
        items = result.items;
        if (result.added) addedCount += 1;
      }

      await chrome.storage.local.set({ [STORAGE_KEY_ITEMS]: items });
      await updateBadge(items, state.active);
      sendResponse({ addedCount, total: items.length });
      return;
    }

    if (message.type === 'ORBKIT_DELETE_ITEM') {
      const nextItems = state.items.filter((item) => item.id !== message.id);
      await chrome.storage.local.set({ [STORAGE_KEY_ITEMS]: nextItems });
      await updateBadge(nextItems, state.active);
      sendResponse({ items: nextItems });
      return;
    }

    if (message.type === 'ORBKIT_CLEAR_ALL') {
      await chrome.storage.local.set({ [STORAGE_KEY_ITEMS]: [] });
      await updateBadge([], state.active);
      sendResponse({ items: [] });
      return;
    }
  })();

  return true;
});
