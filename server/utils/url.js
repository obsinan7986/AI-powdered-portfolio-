/**
 * Validates that a URL is empty, a safe relative path (/...),
 * or an http/https URL. Rejects javascript:, data:, vbscript:, etc.
 */
export function isSafeUrlOrPath(value) {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
