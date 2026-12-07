const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export const RESOURCE_TYPES = [
  { value: 'documentation', label: 'Documentation' },
  { value: 'article', label: 'Article' },
  { value: 'video', label: 'Video' },
  { value: 'course', label: 'Course' },
  { value: 'repo', label: 'Repository' },
  { value: 'other', label: 'Other' },
];

export const STATUS_META = {
  verified: {
    label: 'Verified',
    tone: 'verified',
  },
  needs_review: {
    label: 'Needs Review',
    tone: 'review',
  },
  broken: {
    label: 'Broken',
    tone: 'broken',
  },
};

export const FEEDBACK_RATING_OPTIONS = [
  {
    value: 'helpful',
    label: 'Helpful',
    tone: 'verified',
    hint: 'Accurate and useful for the course (+1 relevance)',
  },
  {
    value: 'outdated',
    label: 'Outdated',
    tone: 'review',
    hint: 'Older API or superseded material (flags for review)',
  },
  {
    value: 'irrelevant',
    label: 'Irrelevant',
    tone: 'neutral',
    hint: 'Off-topic for this course (-1 relevance)',
  },
  {
    value: 'broken_link',
    label: 'Broken Link',
    tone: 'broken',
    hint: '404, dead domain, or inaccessible (marks broken)',
  },
];

export const VERIFICATION_OUTCOMES = [
  { value: 'verified', label: 'Verified Working', tone: 'verified' },
  { value: 'outdated', label: 'Outdated', tone: 'review' },
  { value: 'broken', label: 'Broken', tone: 'broken' },
];

export const BROKEN_REASON_PRESETS = [
  '404 Not Found',
  'Dead Domain / Timeout',
  'Paywall or Login Wall',
  'Moved / Wrong Destination',
  'Other',
];

export class ApiError extends Error {
  constructor(message, status = 500, code = 'API_ERROR', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const { body, headers, ...rest } = options;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      'Unable to connect to the API server. Make sure the backend is running on port 5000.',
      0,
      'NETWORK_ERROR'
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok || payload?.success === false) {
    const errObj = payload?.error || {};
    const message =
      errObj.message || payload?.message || `Request failed with status ${response.status}.`;
    throw new ApiError(
      message,
      response.status,
      errObj.code || 'REQUEST_FAILED',
      errObj.details || null
    );
  }

  return payload;
}

export function fetchResources(params = {}, signal) {
  const qs = new URLSearchParams();
  if (params.search && params.search.trim()) qs.set('search', params.search.trim());
  if (params.course && params.course !== 'all') qs.set('course', params.course);
  if (params.status && params.status !== 'all') qs.set('status', params.status);
  if (params.checkedOnly) qs.set('checkedOnly', 'true');
  if (params.sort) qs.set('sort', params.sort);

  const query = qs.toString();
  return request(`/resources${query ? `?${query}` : ''}`, { method: 'GET', signal });
}

export function fetchResourceById(id, signal) {
  return request(`/resources/${id}`, { method: 'GET', signal });
}

export function createResource(payload) {
  return request('/resources', { method: 'POST', body: payload });
}

export function updateResource(id, payload) {
  return request(`/resources/${id}`, { method: 'PATCH', body: payload });
}

export function verifyResource(id, payload) {
  return request(`/resources/${id}/verify`, { method: 'POST', body: payload });
}

export function reportBrokenLink(id, payload) {
  return request(`/resources/${id}/report-broken`, { method: 'POST', body: payload });
}

export function addResourceFeedback(id, payload) {
  return request(`/resources/${id}/feedback`, { method: 'POST', body: payload });
}

export function deleteResource(id) {
  return request(`/resources/${id}`, { method: 'DELETE' });
}

export function formatResourceType(type) {
  const found = RESOURCE_TYPES.find((item) => item.value === type);
  return found ? found.label : type || 'Article';
}

export function formatFeedbackRating(rating) {
  const found = FEEDBACK_RATING_OPTIONS.find((item) => item.value === rating);
  return found || { value: rating, label: rating, tone: 'neutral' };
}

export function formatExactDate(isoString) {
  if (!isoString) return 'Never checked';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / (1000 * 60));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months === 1) return '1 month ago';
  if (months < 12) return `${months} months ago`;
  const years = Math.floor(months / 12);
  return years === 1 ? '1 year ago' : `${years} years ago`;
}

export function extractHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

