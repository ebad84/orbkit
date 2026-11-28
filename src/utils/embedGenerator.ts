import { CollectibleItem, EmbedConfig } from '../types/collectible';

export interface EmbedPayload {
  decoration: CollectibleItem | null;
  effect: CollectibleItem | null;
  nameplate: CollectibleItem | null;
  config: EmbedConfig;
}

export function sanitizeElementId(raw: string): string {
  const cleaned = raw.trim().replace(/^#/, '').replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || 'my-profile-avatar';
}

export function generatePortableEmbedCode({
  decoration,
  effect,
  nameplate,
  config,
}: EmbedPayload): string {
  const targetId = sanitizeElementId(config.targetId);
  const decUrl = config.includeDecoration && decoration ? decoration.assetUrl : '';
  const fxLayers =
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
  const platePoster =
    config.includeNameplate && nameplate ? nameplate.staticUrl || nameplate.thumbnailUrl || '' : '';
  const plateIsWebm = Boolean(
    config.includeNameplate &&
      nameplate &&
      (nameplate.mediaType === 'webm' ||
        /\.webm(\?|$)/i.test(plateUrl) ||
        /\/video(\?|$)/i.test(plateUrl))
  );
  const scale = Number(config.decorationScale.toFixed(2));

  const runtimeConfig = JSON.stringify(
    {
      targetId,
      decorationUrl: decUrl,
      decorationScale: scale,
      effectLayers: fxLayers,
      effectTrigger: config.effectTrigger,
      nameplateUrl: plateUrl,
      nameplatePoster: platePoster,
      nameplateIsWebm: plateIsWebm,
    },
    null,
    2
  );

  const scriptBody = `(() => {
  const cfg = ${runtimeConfig};

  function isVideo(url) {
    return /\\.webm(\\?|$)/i.test(url) || /\\/video(\\?|$)/i.test(url);
  }

  function createMedia(url, forceVideo, poster) {
    if (forceVideo || isVideo(url)) {
      const v = document.createElement('video');
      v.src = url;
      if (poster) v.poster = poster;
      v.autoplay = true;
      v.loop = true;
      v.muted = true;
      v.playsInline = true;
      return v;
    }
    const img = document.createElement('img');
    img.src = url;
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    return img;
  }

  function mountOrbKit(target) {
    if (!target || target.dataset.orbkitMounted === '1') return;
    target.dataset.orbkitMounted = '1';

    const timers = [];
    const wrapper = document.createElement('span');
    wrapper.className = 'orbkit-embed-host';
    Object.assign(wrapper.style, {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      verticalAlign: 'middle',
      lineHeight: '0',
    });

    target.parentNode.insertBefore(wrapper, target);
    wrapper.appendChild(target);

    if (cfg.decorationUrl) {
      const dec = createMedia(cfg.decorationUrl, false, '');
      dec.setAttribute('aria-hidden', 'true');
      Object.assign(dec.style, {
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: Math.round(cfg.decorationScale * 100) + '%',
        height: Math.round(cfg.decorationScale * 100) + '%',
        maxWidth: 'none',
        transform: 'translate(-50%, -50%)',
        pointerEvents: 'none',
        zIndex: '2',
        objectFit: 'contain',
      });
      wrapper.appendChild(dec);
    }

    if (Array.isArray(cfg.effectLayers) && cfg.effectLayers.length) {
      const fxHost = document.createElement('span');
      Object.assign(fxHost.style, {
        position: 'absolute',
        inset: '-20%',
        width: '140%',
        height: '140%',
        maxWidth: 'none',
        pointerEvents: 'none',
        zIndex: '3',
        borderRadius: '16px',
        overflow: 'hidden',
        transition: 'opacity 200ms ease',
        opacity: cfg.effectTrigger === 'always' ? '1' : '0',
      });
      wrapper.appendChild(fxHost);

      const preloadLayer = (url) => new Promise((resolve) => {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.onload = () => (img.decode ? img.decode().then(() => resolve(true), () => resolve(true)) : resolve(true));
        img.onerror = () => resolve(false);
        img.src = url;
        if (img.complete && img.naturalWidth > 0) resolve(true);
      });

      const layerPreloads = cfg.effectLayers.map((l) => preloadLayer(l.src));
      let playToken = 0;

      const clearFxTimers = () => {
        playToken += 1;
        while (timers.length) clearTimeout(timers.pop());
        fxHost.innerHTML = '';
      };

      const playFx = () => {
        clearFxTimers();
        const token = playToken;
        const introEnd = cfg.effectLayers.reduce((m, l) => (!l.loop ? Math.max(m, Math.max(0, l.start || 0) + Math.max(500, l.duration || 4000)) : m), 0);
        const loopCount = cfg.effectLayers.filter((l) => l.loop).length;
        const normalized = cfg.effectLayers.map((layer, i) => {
          const rawStart = Math.max(0, layer.start || 0);
          return {
            layer,
            index: i,
            start: layer.loop && introEnd > 0 && rawStart > introEnd ? introEnd : rawStart,
            dur: Math.max(500, layer.duration || 4000),
            delay: !layer.loop ? 0 : loopCount <= 1 ? 0 : Math.min(Math.max(0, layer.loopDelay || 0), 1200),
          };
        });

        const firstGroup = normalized.filter((n) => n.start === 0);
        const waitInitial = firstGroup.length ? Promise.all(firstGroup.map((n) => layerPreloads[n.index])) : Promise.resolve([true]);

        waitInitial.then(() => {
          if (token !== playToken) return;
          normalized.forEach(({ layer, index, start, dur, delay }) => {
            const spawn = () => {
              if (token !== playToken) return;
              const el = createMedia(layer.src, false, '');
              Object.assign(el.style, {
                position: 'absolute',
                inset: '0',
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                zIndex: String(layer.zIndex || 100),
              });
              fxHost.appendChild(el);
              if (!layer.loop) {
                timers.push(setTimeout(() => el.remove(), dur));
              } else if (delay > 0) {
                timers.push(setTimeout(() => {
                  el.remove();
                  timers.push(setTimeout(spawn, delay));
                }, dur));
              }
            };
            if (start === 0) spawn();
            else timers.push(setTimeout(() => layerPreloads[index].then(spawn), start));
          });
        });
      };

      if (cfg.effectTrigger === 'always') {
        playFx();
      } else if (cfg.effectTrigger === 'hover') {
        wrapper.addEventListener('mouseenter', () => { fxHost.style.opacity = '1'; playFx(); });
        wrapper.addEventListener('mouseleave', () => { fxHost.style.opacity = '0'; clearFxTimers(); });
      } else if (cfg.effectTrigger === 'click') {
        wrapper.style.cursor = 'pointer';
        wrapper.addEventListener('click', () => {
          const active = fxHost.style.opacity === '1';
          if (active) { fxHost.style.opacity = '0'; clearFxTimers(); }
          else { fxHost.style.opacity = '1'; playFx(); }
        });
      }
    }

    if (cfg.nameplateUrl) {
      const plate = createMedia(cfg.nameplateUrl, cfg.nameplateIsWebm, cfg.nameplatePoster);
      Object.assign(plate.style, {
        position: 'absolute',
        inset: '-6px -14px',
        width: 'calc(100% + 28px)',
        height: 'calc(100% + 12px)',
        maxWidth: 'none',
        zIndex: '0',
        borderRadius: '10px',
        objectFit: 'cover',
        pointerEvents: 'none',
      });
      target.style.position = 'relative';
      target.style.zIndex = '1';
      wrapper.insertBefore(plate, target);
    }

    window.OrbKitEmbed = {
      targetId: cfg.targetId,
      destroy() {
        while (timers.length) clearTimeout(timers.pop());
        if (wrapper.parentNode) {
          wrapper.parentNode.insertBefore(target, wrapper);
          wrapper.remove();
        }
        delete target.dataset.orbkitMounted;
      },
    };
  }

  function init() {
    const el = document.getElementById(cfg.targetId);
    if (el) {
      mountOrbKit(el);
      return;
    }
    const observer = new MutationObserver(() => {
      const found = document.getElementById(cfg.targetId);
      if (found) {
        observer.disconnect();
        mountOrbKit(found);
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();`;

  if (config.format === 'html') {
    return `<!-- Place your target profile photo anywhere with id="${targetId}" -->
<img
  id="${targetId}"
  src="YOUR_AVATAR_IMAGE.jpg"
  alt="Profile Avatar"
  style="width: 96px; height: 96px; border-radius: 9999px; object-fit: cover;"
/>

<!-- OrbKit Portable Decorator Script -->
<script>
${scriptBody}
</script>`;
  }

  return `<script>
${scriptBody}
</script>`;
}
