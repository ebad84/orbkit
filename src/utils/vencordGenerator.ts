import JSZip from 'jszip';
import { CollectibleItem, EffectLayer, VencordConfig } from '../types/collectible';

export interface VencordGeneratorInput {
  decoration: CollectibleItem | null;
  effect: CollectibleItem | null;
  nameplate: CollectibleItem | null;
  config: VencordConfig;
}

export interface GeneratedFileEntry {
  path: string;
  language: string;
  description: string;
  content: string;
}

export interface ActiveCosmeticsPreset {
  schema: 'orbkit-cosmetics-preset-v1';
  generatedAt: string;
  targetUserId: string;
  targetUsername: string;
  decorationScale: number;
  enabled: boolean;
  decoration: {
    name: string;
    assetUrl: string;
    staticUrl?: string;
  } | null;
  effect: {
    name: string;
    staticUrl?: string;
    layers: EffectLayer[];
  } | null;
  nameplate: {
    name: string;
    assetUrl: string;
    fallbackUrl?: string;
    staticUrl?: string;
    isWebm: boolean;
  } | null;
}

export function sanitizeDiscordId(raw: string): string {
  return raw.replace(/[^0-9]/g, '').slice(0, 22);
}

export function buildCosmeticsPreset({
  decoration,
  effect,
  nameplate,
  config,
}: VencordGeneratorInput): ActiveCosmeticsPreset {
  const userId = sanitizeDiscordId(config.discordUserId);
  const username = config.discordUsername.trim();
  const scale = Number(config.decorationScale.toFixed(2));

  const fxLayers: EffectLayer[] =
    config.includeEffect && effect
      ? effect.effectLayers && effect.effectLayers.length > 0
        ? effect.effectLayers
        : [
            {
              src: effect.loopUrl || effect.assetUrl,
              loop: true,
              start: 0,
              duration: 4000,
              loopDelay: 0,
              zIndex: 100,
            },
          ]
      : [];

  const plateUrl = config.includeNameplate && nameplate ? nameplate.assetUrl : '';
  const plateIsWebm = Boolean(
    plateUrl &&
      (nameplate?.mediaType === 'webm' ||
        /\.webm(\?|$)/i.test(plateUrl) ||
        /\/video(\?|$)/i.test(plateUrl))
  );

  return {
    schema: 'orbkit-cosmetics-preset-v1',
    generatedAt: new Date().toISOString(),
    targetUserId: userId,
    targetUsername: username,
    decorationScale: scale,
    enabled: true,
    decoration:
      config.includeDecoration && decoration
        ? {
            name: decoration.name,
            assetUrl: decoration.assetUrl,
            staticUrl: decoration.staticUrl,
          }
        : null,
    effect:
      config.includeEffect && effect && fxLayers.length > 0
        ? {
            name: effect.name,
            staticUrl: effect.staticUrl || effect.reducedMotionUrl || effect.thumbnailUrl,
            layers: fxLayers,
          }
        : null,
    nameplate:
      config.includeNameplate && nameplate && plateUrl
        ? {
            name: nameplate.name,
            assetUrl: plateUrl,
            fallbackUrl: nameplate.fallbackUrl,
            staticUrl: nameplate.staticUrl || nameplate.thumbnailUrl,
            isWebm: plateIsWebm,
          }
        : null,
  };
}

/**
 * Generates an authentic Vencord UserPlugin (src/userplugins/orbkitCosmetics/index.tsx)
 * compatible with both Vencord Desktop (`pnpm build`) and Vencord Web Extension (`pnpm buildWeb`).
 */
export function generateVencordUserPlugin(input: VencordGeneratorInput): string {
  const preset = buildCosmeticsPreset(input);
  const presetJson = JSON.stringify(preset, null, 2);

  return `/*
 * OrbKit Cosmetics — Vencord UserPlugin (Client-Side)
 * Place this file at: src/userplugins/orbkitCosmetics/index.tsx
 * Build Vencord Web Extension: pnpm buildWeb
 * Build Vencord Desktop:       pnpm build
 *
 * Client-side visual customizer only: zero Discord token access, zero API spoofing.
 * Visible to you locally (and to friends who also install this plugin with matching presets).
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { UserStore } from "@webpack/common";

interface OrbKitEffectLayer {
    src: string;
    loop?: boolean;
    start?: number;
    duration?: number;
    loopDelay?: number;
    zIndex?: number;
}

interface OrbKitPreset {
    targetUserId: string;
    targetUsername: string;
    decorationScale: number;
    decoration: { name: string; assetUrl: string; staticUrl?: string } | null;
    effect: { name: string; staticUrl?: string; layers: OrbKitEffectLayer[] } | null;
    nameplate: { name: string; assetUrl: string; fallbackUrl?: string; staticUrl?: string; isWebm: boolean } | null;
}

const DEFAULT_PRESET: OrbKitPreset = ${presetJson};

const settings = definePluginSettings({
    applyToSelf: {
        type: OptionType.BOOLEAN,
        description: "Automatically apply cosmetics to your own Discord account (uses UserStore.getCurrentUser().id)",
        default: ${input.config.applyToSelfInVencord ? 'true' : 'false'},
    },
    targetUserId: {
        type: OptionType.STRING,
        description: "Optional Discord User ID override (leave empty when Apply To Self is ON)",
        default: ${JSON.stringify(preset.targetUserId)},
    },
    decorationUrl: {
        type: OptionType.STRING,
        description: "Avatar Decoration APNG/PNG URL",
        default: ${JSON.stringify(preset.decoration?.assetUrl || '')},
    },
    decorationScale: {
        type: OptionType.STRING,
        description: "Avatar Decoration scale multiplier (e.g. 1.24)",
        default: ${JSON.stringify(String(preset.decorationScale))},
    },
    effectLayersJson: {
        type: OptionType.STRING,
        description: "Profile Effect layers JSON (exported from OrbKit Studio)",
        default: ${JSON.stringify(JSON.stringify(preset.effect?.layers || []))},
    },
    effectStaticUrl: {
        type: OptionType.STRING,
        description: "Lightweight static preview shown while APNG layers preload",
        default: ${JSON.stringify(preset.effect?.staticUrl || '')},
    },
    nameplateUrl: {
        type: OptionType.STRING,
        description: "Animated Nameplate WebM/Video URL",
        default: ${JSON.stringify(preset.nameplate?.assetUrl || '')},
    },
});

const STYLE_ID = "orbkit-vencord-cosmetics-style";
const preloaded = new Map<string, Promise<boolean>>();

function preloadImage(url: string): Promise<boolean> {
    if (!url) return Promise.resolve(false);
    const existing = preloaded.get(url);
    if (existing) return existing;
    const p = new Promise<boolean>(resolve => {
        const img = new Image();
        img.referrerPolicy = "no-referrer";
        img.onload = () => (img.decode ? img.decode().then(() => resolve(true), () => resolve(true)) : resolve(true));
        img.onerror = () => resolve(false);
        img.src = url;
        if (img.complete && img.naturalWidth > 0) resolve(true);
    });
    preloaded.set(url, p);
    return p;
}

function getEffectiveUserId(): string {
    const manual = (settings.store.targetUserId || "").replace(/[^0-9]/g, "");
    if (manual) return manual;
    if (settings.store.applyToSelf) {
        try {
            return UserStore.getCurrentUser()?.id || "";
        } catch {
            return "";
        }
    }
    return DEFAULT_PRESET.targetUserId || "";
}

function parseEffectLayers(): OrbKitEffectLayer[] {
    try {
        const parsed = JSON.parse(settings.store.effectLayersJson || "[]");
        return Array.isArray(parsed) ? parsed.filter(l => l && typeof l.src === "string") : [];
    } catch {
        return DEFAULT_PRESET.effect?.layers || [];
    }
}

let observer: MutationObserver | null = null;
const activeTimers = new Set<number>();

function schedule(fn: () => void, ms: number): number {
    const id = window.setTimeout(() => {
        activeTimers.delete(id);
        fn();
    }, ms);
    activeTimers.add(id);
    return id;
}

function clearAllInjected(): void {
    activeTimers.forEach(id => window.clearTimeout(id));
    activeTimers.clear();
    document.querySelectorAll("[data-orbkit-injected='1']").forEach(el => el.remove());
    document.querySelectorAll("[data-orbkit-decorated]").forEach(el => {
        el.removeAttribute("data-orbkit-decorated");
    });
}

function injectStyleTag(): void {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = \`
        .orbkit-vc-dec-overlay {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            pointer-events: none;
            z-index: 4;
            object-fit: contain;
            max-width: none !important;
        }
        .orbkit-vc-fx-layer {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            overflow: hidden;
            border-radius: inherit;
            z-index: 6;
        }
        .orbkit-vc-fx-layer img {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            pointer-events: none;
        }
        .orbkit-vc-plate-bg {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            pointer-events: none;
            border-radius: inherit;
            z-index: 0;
            opacity: 0.72;
        }
    \`;
    document.head.appendChild(style);
}

function mountProfileEffect(container: HTMLElement, layers: OrbKitEffectLayer[], staticUrl: string): void {
    if (container.dataset.orbkitDecorated === "fx") return;
    container.dataset.orbkitDecorated = "fx";
    if (getComputedStyle(container).position === "static") {
        container.style.position = "relative";
    }

    const host = document.createElement("div");
    host.className = "orbkit-vc-fx-layer";
    host.dataset.orbkitInjected = "1";
    container.appendChild(host);

    if (staticUrl) {
        const preview = document.createElement("img");
        preview.src = staticUrl;
        preview.referrerPolicy = "no-referrer";
        preview.style.zIndex = "1";
        host.appendChild(preview);
    }

    const preloads = layers.map(l => preloadImage(l.src));
    const introEnd = layers.reduce(
        (max, l) => (!l.loop ? Math.max(max, Math.max(0, l.start || 0) + Math.max(500, l.duration || 4000)) : max),
        0
    );

    const normalized = layers.map((layer, idx) => {
        const rawStart = Math.max(0, layer.start || 0);
        return {
            layer,
            idx,
            start: layer.loop && introEnd > 0 && rawStart > introEnd ? introEnd : rawStart,
            dur: Math.max(500, layer.duration || 4000),
        };
    });

    const first = normalized.filter(n => n.start === 0);
    const waitFirst = first.length ? Promise.all(first.map(n => preloads[n.idx])) : Promise.resolve([true]);

    waitFirst.then(() => {
        if (!host.isConnected) return;
        normalized.forEach(({ layer, idx, start, dur }) => {
            const spawn = () => {
                if (!host.isConnected) return;
                const img = document.createElement("img");
                img.src = layer.src;
                img.referrerPolicy = "no-referrer";
                img.style.zIndex = String(layer.zIndex || 100);
                host.appendChild(img);
                if (!layer.loop) {
                    schedule(() => img.remove(), dur);
                }
            };
            if (start === 0) spawn();
            else schedule(() => preloads[idx].then(spawn), start);
        });
    });
}

function decorateMatchingNodes(): void {
    const userId = getEffectiveUserId();
    if (!userId) return;

    const decUrl = (settings.store.decorationUrl || "").trim();
    const scaleNum = Math.min(1.6, Math.max(1.0, parseFloat(settings.store.decorationScale || "1.24") || 1.24));
    const fxLayers = parseEffectLayers();
    const fxStatic = (settings.store.effectStaticUrl || "").trim();
    const plateUrl = (settings.store.nameplateUrl || "").trim();

    const avatars = document.querySelectorAll<HTMLImageElement>(
        \`img[src*="/avatars/\${userId}/"], img[src*="/users/\${userId}/avatars/"]\`
    );

    avatars.forEach(avatarImg => {
        // 1. Avatar Decoration overlay
        if (decUrl) {
            const avatarBox = avatarImg.closest<HTMLElement>("[class*='wrapper'], [class*='avatar']") || avatarImg.parentElement;
            if (avatarBox && !avatarBox.querySelector(".orbkit-vc-dec-overlay")) {
                if (getComputedStyle(avatarBox).position === "static") {
                    avatarBox.style.position = "relative";
                }
                avatarBox.style.overflow = "visible";
                const overlay = document.createElement("img");
                overlay.src = decUrl;
                overlay.alt = "";
                overlay.referrerPolicy = "no-referrer";
                overlay.className = "orbkit-vc-dec-overlay";
                overlay.dataset.orbkitInjected = "1";
                overlay.style.width = \`\${Math.round(scaleNum * 100)}%\`;
                overlay.style.height = \`\${Math.round(scaleNum * 100)}%\`;
                avatarBox.appendChild(overlay);
            }
        }

        // 2. Profile Effect overlay inside User Profile Popouts & Modals
        if (fxLayers.length > 0) {
            const profileCard = avatarImg.closest<HTMLElement>(
                "[class*='userProfileOuter'], [class*='userPopoutOuter'], [class*='profileEffects'], [role='dialog'][class*='userProfile']"
            );
            if (profileCard) {
                mountProfileEffect(profileCard, fxLayers, fxStatic);
            }
        }

        // 3. Animated Nameplate behind Member List / DM list row
        if (plateUrl) {
            const memberRow = avatarImg.closest<HTMLElement>(
                "[class*='member_'], [class*='layout_'][role='listitem'], [class*='interactive_']"
            );
            if (memberRow && !memberRow.querySelector(".orbkit-vc-plate-bg")) {
                if (getComputedStyle(memberRow).position === "static") {
                    memberRow.style.position = "relative";
                }
                const isVideo = /\\.webm(\\?|$)|\\/video(\\?|$)/i.test(plateUrl);
                const el = isVideo ? document.createElement("video") : document.createElement("img");
                el.className = "orbkit-vc-plate-bg";
                el.dataset.orbkitInjected = "1";
                el.src = plateUrl;
                if (el instanceof HTMLVideoElement) {
                    el.autoplay = true;
                    el.loop = true;
                    el.muted = true;
                    el.playsInline = true;
                } else {
                    el.referrerPolicy = "no-referrer";
                }
                memberRow.insertBefore(el, memberRow.firstChild);
            }
        }
    });
}

export default definePlugin({
    name: "OrbKitCosmetics",
    description: "Applies your OrbKit Studio Avatar Decorations, Profile Effects, and Nameplates client-side in Discord.",
    authors: [{ name: "OrbKit Studio", id: 0n }],
    settings,

    start() {
        injectStyleTag();
        const fxLayers = parseEffectLayers();
        fxLayers.forEach(l => void preloadImage(l.src));
        decorateMatchingNodes();

        let rafPending = false;
        observer = new MutationObserver(() => {
            if (rafPending) return;
            rafPending = true;
            requestAnimationFrame(() => {
                rafPending = false;
                decorateMatchingNodes();
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
    },

    stop() {
        observer?.disconnect();
        observer = null;
        clearAllInjected();
        document.getElementById(STYLE_ID)?.remove();
    },
});
`;
}

/**
 * Generates instant zero-build Vencord QuickCSS (Settings -> Vencord -> Edit QuickCSS)
 */
export function generateVencordQuickCss(input: VencordGeneratorInput): string {
  const preset = buildCosmeticsPreset(input);
  const uid = preset.targetUserId || 'YOUR_DISCORD_USER_ID';
  const scalePct = Math.round(preset.decorationScale * 100);
  const offsetPct = Math.round(((preset.decorationScale - 1) / 2) * 100);

  const lines: string[] = [
    `/* ==========================================================================`,
    ` * OrbKit Studio — Vencord QuickCSS (Zero-Build, Works on Vencord Web & Desktop)`,
    ` * Paste into: Discord Settings -> Vencord -> Edit QuickCSS`,
    ` * Target User ID: ${uid}`,
    ` * ========================================================================== */`,
    '',
  ];

  if (preset.decoration) {
    lines.push(
      `/* 1. Avatar Decoration: ${preset.decoration.name} */`,
      `:is([class*="wrapper_"], [class*="avatar_"]):has(img[src*="/avatars/${uid}/"]) {`,
      `  position: relative !important;`,
      `  overflow: visible !important;`,
      `}`,
      `:is([class*="wrapper_"], [class*="avatar_"]):has(img[src*="/avatars/${uid}/"])::after {`,
      `  content: "";`,
      `  position: absolute;`,
      `  top: -${offsetPct}%;`,
      `  left: -${offsetPct}%;`,
      `  width: ${scalePct}%;`,
      `  height: ${scalePct}%;`,
      `  background-image: url("${preset.decoration.assetUrl}");`,
      `  background-size: contain;`,
      `  background-repeat: no-repeat;`,
      `  background-position: center;`,
      `  pointer-events: none;`,
      `  z-index: 4;`,
      `}`,
      ''
    );
  }

  if (preset.effect && preset.effect.layers.length > 0) {
    const loopLayer =
      preset.effect.layers.find((l) => l.loop) || preset.effect.layers[0];
    lines.push(
      `/* 2. Profile Effect Overlay: ${preset.effect.name} */`,
      `:is([class*="userProfileOuter_"], [class*="userPopoutOuter_"]):has(img[src*="/avatars/${uid}/"]) {`,
      `  position: relative !important;`,
      `}`,
      `:is([class*="userProfileOuter_"], [class*="userPopoutOuter_"]):has(img[src*="/avatars/${uid}/"])::after {`,
      `  content: "";`,
      `  position: absolute;`,
      `  inset: 0;`,
      `  background-image: url("${loopLayer.src}");`,
      `  background-size: cover;`,
      `  background-position: center top;`,
      `  background-repeat: no-repeat;`,
      `  pointer-events: none;`,
      `  border-radius: inherit;`,
      `  z-index: 6;`,
      `}`,
      ''
    );
  }

  if (preset.nameplate) {
    const bgUrl = preset.nameplate.staticUrl || preset.nameplate.assetUrl;
    lines.push(
      `/* 3. Nameplate Row Background (CSS uses static/APNG image; use Web Extension for WebM video): ${preset.nameplate.name} */`,
      `[class*="member_"]:has(img[src*="/avatars/${uid}/"]) {`,
      `  background-image: url("${bgUrl}") !important;`,
      `  background-size: cover !important;`,
      `  background-position: center !important;`,
      `  border-radius: 6px;`,
      `}`,
      ''
    );
  }

  if (!preset.decoration && !preset.effect && !preset.nameplate) {
    lines.push(`/* Select at least one Decoration, Profile Effect, or Nameplate in OrbKit Studio. */`);
  }

  return lines.join('\n');
}

/**
 * Generates all files for the standalone Discord Web Cosmetics Chrome Extension (.zip)
 * Works immediately on https://discord.com without needing to compile Vencord!
 */
export function buildWebCosmeticsExtensionFiles(input: VencordGeneratorInput): GeneratedFileEntry[] {
  const preset = buildCosmeticsPreset(input);
  const presetJson = JSON.stringify(preset, null, 2);

  const manifestJson = JSON.stringify(
    {
      manifest_version: 3,
      name: 'OrbKit Web Cosmetics — Discord Web Decorator',
      version: '1.0.0',
      description:
        'Apply your OrbKit Studio Avatar Decorations (APNG), multi-layer Profile Effects, and animated WebM Nameplates client-side on Discord Web.',
      permissions: ['storage'],
      host_permissions: [
        'https://discord.com/*',
        'https://ptb.discord.com/*',
        'https://canary.discord.com/*',
      ],
      icons: {
        '16': 'icons/icon16.png',
        '48': 'icons/icon48.png',
        '128': 'icons/icon128.png',
      },
      content_scripts: [
        {
          matches: [
            'https://discord.com/*',
            'https://ptb.discord.com/*',
            'https://canary.discord.com/*',
          ],
          js: ['cosmetics.js'],
          run_at: 'document_idle',
        },
      ],
      action: {
        default_popup: 'popup.html',
        default_title: 'OrbKit Web Cosmetics',
        default_icon: {
          '16': 'icons/icon16.png',
          '48': 'icons/icon48.png',
          '128': 'icons/icon128.png',
        },
      },
    },
    null,
    2
  );

  const cosmeticsJs = `(() => {
  'use strict';

  const DEFAULT_PRESET = ${presetJson};
  const STORAGE_KEY = 'orbkit_web_cosmetics_preset_v1';
  const STYLE_ID = 'orbkit-web-cosmetics-style';
  const preloaded = new Map();
  const activeTimers = new Set();

  let currentPreset = DEFAULT_PRESET;
  let observer = null;

  function preloadImage(url) {
    if (!url) return Promise.resolve(false);
    if (preloaded.has(url)) return preloaded.get(url);
    const p = new Promise((resolve) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.onload = () => (img.decode ? img.decode().then(() => resolve(true), () => resolve(true)) : resolve(true));
      img.onerror = () => resolve(false);
      img.src = url;
      if (img.complete && img.naturalWidth > 0) resolve(true);
    });
    preloaded.set(url, p);
    return p;
  }

  function schedule(fn, ms) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = \`
      .orbkit-web-dec {
        position: absolute !important;
        top: 50% !important;
        left: 50% !important;
        transform: translate(-50%, -50%) !important;
        pointer-events: none !important;
        z-index: 4 !important;
        object-fit: contain !important;
        max-width: none !important;
      }
      .orbkit-web-fx {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        pointer-events: none !important;
        overflow: hidden !important;
        border-radius: inherit !important;
        z-index: 6 !important;
      }
      .orbkit-web-fx img {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        object-fit: cover !important;
        pointer-events: none !important;
      }
      .orbkit-web-plate {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        object-fit: cover !important;
        pointer-events: none !important;
        border-radius: inherit !important;
        z-index: 0 !important;
        opacity: 0.72 !important;
      }
    \`;
    document.head.appendChild(style);
  }

  function clearInjected() {
    activeTimers.forEach((id) => clearTimeout(id));
    activeTimers.clear();
    document.querySelectorAll('[data-orbkit-web="1"]').forEach((el) => el.remove());
    document.querySelectorAll('[data-orbkit-fx-bound]').forEach((el) => el.removeAttribute('data-orbkit-fx-bound'));
  }

  function detectSelfUserIdFromDom() {
    // Auto-detect logged-in user's ID from the bottom-left Discord user panel avatar
    const panelImg = document.querySelector(
      'section[aria-label*="User"], [class*="panels_"] img[src*="/avatars/"]'
    );
    const src = panelImg && panelImg.getAttribute('src');
    const match = src && src.match(/\\/avatars\\/(\\d{15,22})\\//);
    return match ? match[1] : '';
  }

  function mountEffect(container, effect) {
    if (!effect || !Array.isArray(effect.layers) || !effect.layers.length) return;
    if (container.dataset.orbkitFxBound === '1') return;
    container.dataset.orbkitFxBound = '1';
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }

    const host = document.createElement('div');
    host.className = 'orbkit-web-fx';
    host.dataset.orbkitWeb = '1';
    container.appendChild(host);

    if (effect.staticUrl) {
      const staticImg = document.createElement('img');
      staticImg.src = effect.staticUrl;
      staticImg.referrerPolicy = 'no-referrer';
      staticImg.style.zIndex = '1';
      host.appendChild(staticImg);
    }

    const preloads = effect.layers.map((l) => preloadImage(l.src));
    const introEnd = effect.layers.reduce(
      (max, l) => (!l.loop ? Math.max(max, Math.max(0, l.start || 0) + Math.max(500, l.duration || 4000)) : max),
      0
    );

    const normalized = effect.layers.map((layer, idx) => {
      const rawStart = Math.max(0, layer.start || 0);
      return {
        layer,
        idx,
        start: layer.loop && introEnd > 0 && rawStart > introEnd ? introEnd : rawStart,
        dur: Math.max(500, layer.duration || 4000),
      };
    });

    const first = normalized.filter((n) => n.start === 0);
    const waitFirst = first.length ? Promise.all(first.map((n) => preloads[n.idx])) : Promise.resolve([true]);

    waitFirst.then(() => {
      if (!host.isConnected) return;
      normalized.forEach(({ layer, idx, start, dur }) => {
        const spawn = () => {
          if (!host.isConnected) return;
          const img = document.createElement('img');
          img.src = layer.src;
          img.referrerPolicy = 'no-referrer';
          img.style.zIndex = String(layer.zIndex || 100);
          host.appendChild(img);
          if (!layer.loop) {
            schedule(() => img.remove(), dur);
          }
        };
        if (start === 0) spawn();
        else schedule(() => preloads[idx].then(spawn), start);
      });
    });
  }

  function applyCosmetics() {
    if (!currentPreset || currentPreset.enabled === false) return;
    const uid = (currentPreset.targetUserId || '').replace(/[^0-9]/g, '') || detectSelfUserIdFromDom();
    if (!uid) return;

    const scale = Math.min(1.6, Math.max(1.0, Number(currentPreset.decorationScale) || 1.24));
    const avatars = document.querySelectorAll(
      \`img[src*="/avatars/\${uid}/"], img[src*="/users/\${uid}/avatars/"]\`
    );

    avatars.forEach((avatarImg) => {
      // 1. Avatar Decoration
      if (currentPreset.decoration && currentPreset.decoration.assetUrl) {
        const box = avatarImg.closest('[class*="wrapper_"], [class*="avatar_"]') || avatarImg.parentElement;
        if (box && !box.querySelector('.orbkit-web-dec')) {
          if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
          box.style.overflow = 'visible';
          const dec = document.createElement('img');
          dec.src = currentPreset.decoration.assetUrl;
          dec.alt = '';
          dec.referrerPolicy = 'no-referrer';
          dec.className = 'orbkit-web-dec';
          dec.dataset.orbkitWeb = '1';
          dec.style.width = Math.round(scale * 100) + '%';
          dec.style.height = Math.round(scale * 100) + '%';
          box.appendChild(dec);
        }
      }

      // 2. Profile Effect on Popout / Modal
      if (currentPreset.effect && Array.isArray(currentPreset.effect.layers) && currentPreset.effect.layers.length) {
        const card = avatarImg.closest(
          '[class*="userProfileOuter_"], [class*="userPopoutOuter_"], [role="dialog"] [class*="outer_"]'
        );
        if (card) mountEffect(card, currentPreset.effect);
      }

      // 3. Animated WebM Nameplate behind member-list / DM row
      if (currentPreset.nameplate && currentPreset.nameplate.assetUrl) {
        const row = avatarImg.closest('[class*="member_"], [class*="layout_"][role="listitem"], [class*="interactive_"]');
        if (row && !row.querySelector('.orbkit-web-plate')) {
          if (getComputedStyle(row).position === 'static') row.style.position = 'relative';
          const isVideo = currentPreset.nameplate.isWebm || /\\.webm(\\?|$)|\\/video(\\?|$)/i.test(currentPreset.nameplate.assetUrl);
          const el = isVideo ? document.createElement('video') : document.createElement('img');
          el.className = 'orbkit-web-plate';
          el.dataset.orbkitWeb = '1';
          el.src = currentPreset.nameplate.assetUrl;
          if (isVideo) {
            el.autoplay = true;
            el.loop = true;
            el.muted = true;
            el.playsInline = true;
            if (currentPreset.nameplate.staticUrl) el.poster = currentPreset.nameplate.staticUrl;
          } else {
            el.referrerPolicy = 'no-referrer';
          }
          row.insertBefore(el, row.firstChild);
        }
      }
    });
  }

  function preloadPreset() {
    if (!currentPreset) return;
    if (currentPreset.decoration && currentPreset.decoration.assetUrl) {
      preloadImage(currentPreset.decoration.assetUrl);
    }
    if (currentPreset.effect && Array.isArray(currentPreset.effect.layers)) {
      currentPreset.effect.layers.forEach((l) => preloadImage(l.src));
    }
  }

  function start() {
    injectStyles();
    preloadPreset();
    applyCosmetics();

    let pending = false;
    observer = new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        applyCosmetics();
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  chrome.storage.local.get([STORAGE_KEY], (res) => {
    if (res && res[STORAGE_KEY]) {
      currentPreset = res[STORAGE_KEY];
    } else {
      chrome.storage.local.set({ [STORAGE_KEY]: DEFAULT_PRESET });
    }
    start();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE_KEY]) {
      currentPreset = changes[STORAGE_KEY].newValue || DEFAULT_PRESET;
      clearInjected();
      preloadPreset();
      applyCosmetics();
    }
  });
})();
`;

  const popupHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>OrbKit Web Cosmetics</title>
    <link rel="stylesheet" href="popup.css" />
  </head>
  <body>
    <header class="top">
      <div class="brand">OrbKit Cosmetics</div>
      <button id="toggle-enabled" class="btn-toggle" type="button">Active</button>
    </header>

    <main class="body">
      <label class="field">
        <span>Target Discord User ID (empty = auto-detect self)</span>
        <input id="input-uid" type="text" placeholder="Auto-detect logged-in account" />
      </label>

      <div class="layers">
        <div class="layer-row"><span>Decoration</span><strong id="lbl-dec">None</strong></div>
        <div class="layer-row"><span>Profile Effect</span><strong id="lbl-fx">None</strong></div>
        <div class="layer-row"><span>Nameplate</span><strong id="lbl-plate">None</strong></div>
      </div>

      <label class="field">
        <span>Import Updated Preset JSON from OrbKit Studio</span>
        <textarea id="input-json" rows="4" placeholder="Paste preset JSON here to update cosmetics without reinstalling..."></textarea>
      </label>

      <div class="actions">
        <button id="btn-save" class="btn-primary" type="button">Apply Changes</button>
        <button id="btn-reset" class="btn-ghost" type="button">Reset Default</button>
      </div>
      <div id="status" class="status"></div>
    </main>
    <script src="popup.js"></script>
  </body>
</html>
`;

  const popupCss = `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  width: 340px;
  background: #0b0c0e;
  color: #f4f5f7;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-size: 12px;
}
.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background: #14161a;
  border-bottom: 1px solid #242731;
}
.brand { font-weight: 700; font-size: 13px; }
.btn-toggle {
  border: 1px solid #5865f2;
  background: rgba(88, 101, 242, 0.18);
  color: #f4f5f7;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.btn-toggle.off { border-color: #3a3f4d; background: #1b1e24; color: #949ba4; }
.body { padding: 14px; display: flex; flex-direction: column; gap: 12px; }
.field { display: flex; flex-direction: column; gap: 5px; }
.field span { color: #949ba4; font-size: 11px; }
input, textarea {
  width: 100%;
  background: #14161a;
  border: 1px solid #242731;
  color: #f4f5f7;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, monospace;
}
.layers {
  background: #14161a;
  border: 1px solid #242731;
  border-radius: 8px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.layer-row { display: flex; justify-content: space-between; gap: 8px; }
.layer-row span { color: #949ba4; }
.layer-row strong { color: #f4f5f7; font-weight: 600; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.actions { display: flex; gap: 8px; }
.btn-primary {
  flex: 1;
  background: #5865f2;
  color: #fff;
  border: 0;
  padding: 8px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
}
.btn-ghost {
  background: #1b1e24;
  color: #d1d5db;
  border: 1px solid #242731;
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
}
.status { min-height: 15px; font-size: 11px; color: #38bdf8; }
`;

  const popupJs = `const STORAGE_KEY = 'orbkit_web_cosmetics_preset_v1';
const DEFAULT_PRESET = ${presetJson};

const uidInput = document.getElementById('input-uid');
const jsonInput = document.getElementById('input-json');
const toggleBtn = document.getElementById('toggle-enabled');
const lblDec = document.getElementById('lbl-dec');
const lblFx = document.getElementById('lbl-fx');
const lblPlate = document.getElementById('lbl-plate');
const statusEl = document.getElementById('status');

let state = { ...DEFAULT_PRESET };

function render() {
  uidInput.value = state.targetUserId || '';
  lblDec.textContent = state.decoration ? state.decoration.name : 'None';
  lblFx.textContent = state.effect ? state.effect.name : 'None';
  lblPlate.textContent = state.nameplate ? state.nameplate.name : 'None';
  const on = state.enabled !== false;
  toggleBtn.textContent = on ? 'Active' : 'Paused';
  toggleBtn.classList.toggle('off', !on);
}

function showStatus(msg) {
  statusEl.textContent = msg;
  setTimeout(() => { statusEl.textContent = ''; }, 2400);
}

chrome.storage.local.get([STORAGE_KEY], (res) => {
  if (res && res[STORAGE_KEY]) state = res[STORAGE_KEY];
  render();
});

toggleBtn.addEventListener('click', () => {
  state.enabled = state.enabled === false;
  chrome.storage.local.set({ [STORAGE_KEY]: state }, () => {
    render();
    showStatus(state.enabled ? 'Cosmetics enabled on Discord Web' : 'Cosmetics paused');
  });
});

document.getElementById('btn-save').addEventListener('click', () => {
  const rawJson = jsonInput.value.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      state = { ...state, ...parsed };
      jsonInput.value = '';
    } catch {
      showStatus('Invalid JSON preset');
      return;
    }
  }
  state.targetUserId = uidInput.value.replace(/[^0-9]/g, '');
  chrome.storage.local.set({ [STORAGE_KEY]: state }, () => {
    render();
    showStatus('Updated live on discord.com');
  });
});

document.getElementById('btn-reset').addEventListener('click', () => {
  state = { ...DEFAULT_PRESET };
  chrome.storage.local.set({ [STORAGE_KEY]: state }, () => {
    render();
    showStatus('Restored default Studio preset');
  });
});
`;

  const readmeMd = `# OrbKit Web Cosmetics Extension

Client-side Manifest V3 Chrome Extension generated by **OrbKit Studio**.

## Install on Chrome / Brave / Edge
1. Extract this ZIP into a folder (e.g. \`orbkit-web-cosmetics\`).
2. Open \`chrome://extensions\` and enable **Developer mode**.
3. Click **Load unpacked** and pick the extracted folder.
4. Open \`https://discord.com\` — your selected Avatar Decoration, Profile Effect, and Nameplate will appear automatically on your profile (auto-detects your logged-in User ID if left empty).

## Note
All cosmetics are rendered strictly client-side in your browser with zero token access or Discord API spoofing. Friends can also see them if they install the extension and import the same preset JSON.
`;

  return [
    {
      path: 'manifest.json',
      language: 'json',
      description: 'Manifest V3 extension config targeting discord.com with zero token permissions.',
      content: manifestJson,
    },
    {
      path: 'cosmetics.js',
      language: 'javascript',
      description:
        'Client-side Discord Web decorator with auto self-ID detection, APNG preloading, multi-layer Profile Effects, and WebM Nameplates.',
      content: cosmeticsJs,
    },
    {
      path: 'popup.html',
      language: 'html',
      description: 'Extension popup UI to toggle cosmetics, override User ID, or paste updated OrbKit presets.',
      content: popupHtml,
    },
    {
      path: 'popup.css',
      language: 'css',
      description: 'Obsidian Darkroom stylesheet for the extension popup.',
      content: popupCss,
    },
    {
      path: 'popup.js',
      language: 'javascript',
      description: 'Live chrome.storage preset updater without needing to reinstall the extension.',
      content: popupJs,
    },
    {
      path: 'preset.json',
      language: 'json',
      description: 'Exportable OrbKit Studio preset JSON (shareable with friends).',
      content: presetJson,
    },
    {
      path: 'README.md',
      language: 'markdown',
      description: 'Installation and usage guide.',
      content: readmeMd,
    },
  ];
}

async function generateBadgeIconPng(size: number, accentHex: string): Promise<ArrayBuffer> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const r = size * 0.22;
    ctx.fillStyle = '#0B0C0E';
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, r);
    ctx.fill();

    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, accentHex);
    grad.addColorStop(0.55, '#5865F2');
    grad.addColorStop(1, '#EC4899');
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(2, size * 0.12);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#F4F5F7';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b || new Blob()), 'image/png')
  );
  return blob.arrayBuffer();
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadWebCosmeticsExtensionZip(input: VencordGeneratorInput): Promise<void> {
  const zip = new JSZip();
  const files = buildWebCosmeticsExtensionFiles(input);
  for (const f of files) {
    zip.file(f.path, f.content);
  }
  const icons = zip.folder('icons');
  if (icons) {
    const [i16, i48, i128] = await Promise.all([
      generateBadgeIconPng(16, '#22D3EE'),
      generateBadgeIconPng(48, '#22D3EE'),
      generateBadgeIconPng(128, '#22D3EE'),
    ]);
    icons.file('icon16.png', i16);
    icons.file('icon48.png', i48);
    icons.file('icon128.png', i128);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, 'orbkit-web-cosmetics-extension.zip');
}

export async function downloadVencordPluginZip(input: VencordGeneratorInput): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder('orbkitCosmetics');
  const pluginCode = generateVencordUserPlugin(input);
  const readme = `# OrbKitCosmetics — Vencord UserPlugin

## Install into Vencord (Web Extension & Desktop)
1. Clone Vencord:
   \`git clone https://github.com/Vendicated/Vencord && cd Vencord\`
2. Copy the \`orbkitCosmetics/\` folder into \`src/userplugins/orbkitCosmetics/\`.
3. Install dependencies:
   \`pnpm install --frozen-lockfile\`
4. Build Vencord Web Extension (Chrome / Edge / Brave / Firefox):
   \`pnpm buildWeb\`
   Then load \`dist/extension-chrome.zip\` (unpacked) in \`chrome://extensions\`.
   *(Or run \`pnpm build\` + \`pnpm inject\` for Vencord Desktop.)*
5. In Discord, open **Settings → Vencord → Plugins**, enable **OrbKitCosmetics**, and customize URLs or Target User ID anytime inside its settings.
`;

  if (folder) {
    folder.file('index.tsx', pluginCode);
    folder.file('README.md', readme);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, 'orbkit-vencord-userplugin.zip');
}
