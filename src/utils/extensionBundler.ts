import JSZip from 'jszip';

import manifestRaw from '../../chrome-extension/manifest.json?raw';
import interceptorRaw from '../../chrome-extension/interceptor.js?raw';
import backgroundRaw from '../../chrome-extension/background.js?raw';
import contentRaw from '../../chrome-extension/content.js?raw';
import popupHtmlRaw from '../../chrome-extension/popup.html?raw';
import popupCssRaw from '../../chrome-extension/popup.css?raw';
import popupJsRaw from '../../chrome-extension/popup.js?raw';
import readmeRaw from '../../chrome-extension/README.md?raw';

export interface ExtensionFileEntry {
  path: string;
  language: string;
  description: string;
  content: string;
}

export const EXTENSION_FILES: ExtensionFileEntry[] = [
  {
    path: 'manifest.json',
    language: 'json',
    description:
      'Manifest V3 v2.0.0 configuration registering MAIN-world interceptor.js and isolated content.js on Discord.',
    content: manifestRaw,
  },
  {
    path: 'interceptor.js',
    language: 'javascript',
    description:
      'MAIN-world passive fetch/XHR response observer extracting Avatar Decorations, multi-layer Profile Effects, and WebM Nameplates from Discord API payloads.',
    content: interceptorRaw,
  },
  {
    path: 'content.js',
    language: 'javascript',
    description:
      'Isolated content script bridging intercepted collectibles and running a blocklist-protected DOM scanner with floating capture HUD.',
    content: contentRaw,
  },
  {
    path: 'background.js',
    language: 'javascript',
    description:
      'Service worker handling SKU/hash deduplication, multi-layer Profile Effect merging, chrome.storage persistence, and badge counter.',
    content: backgroundRaw,
  },
  {
    path: 'popup.html',
    language: 'html',
    description: 'Obsidian Darkroom extension popup markup with live category counters and export actions.',
    content: popupHtmlRaw,
  },
  {
    path: 'popup.css',
    language: 'css',
    description: 'Extension popup stylesheet matching the Obsidian Darkroom design system.',
    content: popupCssRaw,
  },
  {
    path: 'popup.js',
    language: 'javascript',
    description: 'Popup UI controller for capture toggle, filtering, item deletion, and JSON download/copy.',
    content: popupJsRaw,
  },
  {
    path: 'README.md',
    language: 'markdown',
    description: 'Step-by-step Load Unpacked installation and capture instructions.',
    content: readmeRaw,
  },
];

async function generateExtensionIconPng(size: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Background rounded square
    const radius = size * 0.22;
    ctx.fillStyle = '#0B0C0E';
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, radius);
    ctx.fill();

    // Glowing orb ring
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#38BDF8');
    grad.addColorStop(0.5, '#5865F2');
    grad.addColorStop(1, '#A855F7');

    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(2, size * 0.11);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.3, 0, Math.PI * 2);
    ctx.stroke();

    // Center accent dot
    ctx.fillStyle = '#F4F5F7';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob || new Blob()), 'image/png');
  });
}

export async function downloadChromeExtensionZip(): Promise<void> {
  const zip = new JSZip();

  // Inject icon declarations cleanly into zipped manifest
  let patchedManifest = manifestRaw;
  try {
    const parsed = JSON.parse(manifestRaw);
    parsed.icons = {
      '16': 'icons/icon16.png',
      '48': 'icons/icon48.png',
      '128': 'icons/icon128.png',
    };
    parsed.action = {
      ...parsed.action,
      default_icon: parsed.icons,
    };
    patchedManifest = JSON.stringify(parsed, null, 2);
  } catch {
    // Keep original manifest if JSON parse fails
  }

  // Place files directly at the ZIP root so extracting to Downloads/orbkit-chrome-extension
  // immediately exposes manifest.json without a double-nested subfolder.
  for (const file of EXTENSION_FILES) {
    zip.file(file.path, file.path === 'manifest.json' ? patchedManifest : file.content);
  }

  const iconsFolder = zip.folder('icons');
  if (iconsFolder) {
    const [icon16, icon48, icon128] = await Promise.all([
      generateExtensionIconPng(16).then((b) => b.arrayBuffer()),
      generateExtensionIconPng(48).then((b) => b.arrayBuffer()),
      generateExtensionIconPng(128).then((b) => b.arrayBuffer()),
    ]);
    iconsFolder.file('icon16.png', icon16);
    iconsFolder.file('icon48.png', icon48);
    iconsFolder.file('icon128.png', icon128);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'orbkit-chrome-extension.zip';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
