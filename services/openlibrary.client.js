const BASE_URL = (process.env.EXTERNAL_API_BASE_URL || 'https://openlibrary.org').replace(/\/+$/, '');
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

export async function fetchBookByIsbn(isbn) {
  const normalized = String(isbn || '').replace(/[^0-9Xx]/g, '').trim();
  if (normalized.length < 10 || normalized.length > 13) {
    throw createHttpError(400, 'Invalid ISBN format');
  }

  const cacheKey = `isbn:${normalized}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  const url = `${BASE_URL}/isbn/${encodeURIComponent(normalized)}.json`;
  const headers = { Accept: 'application/json' };
  if (process.env.EXTERNAL_API_KEY) {
    headers.Authorization = `Bearer ${process.env.EXTERNAL_API_KEY}`;
  }

  let response;
  try {
    response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw createHttpError(504, 'External API timeout');
    }
    throw createHttpError(502, 'External API unreachable');
  }

  if (response.status === 404) {
    throw createHttpError(404, 'Book not found in external API');
  }
  if (!response.ok) {
    throw createHttpError(502, 'External API returned an error');
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw createHttpError(502, 'Invalid JSON from external API');
  }

  const pageCount = Number.isFinite(Number(payload.number_of_pages))
    ? Number(payload.number_of_pages)
    : null;
  const estimatedReadHours = pageCount ? Number((pageCount / 40).toFixed(1)) : null;

  const cleaned = {
    isbn: normalized,
    title: payload.title || null,
    publish_date: payload.publish_date || null,
    number_of_pages: pageCount,
    estimated_read_hours: estimatedReadHours,
    cover_url: `https://covers.openlibrary.org/b/isbn/${normalized}-M.jpg`,
    source: 'openlibrary',
  };

  cache.set(cacheKey, { fetchedAt: Date.now(), data: cleaned });
  return { ...cleaned, cached: false };
}