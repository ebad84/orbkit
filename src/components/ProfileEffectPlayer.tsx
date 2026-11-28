import { useEffect, useState } from 'react';
import { CollectibleItem, EffectLayer } from '../types/collectible';
import { isImagePreloaded, preloadImageUrl } from '../utils/effectPreloader';
import { MediaAsset } from './MediaAsset';

interface ProfileEffectPlayerProps {
  effect: CollectibleItem;
  replayNonce: number;
  className?: string;
}

interface ActiveLayerInstance {
  layer: EffectLayer;
  key: string;
}

interface NormalizedLayer {
  layer: EffectLayer;
  index: number;
  effectiveStartMs: number;
  durationMs: number;
  effectiveLoopDelayMs: number;
}

function normalizeEffectTimeline(layers: EffectLayer[]): NormalizedLayer[] {
  // Identify when intro (non-looping) layers finish so looping layers don't sit behind a 3-8s dead gap
  const introLayers = layers.filter((l) => !l.loop);
  const introEndMs = introLayers.reduce((maxEnd, l) => {
    const start = Math.max(0, l.start ?? 0);
    const dur = Math.max(500, l.duration ?? 4000);
    return Math.max(maxEnd, start + dur);
  }, 0);

  const loopingLayersCount = layers.filter((l) => l.loop).length;
  const earliestStart = layers.reduce(
    (min, l) => Math.min(min, Math.max(0, l.start ?? 0)),
    Number.POSITIVE_INFINITY
  );
  const baseOffset = Number.isFinite(earliestStart) ? earliestStart : 0;

  return layers.map((layer, index) => {
    const rawStart = Math.max(0, (layer.start ?? 0) - baseOffset);
    const durationMs = Math.max(500, layer.duration ?? 4000);
    const rawLoopDelay = Math.max(0, layer.loopDelay ?? 0);

    // Clamp excessive dead gaps between intro completion and loop start
    let effectiveStartMs = rawStart;
    if (layer.loop && introEndMs > 0 && rawStart > introEndMs) {
      effectiveStartMs = introEndMs;
    }

    // Discord loop APNGs loop natively (numPlays=0). Unmounting them for 3-8s loopDelay
    // causes blank pauses. Keep primary loop continuous; cap secondary staggered overlay rest.
    const effectiveLoopDelayMs =
      !layer.loop
        ? 0
        : loopingLayersCount <= 1
        ? 0
        : Math.min(rawLoopDelay, 1200);

    return {
      layer,
      index,
      effectiveStartMs,
      durationMs,
      effectiveLoopDelayMs,
    };
  });
}

export function ProfileEffectPlayer({
  effect,
  replayNonce,
  className = 'pointer-events-none absolute inset-0 z-40 overflow-hidden',
}: ProfileEffectPlayerProps) {
  const [activeLayers, setActiveLayers] = useState<ActiveLayerInstance[]>([]);
  const [hasAnimatedReady, setHasAnimatedReady] = useState(false);
  const [showLegacyIntro, setShowLegacyIntro] = useState(Boolean(effect.introUrl));

  const layers = effect.effectLayers;
  const previewFallbackSrc =
    effect.staticUrl || effect.reducedMotionUrl || effect.thumbnailUrl || '';

  // Preload all layers in parallel, wait for initial layer decode, then run synchronized timeline
  useEffect(() => {
    if (!layers || layers.length === 0) {
      setActiveLayers([]);
      setHasAnimatedReady(false);
      return;
    }

    let cancelled = false;
    const timers: number[] = [];
    const mounted = new Map<number, ActiveLayerInstance>();
    const normalized = normalizeEffectTimeline(layers);

    const syncState = () => {
      if (cancelled) return;
      const sorted = Array.from(mounted.values()).sort(
        (a, b) => (a.layer.zIndex ?? 100) - (b.layer.zIndex ?? 100)
      );
      setActiveLayers(sorted);
      if (sorted.length > 0) {
        setHasAnimatedReady(true);
      }
    };

    // Start downloading ALL layers in parallel immediately (never wait until start: 8000ms)
    const preloadMap = new Map<number, Promise<boolean>>();
    normalized.forEach((item) => {
      preloadMap.set(item.index, preloadImageUrl(item.layer.src));
    });

    const initialLayers = normalized.filter((item) => item.effectiveStartMs === 0);
    const allInitialReadyNow =
      initialLayers.length > 0 &&
      initialLayers.every((item) => isImagePreloaded(item.layer.src));

    if (!allInitialReadyNow) {
      setActiveLayers([]);
      setHasAnimatedReady(false);
    }

    const startTimeline = (initialOk: boolean) => {
      if (cancelled) return;

      // If intro failed to load, promote loop layers to start immediately at t=0
      const promoteDelayedToZero = !initialOk && initialLayers.length > 0;

      normalized.forEach((item) => {
        const { layer, index, durationMs, effectiveLoopDelayMs } = item;
        const startMs =
          promoteDelayedToZero && item.effectiveStartMs > 0 ? 0 : item.effectiveStartMs;
        let cycle = 0;

        const triggerLayer = () => {
          if (cancelled) return;
          cycle += 1;
          mounted.set(index, {
            layer,
            key: `${effect.id}-L${index}-R${replayNonce}-C${cycle}`,
          });
          syncState();

          if (!layer.loop) {
            const hideTimer = window.setTimeout(() => {
              mounted.delete(index);
              syncState();
            }, durationMs);
            timers.push(hideTimer);
          } else if (effectiveLoopDelayMs > 0) {
            const hideTimer = window.setTimeout(() => {
              mounted.delete(index);
              syncState();
              const nextTimer = window.setTimeout(triggerLayer, effectiveLoopDelayMs);
              timers.push(nextTimer);
            }, durationMs);
            timers.push(hideTimer);
          }
        };

        if (startMs === 0) {
          if (!promoteDelayedToZero || item.effectiveStartMs > 0) {
            triggerLayer();
          }
        } else {
          const startTimer = window.setTimeout(() => {
            const layerReady = preloadMap.get(index);
            if (!layerReady || isImagePreloaded(layer.src)) {
              triggerLayer();
            } else {
              layerReady.then(() => triggerLayer());
            }
          }, startMs);
          timers.push(startTimer);
        }
      });
    };

    if (allInitialReadyNow) {
      startTimeline(true);
    } else if (initialLayers.length > 0) {
      Promise.all(initialLayers.map((item) => preloadMap.get(item.index)!)).then((results) => {
        startTimeline(results.some(Boolean));
      });
    } else {
      startTimeline(true);
    }

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [effect.id, layers, replayNonce]);

  // Legacy 2-stage intro -> loop playback (built-in starter effects & simple intro/loop pairs)
  useEffect(() => {
    if (layers && layers.length > 0) return;

    let cancelled = false;
    let timer: number | undefined;

    if (effect.loopUrl) void preloadImageUrl(effect.loopUrl);
    if (effect.assetUrl) void preloadImageUrl(effect.assetUrl);

    if (!effect.introUrl) {
      setShowLegacyIntro(false);
      return;
    }

    setShowLegacyIntro(true);
    preloadImageUrl(effect.introUrl).then(() => {
      if (cancelled) return;
      timer = window.setTimeout(() => {
        setShowLegacyIntro(false);
      }, 1900);
    });

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [effect.id, effect.introUrl, effect.loopUrl, effect.assetUrl, layers, replayNonce]);

  if (layers && layers.length > 0) {
    return (
      <div className={className}>
        {/* Instant lightweight preview while multi-MB APNG layers finish downloading */}
        {previewFallbackSrc && !hasAnimatedReady && (
          <div style={{ zIndex: 1 }} className="absolute inset-0 w-full h-full opacity-85 transition-opacity duration-200">
            <MediaAsset
              src={previewFallbackSrc}
              mediaType="png"
              alt={effect.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        {activeLayers.map(({ layer, key }) => (
          <div
            key={key}
            style={{ zIndex: layer.zIndex ?? 100 }}
            className="absolute inset-0 w-full h-full"
          >
            <MediaAsset
              src={layer.src}
              fallbackSrc={effect.staticUrl || effect.reducedMotionUrl}
              mediaType={effect.mediaType}
              alt={effect.name}
              className="w-full h-full object-cover"
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div key={`${effect.id}-${replayNonce}`} className={className}>
      {(effect.loopUrl || effect.assetUrl) && (
        <MediaAsset
          src={effect.loopUrl || effect.assetUrl}
          fallbackSrc={effect.staticUrl || effect.reducedMotionUrl}
          mediaType={effect.mediaType}
          alt={`${effect.name} loop`}
          className="w-full h-full object-cover"
        />
      )}
      {showLegacyIntro && effect.introUrl && (
        <MediaAsset
          src={effect.introUrl}
          mediaType={effect.mediaType}
          alt={`${effect.name} intro`}
          className="absolute inset-0 w-full h-full object-cover animate-fx-intro"
        />
      )}
    </div>
  );
}
