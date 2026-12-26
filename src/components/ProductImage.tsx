import { useEffect, useState } from 'react';
import { Gift } from 'lucide-react';

interface ProductImageProps {
  src?: string;
  alt: string;
  className?: string;
  focus?: string;
}

export function ProductImage({ src, alt, className = '', focus = '50% 50%' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0D2E21] via-[#113829] to-[#09241A] text-[#F2CA68] p-6 text-center ${className}`}
      >
        <Gift className="w-8 h-8 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="font-display text-sm text-[#F2CA68]/85 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{ objectPosition: focus }}
      className={`object-cover ${className}`}
      loading="lazy"
    />
  );
}
