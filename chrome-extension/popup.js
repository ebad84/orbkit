// OrbKit Collector — Popup Controller v2.0

let currentItems = [];
let currentActive = false;
let activeFilter = 'all';

const toggleBtn = document.getElementById('toggle-capture');
const scanBtn = document.getElementById('btn-scan');
const countDec = document.getElementById('count-decoration');
const countFx = document.getElementById('count-effect');
const countPlate = document.getElementById('count-nameplate');
const listEl = document.getElementById('item-list');
const exportBtn = document.getElementById('btn-export');
const copyBtn = document.getElementById('btn-copy');
const clearBtn = document.getElementById('btn-clear');
const toastEl = document.getElementById('toast');

function showToast(text) {
  toastEl.textContent = text;
  toastEl.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

function isVideoAsset(item) {
  const url = (item.assetUrl || '').toLowerCase();
  return item.mediaType === 'webm' || url.endsWith('.webm') || /\/video(\?|$)/i.test(url);
}

function buildExportPayload() {
  return {
    schema: 'orbkit-collectibles-v2',
    exportedAt: new Date().toISOString(),
    count: currentItems.length,
    items: currentItems,
  };
}

function refreshState() {
  chrome.runtime.sendMessage({ type: 'ORBKIT_GET_STATE' }, (res) => {
    if (!res) return;
    currentItems = Array.isArray(res.items) ? res.items : [];
    currentActive = Boolean(res.active);
    render();
  });
}

function render() {
  toggleBtn.textContent = currentActive ? 'Pause Capture' : 'Start Capture';
  toggleBtn.classList.toggle('active', currentActive);

  countDec.textContent = String(currentItems.filter((i) => i.type === 'decoration').length);
  countFx.textContent = String(currentItems.filter((i) => i.type === 'effect').length);
  countPlate.textContent = String(currentItems.filter((i) => i.type === 'nameplate').length);

  const filtered =
    activeFilter === 'all'
      ? currentItems
      : currentItems.filter((i) => i.type === activeFilter);

  if (!filtered.length) {
    listEl.innerHTML = `<div class="empty-state">${
      currentActive
        ? 'Listening on discord.com. Browse the Shop or click user profiles, or click Sync Tab to flush buffered shop data.'
        : 'Toggle Start Capture ON, then browse the Discord Shop or click user profiles to collect animations.'
    }</div>`;
    return;
  }

  listEl.innerHTML = '';
  for (const item of filtered) {
    const row = document.createElement('div');
    row.className = 'item-row';

    if (isVideoAsset(item)) {
      const vid = document.createElement('video');
      vid.className = 'item-thumb';
      vid.src = item.assetUrl;
      if (item.staticUrl || item.thumbnailUrl) {
        vid.poster = item.staticUrl || item.thumbnailUrl;
      }
      vid.muted = true;
      vid.loop = true;
      vid.autoplay = true;
      vid.playsInline = true;
      row.appendChild(vid);
    } else {
      const img = document.createElement('img');
      img.className = 'item-thumb';
      img.src =
        item.type === 'effect' && item.thumbnailUrl
          ? item.thumbnailUrl
          : item.assetUrl;
      img.alt = item.name;
      img.referrerPolicy = 'no-referrer';
      row.appendChild(img);
    }

    const meta = document.createElement('div');
    meta.className = 'item-meta';

    const title = document.createElement('div');
    title.className = 'item-name';
    title.textContent = item.name;

    const sub = document.createElement('div');
    sub.className = 'item-sub';
    const layerTag =
      item.type === 'effect' && Array.isArray(item.effectLayers) && item.effectLayers.length > 0
        ? `${item.effectLayers.length} layers`
        : (item.mediaType || 'apng').toUpperCase();

    const parts = [
      item.type === 'decoration'
        ? 'Decoration'
        : item.type === 'effect'
        ? 'Profile FX'
        : 'Nameplate',
      layerTag,
      item.sourceUser || item.sourceContext || 'Discord',
    ];
    sub.textContent = parts.join(' · ');

    meta.appendChild(title);
    meta.appendChild(sub);

    const del = document.createElement('button');
    del.className = 'item-del';
    del.type = 'button';
    del.title = 'Remove item';
    del.textContent = '×';
    del.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'ORBKIT_DELETE_ITEM', id: item.id }, (res) => {
        if (res && Array.isArray(res.items)) {
          currentItems = res.items;
          render();
        }
      });
    });

    row.appendChild(meta);
    row.appendChild(del);
    listEl.appendChild(row);
  }
}

toggleBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'ORBKIT_SET_ACTIVE', active: !currentActive }, (res) => {
    if (!res) return;
    currentActive = res.active;
    render();
    showToast(currentActive ? 'Capture enabled — flushing Discord tab...' : 'Capture paused');
    if (currentActive) {
      setTimeout(refreshState, 600);
    }
  });
});

scanBtn.addEventListener('click', async () => {
  if (!currentActive) {
    chrome.runtime.sendMessage({ type: 'ORBKIT_SET_ACTIVE', active: true }, () => {
      currentActive = true;
      render();
    });
  }
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) {
    chrome.tabs.sendMessage(tab.id, { type: 'ORBKIT_SCAN_NOW' }, () => {
      if (chrome.runtime.lastError) {
        showToast('Open discord.com and reload the tab once after installing');
        return;
      }
      showToast('Synced collectibles from Discord tab');
      setTimeout(refreshState, 500);
    });
  }
});

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    activeFilter = tab.dataset.filter || 'all';
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    render();
  });
});

exportBtn.addEventListener('click', () => {
  if (!currentItems.length) {
    showToast('No items collected yet');
    return;
  }
  const payload = JSON.stringify(buildExportPayload(), null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  chrome.downloads.download(
    {
      url,
      filename: `orbkit-discord-export-${dateStamp}.json`,
      saveAs: true,
    },
    () => {
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  );
  showToast(`Exported ${currentItems.length} collectibles`);
});

copyBtn.addEventListener('click', async () => {
  if (!currentItems.length) {
    showToast('No items collected yet');
    return;
  }
  const payload = JSON.stringify(buildExportPayload(), null, 2);
  try {
    await navigator.clipboard.writeText(payload);
    showToast('JSON copied — paste into OrbKit Studio');
  } catch {
    showToast('Clipboard write blocked');
  }
});

clearBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'ORBKIT_CLEAR_ALL' }, () => {
    currentItems = [];
    render();
    showToast('Cleared collected items');
  });
});

refreshState();
