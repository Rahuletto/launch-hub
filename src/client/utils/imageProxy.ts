import { DEFAULT_PRODUCT_LOGO } from '../../shared/types/api';

export const getProxiedImageUrl = (externalUrl: string | null | undefined): string => {
  if (!externalUrl) {
    return DEFAULT_PRODUCT_LOGO;
  }

  if (externalUrl.startsWith('/') || externalUrl.startsWith('./')) {
    return externalUrl;
  }

  const encodedUrl = encodeURIComponent(externalUrl);
  return `/api/image-proxy?url=${encodedUrl}`;
};
