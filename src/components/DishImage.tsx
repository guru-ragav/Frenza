import { useState } from 'react';
import { Utensils } from 'lucide-react';

interface DishImageProps {
  src: string;
  alt: string;
  title: string;
  width?: number;
  height?: number;
  loading?: 'lazy' | 'eager';
  className?: string;
}

export function DishImage({
  src,
  alt,
  title,
  width = 1200,
  height = 900,
  loading = 'lazy',
  className = '',
}: DishImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1b1814] via-[#141210] to-[#0d0d0d] text-[#a89f91] p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Utensils className="h-7 w-7 text-[#d4a24c]/60" aria-hidden="true" />
        <span className="font-serif text-sm text-[#f5f0e8]/80 text-center">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
