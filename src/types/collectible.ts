export type CollectibleType = 'decoration' | 'effect' | 'nameplate';

export type MediaType = 'apng' | 'webm' | 'png' | 'svg' | 'gif' | 'webp';

export interface EffectLayer {
  src: string;
  loop?: boolean;
  start?: number;
  duration?: number;
  loopDelay?: number;
  zIndex?: number;
  width?: number;
  height?: number;
}

export interface CollectibleItem {
  id: string;
  skuId?: string;
  type: CollectibleType;
  name: string;
  assetUrl: string;
  introUrl?: string;
  loopUrl?: string;
  staticUrl?: string;
  thumbnailUrl?: string;
  reducedMotionUrl?: string;
  fallbackUrl?: string;
  palette?: string;
  effectLayers?: EffectLayer[];
  mediaType: MediaType;
  sourceUser?: string;
  sourceContext?: string;
  capturedAt: string;
  isBuiltIn?: boolean;
  /** Optional procedural canvas key for smooth CORS-free built-in WebM recording */
  builtInStyle?: string;
  accentColor?: string;
}

export type CardTheme = 'dark' | 'light' | 'nitro';
export type StudioTheme = 'dark' | 'light';
export type UserStatus = 'online' | 'idle' | 'dnd' | 'offline';
export type StudioTab = 'studio' | 'catalog' | 'embed' | 'vencord' | 'extension';

export interface VencordConfig {
  discordUserId: string;
  discordUsername: string;
  includeDecoration: boolean;
  includeEffect: boolean;
  includeNameplate: boolean;
  applyToSelfInVencord: boolean;
  decorationScale: number;
}

export interface StudioProfile {
  avatarUrl: string;
  avatarScale: number;
  avatarOffsetX: number;
  avatarOffsetY: number;
  bannerUrl: string;
  bannerColor: string;
  displayName: string;
  username: string;
  bio: string;
  status: UserStatus;
  nitroPrimary: string;
  nitroAccent: string;
}

export type EffectTriggerMode = 'always' | 'hover' | 'click';
export type EmbedOutputFormat = 'script' | 'html';

export interface EmbedConfig {
  targetId: string;
  decorationScale: number;
  includeDecoration: boolean;
  includeEffect: boolean;
  includeNameplate: boolean;
  effectTrigger: EffectTriggerMode;
  format: EmbedOutputFormat;
}

export interface ImportResult {
  added: CollectibleItem[];
  skipped: number;
  errors: string[];
}
