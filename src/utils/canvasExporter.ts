import { CardTheme, CollectibleItem, StudioProfile } from '../types/collectible';

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawProceduralDecoration(
  ctx: CanvasRenderingContext2D,
  style: string,
  cx: number,
  cy: number,
  radius: number,
  t: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  if (style === 'nova-surge') {
    const grad = ctx.createLinearGradient(-radius, -radius, radius, radius);
    grad.addColorStop(0, '#38BDF8');
    grad.addColorStop(0.5, '#6366F1');
    grad.addColorStop(1, '#A855F7');
    ctx.shadowColor = '#6366F1';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = grad;
    ctx.lineWidth = radius * 0.085;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.03, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = radius * 0.03;
    ctx.setLineDash([radius * 0.4, radius * 0.25]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.11, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(0, -radius * 1.11, radius * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (style === 'arcane-frost') {
    ctx.shadowColor = '#22D3EE';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = radius * 0.09;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.03, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(t * 0.65);
    ctx.strokeStyle = '#CFFAFE';
    ctx.lineWidth = radius * 0.028;
    ctx.setLineDash([radius * 0.12, radius * 0.14]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (style === 'dark-roses') {
    ctx.strokeStyle = '#4C1D95';
    ctx.lineWidth = radius * 0.07;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.03, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(t * 0.25);
    const angles = [0.6, 2.1, 3.5, 4.9];
    for (const a of angles) {
      const rx = Math.cos(a) * radius * 1.04;
      const ry = Math.sin(a) * radius * 1.04;
      ctx.fillStyle = '#A855F7';
      ctx.beginPath();
      ctx.arc(rx, ry, radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#581C87';
      ctx.beginPath();
      ctx.arc(rx, ry, radius * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5D0FE';
      ctx.beginPath();
      ctx.arc(rx, ry, radius * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'sakura-spring') {
    ctx.strokeStyle = '#F9A8D4';
    ctx.lineWidth = radius * 0.055;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.03, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(t * 0.35);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.save();
      ctx.translate(Math.cos(a) * radius * 1.05, Math.sin(a) * radius * 1.05);
      for (let p = 0; p < 5; p++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.fillStyle = '#FBCFE8';
        ctx.beginPath();
        ctx.ellipse(0, radius * 0.09, radius * 0.055, radius * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (style === 'solar-eclipse') {
    const grad = ctx.createLinearGradient(-radius, radius, radius, -radius);
    grad.addColorStop(0, '#EA580C');
    grad.addColorStop(0.5, '#F59E0B');
    grad.addColorStop(1, '#FEF08A');
    ctx.shadowColor = '#F59E0B';
    ctx.shadowBlur = 20;
    ctx.strokeStyle = grad;
    ctx.lineWidth = radius * 0.09;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.04, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-t * 0.8);
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(radius * 1.1, 0, radius * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'ambient-ripples') {
    ctx.shadowColor = '#60A5FA';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = radius * 0.065;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.03, 0, Math.PI * 2);
    ctx.stroke();

    const wave1 = (t * 0.45) % 1;
    ctx.strokeStyle = `rgba(147, 197, 253, ${(1 - wave1) * 0.75})`;
    ctx.lineWidth = radius * 0.03;
    ctx.beginPath();
    ctx.arc(0, 0, radius * (1.03 + wave1 * 0.24), 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawProceduralEffect(
  ctx: CanvasRenderingContext2D,
  style: string,
  w: number,
  h: number,
  t: number
) {
  ctx.save();
  if (style === 'golden-ripples') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, 'rgba(245, 158, 11, 0.24)');
    grad.addColorStop(1, 'rgba(217, 119, 6, 0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 2; i++) {
      const p = (t * 0.35 + i * 0.5) % 1;
      ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - p) * 0.65})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.22, w * (0.18 + p * 0.7), h * (0.08 + p * 0.35), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (style === 'midnight-aurora') {
    const grad = ctx.createLinearGradient(0, 0, w, h * 0.6);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.26)');
    grad.addColorStop(0.5, 'rgba(99, 102, 241, 0.18)');
    grad.addColorStop(1, 'rgba(168, 85, 247, 0.04)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * 0.42 + Math.sin(t) * 24);
    ctx.quadraticCurveTo(w * 0.5, h * 0.3 + Math.cos(t * 1.2) * 30, 0, h * 0.45 + Math.sin(t * 0.8) * 20);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 12; i++) {
      const sx = ((i * 73) % (w - 40)) + 20;
      const sy = ((i * 97) % (h * 0.7)) + 20;
      const alpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.5 + i));
      ctx.fillStyle = `rgba(224, 242, 254, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'sakura-drift') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(244, 114, 182, 0.2)');
    grad.addColorStop(1, 'rgba(244, 114, 182, 0.02)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 14; i++) {
      const p = (t * 0.18 + i * 0.09) % 1;
      const px = ((i * 89) % w) + Math.sin(t * 2 + i) * 24;
      const py = p * (h + 40) - 20;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 1.5 + i);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 207, 232, 0.85)' : 'rgba(249, 168, 212, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (style === 'solar-flare') {
    const grad = ctx.createRadialGradient(w * 0.8, h * 0.1, 10, w * 0.8, h * 0.1, w * 0.85);
    grad.addColorStop(0, 'rgba(251, 146, 60, 0.36)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 14; i++) {
      const p = (t * 0.24 + i * 0.11) % 1;
      const px = ((i * 67) % (w - 24)) + 12 + Math.sin(t * 3 + i) * 10;
      const py = h - p * (h + 20);
      ctx.fillStyle = `rgba(253, 186, 116, ${Math.sin(p * Math.PI) * 0.9})`;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawAvatarCropped(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  cx: number,
  cy: number,
  radius: number,
  profile: StudioProfile
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = '#2B2D31';
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  if (img) {
    const aspect = img.naturalWidth / (img.naturalHeight || 1);
    let drawW = radius * 2;
    let drawH = radius * 2;
    if (aspect > 1) {
      drawW = drawH * aspect;
    } else {
      drawH = drawW / aspect;
    }
    drawW *= profile.avatarScale;
    drawH *= profile.avatarScale;
    const dx = cx - drawW / 2 + (profile.avatarOffsetX / 100) * radius;
    const dy = cy - drawH / 2 + (profile.avatarOffsetY / 100) * radius;
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }
  ctx.restore();
}

export interface CompositeRenderParams {
  profile: StudioProfile;
  decoration: CollectibleItem | null;
  effect: CollectibleItem | null;
  cardTheme: CardTheme;
  mode: 'avatar' | 'card';
}

async function createCompositeRenderer(params: CompositeRenderParams) {
  const { profile, decoration, effect, cardTheme, mode } = params;
  const width = mode === 'avatar' ? 512 : 680;
  const height = mode === 'avatar' ? 512 : 920;

  const [avatarImg, bannerImg, decImg, fxImg] = await Promise.all([
    loadImageSafe(profile.avatarUrl),
    mode === 'card' && profile.bannerUrl ? loadImageSafe(profile.bannerUrl) : Promise.resolve(null),
    decoration && !decoration.builtInStyle ? loadImageSafe(decoration.assetUrl) : Promise.resolve(null),
    effect && !effect.builtInStyle && effect.mediaType !== 'webm'
      ? loadImageSafe(effect.loopUrl || effect.assetUrl)
      : Promise.resolve(null),
  ]);

  const drawFrame = (ctx: CanvasRenderingContext2D, t: number) => {
    ctx.clearRect(0, 0, width, height);

    if (mode === 'avatar') {
      const cx = width / 2;
      const cy = height / 2;
      const r = 192;
      drawAvatarCropped(ctx, avatarImg, cx, cy, r, profile);

      if (decoration) {
        if (decoration.builtInStyle) {
          drawProceduralDecoration(ctx, decoration.builtInStyle, cx, cy, r, t);
        } else if (decImg) {
          const decSize = r * 2.42;
          ctx.drawImage(decImg, cx - decSize / 2, cy - decSize / 2, decSize, decSize);
        }
      }
      return;
    }

    // Full Discord Profile Card mode
    const isLight = cardTheme === 'light';
    const isNitro = cardTheme === 'nitro';
    const cardBg = isLight ? '#F2F3F5' : isNitro ? profile.nitroPrimary : '#111214';
    const panelBg = isLight ? '#FFFFFF' : isNitro ? 'rgba(0,0,0,0.34)' : '#1E1F22';
    const textMain = isLight ? '#060607' : '#F2F3F5';
    const textSub = isLight ? '#4E5058' : '#B5BAC1';

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, 32);
    ctx.clip();

    if (isNitro) {
      const ng = ctx.createLinearGradient(0, 0, 0, height);
      ng.addColorStop(0, profile.nitroPrimary);
      ng.addColorStop(1, profile.nitroAccent);
      ctx.fillStyle = ng;
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = cardBg;
      ctx.fillRect(0, 0, width, height);
    }

    // Banner
    const bannerH = 240;
    ctx.fillStyle = profile.bannerColor || '#1E2438';
    ctx.fillRect(0, 0, width, bannerH);
    if (bannerImg) {
      const bRatio = bannerImg.naturalWidth / (bannerImg.naturalHeight || 1);
      const targetRatio = width / bannerH;
      let bw = width;
      let bh = bannerH;
      if (bRatio > targetRatio) {
        bw = bh * bRatio;
      } else {
        bh = bw / bRatio;
      }
      ctx.drawImage(bannerImg, (width - bw) / 2, (bannerH - bh) / 2, bw, bh);
    }

    // Avatar cutout ring
    const avX = 128;
    const avY = bannerH;
    const avR = 82;
    ctx.fillStyle = isNitro ? profile.nitroPrimary : cardBg;
    ctx.beginPath();
    ctx.arc(avX, avY, avR + 14, 0, Math.PI * 2);
    ctx.fill();

    drawAvatarCropped(ctx, avatarImg, avX, avY, avR, profile);

    // Status dot
    const statusColors: Record<string, string> = {
      online: '#23A55A',
      idle: '#F0B232',
      dnd: '#F23F43',
      offline: '#80848E',
    };
    ctx.fillStyle = isNitro ? profile.nitroPrimary : cardBg;
    ctx.beginPath();
    ctx.arc(avX + 60, avY + 60, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = statusColors[profile.status] || '#23A55A';
    ctx.beginPath();
    ctx.arc(avX + 60, avY + 60, 14, 0, Math.PI * 2);
    ctx.fill();

    // Decoration
    if (decoration) {
      if (decoration.builtInStyle) {
        drawProceduralDecoration(ctx, decoration.builtInStyle, avX, avY, avR, t);
      } else if (decImg) {
        const decSize = avR * 2.42;
        ctx.drawImage(decImg, avX - decSize / 2, avY - decSize / 2, decSize, decSize);
      }
    }

    // Profile info body
    ctx.fillStyle = textMain;
    ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(profile.displayName || 'Discord User', 40, bannerH + 150);

    ctx.fillStyle = textSub;
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`@${profile.username || 'username'}`, 40, bannerH + 188);

    // Bio panel
    ctx.fillStyle = panelBg;
    ctx.beginPath();
    ctx.roundRect(36, bannerH + 224, width - 72, 260, 20);
    ctx.fill();

    ctx.fillStyle = textSub;
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ABOUT ME', 64, bannerH + 268);

    ctx.fillStyle = textMain;
    ctx.font = '400 23px "Plus Jakarta Sans", sans-serif';
    const words = (profile.bio || '').split(' ');
    let line = '';
    let y = bannerH + 310;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > width - 128) {
        ctx.fillText(line, 64, y);
        line = w;
        y += 34;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 64, y);

    // Profile Effect overlay
    if (effect) {
      if (effect.builtInStyle) {
        drawProceduralEffect(ctx, effect.builtInStyle, width, height, t);
      } else if (fxImg) {
        ctx.drawImage(fxImg, 0, 0, width, height);
      }
    }

    ctx.restore();
  };

  return { width, height, drawFrame };
}

export async function exportPngSnapshot(params: CompositeRenderParams): Promise<{ ok: boolean; error?: string }> {
  try {
    const { width, height, drawFrame } = await createCompositeRenderer(params);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { ok: false, error: 'Canvas context unavailable.' };

    drawFrame(ctx, 1.2);

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `orbkit-${params.mode}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Cross-origin asset prevented canvas readback. Upload the asset locally or use a CORS-enabled URL to snapshot.',
    };
  }
}

export async function recordWebmClip(
  params: CompositeRenderParams,
  durationSec: number,
  onProgress?: (pct: number) => void
): Promise<{ ok: boolean; error?: string }> {
  if (typeof MediaRecorder === 'undefined') {
    return { ok: false, error: 'MediaRecorder is not supported in this browser.' };
  }

  try {
    const { width, height, drawFrame } = await createCompositeRenderer(params);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { ok: false, error: 'Canvas context unavailable.' };

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : '';

    const stream = canvas.captureStream(30);
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
      };
    });

    recorder.start(100);
    const startMs = performance.now();
    const totalMs = durationSec * 1000;

    await new Promise<void>((resolve) => {
      const tick = (now: number) => {
        const elapsed = now - startMs;
        const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
        onProgress?.(pct);
        drawFrame(ctx, elapsed / 1000);
        if (elapsed < totalMs) {
          requestAnimationFrame(tick);
        } else {
          recorder.stop();
          resolve();
        }
      };
      requestAnimationFrame(tick);
    });

    const blob = await donePromise;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orbkit-${params.mode}-${durationSec}s.webm`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'WebM recording failed. Ensure any external asset allows cross-origin canvas access.',
    };
  }
}
