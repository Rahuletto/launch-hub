import { useEffect, useState, useRef } from 'react';
import { DEFAULT_PRODUCT_LOGO } from '../../../shared/types/api';

type ProxiedImageProps = {
  src: string;
  alt: string;
  className?: string;
};

export const ProxiedImage = ({ src, alt, className }: ProxiedImageProps) => {
  const [imageUrl, setImageUrl] = useState<string>(src || DEFAULT_PRODUCT_LOGO);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!src) {
      setImageUrl(DEFAULT_PRODUCT_LOGO);
      return;
    }

    if (src.startsWith('/') || src.startsWith('./')) {
      setImageUrl(src);
      return;
    }

    const fetchImage = async () => {
      try {
        const encodedUrl = encodeURIComponent(src);
        const response = await fetch(`/api/image-proxy?url=${encodedUrl}`);

        if (!response.ok) {
          console.error('Failed to fetch image:', response.status);
          setImageUrl(DEFAULT_PRODUCT_LOGO);
          return;
        }

        const data = await response.json();
        if (data.status === 'success' && data.url) {
          setImageUrl(data.url);
        } else {
          setImageUrl(DEFAULT_PRODUCT_LOGO);
        }
      } catch (error) {
        console.error('Error fetching proxied image:', error);
        setImageUrl(DEFAULT_PRODUCT_LOGO);
      }
    };

    void fetchImage();

    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [src]);

  return <img src={imageUrl} alt={alt} className={className} />;
};
