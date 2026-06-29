import { API_CONFIG } from '../../config/api.config';

// Build a usable image URL from whatever the API returns.
export function resolveStoreImageUrl(
  imageName: string | null | undefined,
  apiBaseUrl: string = API_CONFIG.baseUrl
): string | null {
  if (imageName == null) {
    return null;
  }
  const normalized = String(imageName).trim();
  if (!normalized) {
    return null;
  }
  if (normalized.startsWith('http://') || normalized.startsWith('https://') || normalized.startsWith('data:')) {
    return normalized;
  }
  const origin = apiBaseUrl.replace(/\/$/, '');
  if (normalized.startsWith('/uploads/')) {
    return `${origin}${normalized}`;
  }
  if (normalized.startsWith('uploads/')) {
    return `${origin}/${normalized}`;
  }
  if (normalized.startsWith('/')) {
    return `${origin}${normalized}`;
  }
  return `${origin}/uploads/${normalized}`;
}
