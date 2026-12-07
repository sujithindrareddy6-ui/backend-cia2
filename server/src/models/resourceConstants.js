const RESOURCE_TYPES = ['documentation', 'article', 'video', 'course', 'repo', 'other'];
const RESOURCE_STATUSES = ['verified', 'needs_review', 'broken'];
const FEEDBACK_RATINGS = ['helpful', 'outdated', 'irrelevant', 'broken_link'];
const VERIFICATION_OUTCOMES = ['verified', 'broken', 'outdated'];
const MAX_VERIFICATION_HISTORY = 20;

/**
 * Normalize an HTTP/HTTPS URL for duplicate prevention.
 */
function normalizeResourceUrl(rawUrl) {
  const parsed = new URL(String(rawUrl).trim());
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('URL must use http:// or https:// protocol');
  }
  parsed.hostname = parsed.hostname.toLowerCase();
  parsed.hash = '';
  if (
    (parsed.protocol === 'http:' && parsed.port === '80') ||
    (parsed.protocol === 'https:' && parsed.port === '443')
  ) {
    parsed.port = '';
  }
  let normalized = parsed.toString();
  if (normalized.endsWith('/') && parsed.pathname !== '/') {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

module.exports = {
  RESOURCE_TYPES,
  RESOURCE_STATUSES,
  FEEDBACK_RATINGS,
  VERIFICATION_OUTCOMES,
  MAX_VERIFICATION_HISTORY,
  normalizeResourceUrl,
};
