import { useEffect, useState } from 'react';
import { CollectibleItem, EffectLayer } from '../types/collectible';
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

export function ProfileEffectPlayer({
  effect,
  replayNonce,
  className = 'pointer-events-none absolute inset-0 z-40 overflow-hidden',
}: ProfileEffectPlayerProps) {
  const [activeLayers, setActiveLayers] = useState<ActiveLayerInstance[]>([]);
  const [showLegacyIntro, setShowLegacyIntro] = useState(Boolean(effect.introUrl));

  const layers = effect.effectLayers;

  // Multi-layer Discord timeline sequencer (supports start, duration, loop, loopDelay, zIndex)
  useEffect(() => {
    if (!layers || layers.length === 0) {
      setActiveLayers([]);
      return;
    }

    const timers: number[] = [];
    const mounted = new Map<number, ActiveLayerInstance>();

    const syncState = () => {
      const sorted = Array.from(mounted.values()).sort(
        (a, b) => (a.layer.zIndex ?? 100) - (b.layer.zIndex ?? 100)
      );
      setActiveLayers(sorted);
    };

    layers.forEach((layer, idx) => {
      const startMs = Math.max(0, layer.start ?? 0);
      const durationMs = Math.max(500, layer.duration ?? 4000);
      const loopDelayMs = Math.max(0, layer.loopDelay ?? 0);
      let cycle = 0;

      const triggerLayer = () => {
        cycle += 1;
        mounted.set(idx, {
          layer,
          key: `${effect.id}-L${idx}-R${replayNonce}-C${cycle}`,
        });
        syncState();

        if (!layer.loop) {
          const hideTimer = window.setTimeout(() => {
            mounted.delete(idx);
            syncState();
          }, durationMs);
          timers.push(hideTimer);
        } else if (loopDelayMs > 0) {
          // Discord APNG loop layers with loopDelay re-trigger after duration + loopDelay
          const hideTimer = window.setTimeout(() => {
            mounted.delete(idx);
            syncState();
            const nextTimer = window.setTimeout(triggerLayer, loopDelayMs);
            timers.push(nextTimer);
          }, durationMs);
          timers.push(hideTimer);
        }
      };

      if (startMs === 0) {
        triggerLayer();
      } else {
        const startTimer = window.setTimeout(triggerLayer, startMs);
        timers.push(startTimer);
      }
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [effect.id, layers, replayNonce]);

  // Legacy 2-stage intro -> loop playback (built-in starter effects & simple intro/loop pairs)
  useEffect(() => {
    if (layers && layers.length > 0) return;
    if (!effect.introUrl) {
      setShowLegacyIntro(false);
      return;
    }
    setShowLegacyIntro(true);
    const timer = window.setTimeout(() => {
      setShowLegacyIntro(false);
    }, 1900);
    return () => window.clearTimeout(timer);
  }, [effect.id, effect.introUrl, layers, replayNonce]);

  if (layers && layers.length > 0) {
    return (
      <div className={className}>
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
