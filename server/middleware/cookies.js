/**
 * Lightweight RFC-6265 cookie parser middleware.
 * Populates req.cookies without adding external dependencies.
 */
export function parseCookies(req, _res, next) {
  req.cookies = {};
  const header = req.headers?.cookie;
  if (!header || typeof header !== 'string') return next();

  const pairs = header.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const rawVal = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      req.cookies[key] = decodeURIComponent(rawVal);
    } catch {
      req.cookies[key] = rawVal;
    }
  }
  next();
}
