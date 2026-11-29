import { memo, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@/utils/cn';
import { thumbUrl } from '@/utils/image';

interface Props {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Grid tile image: loads a small optimized thumbnail lazily, fades in once decoded, falls back to the
 * original URL if the optimizer fails, and shows a placeholder instead of a broken image if both fail.
 */
export const GalleryImage = memo(function GalleryImage({ src, alt, className }: Props) {
  const thumb = thumbUrl(src);
  const [stage, setStage] = useState<'thumb' | 'original' | 'failed'>(thumb === src ? 'original' : 'thumb');
  const [loaded, setLoaded] = useState(false);

  if (stage === 'failed') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-surface-light text-text-secondary/40">
        <ImageOff className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={stage === 'thumb' ? thumb : src}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      onError={() => {
        setLoaded(false);
        setStage(s => (s === 'thumb' ? 'original' : 'failed'));
      }}
      className={cn('transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0', className)}
    />
  );
});
