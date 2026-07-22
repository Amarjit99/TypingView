export interface ImageOptions {
  width: number;
  height: number;
  quality?: number;
  format?: 'webp' | 'avif';
}

export function getOptimizedImageUrl(url: string, width: number, height: number, quality = 75): string {
  if (!url || url.startsWith('data:')) return url;
  const params = new URLSearchParams();
  params.set('w', String(width));
  params.set('h', String(height));
  params.set('q', String(quality));
  params.set('fm', 'webp');
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}${params.toString()}`;
}

export function generateBlurPlaceholder(url: string): string {
  if (!url || url.startsWith('data:')) return url;
  const params = new URLSearchParams();
  params.set('w', '10');
  params.set('q', '20');
  params.set('blur', '1');
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}${params.toString()}`;
}

export interface ResponsiveSizes {
  sm: number;
  md: number;
  lg: number;
  xl: number;
  '2xl': number;
}

export function getResponsiveSizes(breakpoints?: Partial<ResponsiveSizes>): ResponsiveSizes {
  return {
    sm: breakpoints?.sm ?? 640,
    md: breakpoints?.md ?? 768,
    lg: breakpoints?.lg ?? 1024,
    xl: breakpoints?.xl ?? 1280,
    '2xl': breakpoints?.['2xl'] ?? 1536,
  };
}

export function getSrcSet(url: string, sizes: number[]): string {
  return sizes.map((size) => `${getOptimizedImageUrl(url, size, size)} ${size}w`).join(', ');
}
