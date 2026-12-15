/**
 * Resolves relative API media paths (e.g. /api/media/:id) against VITE_API_URL
 * so uploaded images work in both local dev and split Vercel/Render production.
 */
export function resolveMediaUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;

  if (path.startsWith('/api/')) {
    const apiBase = import.meta.env.VITE_API_URL || '/api';
    if (apiBase.startsWith('http://') || apiBase.startsWith('https://')) {
      const origin = apiBase.replace(/\/api\/?$/, '');
      return `${origin}${path}`;
    }
  }

  return path;
}
