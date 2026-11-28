import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { MediaType } from '../types/collectible';

interface MediaAssetProps {
  src: string;
  fallbackSrc?: string;
  poster?: string;
  mediaType?: MediaType;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function isVideoUrl(src: string, mediaType?: MediaType): boolean {
  if (!src) return false;
  if (mediaType === 'webm') return true;
  const lower = src.toLowerCase();
  return (
    lower.endsWith('.webm') ||
    lower.includes('.webm?') ||
    /\/video(\?|$)/i.test(lower) ||
    lower.includes('bundle-fg-video') ||
    lower.startsWith('data:video/')
  );
}

export function MediaAsset({
  src,
  fallbackSrc,
  poster,
  mediaType = 'png',
  alt,
  className = '',
  fallbackLabel,
}: MediaAssetProps) {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'poster' | 'error'>('primary');

  useEffect(() => {
    setStage('primary');
  }, [src, fallbackSrc, poster]);

  const activeSrc =
    stage === 'primary'
      ? src
      : stage === 'fallback'
      ? fallbackSrc || ''
      : stage === 'poster'
      ? poster || ''
      : '';

  const handleError = () => {
    if (stage === 'primary' && fallbackSrc && fallbackSrc !== src) {
      setStage('fallback');
    } else if (stage !== 'poster' && poster && poster !== activeSrc) {
      setStage('poster');
    } else {
      setStage('error');
    }
  };

  if (!activeSrc || stage === 'error') {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1 bg-slate-100 dark:bg-[#1B1E24] text-slate-400 dark:text-[#6D7480] text-[11px] select-none ${className}`}
        aria-label={alt}
      >
        <ImageOff className="w-4 h-4 opacity-70" />
        {fallbackLabel && <span className="truncate max-w-[90%] px-1">{fallbackLabel}</span>}
      </div>
    );
  }

  const renderAsVideo = stage !== 'poster' && isVideoUrl(activeSrc, stage === 'primary' ? mediaType : undefined);

  if (renderAsVideo) {
    return (
      <video
        key={activeSrc}
        src={activeSrc}
        poster={poster}
        autoPlay
        loop
        muted
        playsInline
        onError={handleError}
        className={className}
        aria-label={alt}
      />
    );
  }

  return (
    <img
      key={activeSrc}
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
}
