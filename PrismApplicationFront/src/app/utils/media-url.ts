import { environment } from '../../environments/environment';

/** Rewrites dev-only http://localhost:PORT (or 127.0.0.1) file URLs to the deployed API host. */
export function rewriteLocalAssetUrl(url: string | null | undefined): string | null {
  if (url == null) {
    return null;
  }
  const s = String(url).trim();
  if (!s) {
    return null;
  }
  const base = environment.apiBaseUrl.replace(/\/$/, '');
  return s
    .replace(/^http:\/\/localhost:\d+/i, base)
    .replace(/^http:\/\/127\.0\.0\.1:\d+/i, base);
}
