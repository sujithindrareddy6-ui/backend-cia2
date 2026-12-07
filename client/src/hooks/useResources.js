import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addResourceFeedback,
  createResource,
  deleteResource,
  fetchResources,
  reportBrokenLink,
  updateResource,
  verifyResource,
} from '../api/resourcesApi';

const DEFAULT_FILTERS = {
  search: '',
  course: 'all',
  status: 'all',
  checkedOnly: false,
  sort: 'newest',
};

const DEFAULT_SUMMARY = {
  total: 0,
  verified: 0,
  broken: 0,
  needsReview: 0,
  checked: 0,
  unchecked: 0,
};

export function useResources() {
  const [resources, setResources] = useState([]);
  const [summary, setSummary] = useState(DEFAULT_SUMMARY);
  const [courses, setCourses] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [toasts, setToasts] = useState([]);
  const toastCounter = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (type, title, message = '') => {
      toastCounter.current += 1;
      const id = toastCounter.current;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const loadResources = useCallback(
    async (signal) => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetchResources(
          {
            search: debouncedSearch,
            course: filters.course,
            status: filters.status,
            checkedOnly: filters.checkedOnly,
            sort: filters.sort,
          },
          signal
        );
        setResources(res.data || []);
        if (res.summary) setSummary(res.summary);
        if (Array.isArray(res.courses)) setCourses(res.courses);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load study resources.');
        }
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, filters.course, filters.status, filters.checkedOnly, filters.sort]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadResources(controller.signal);
    return () => controller.abort();
  }, [loadResources]);

  const refresh = useCallback(async () => {
    await loadResources();
  }, [loadResources]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const updateFilters = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const handleCreateResource = useCallback(
    async (payload) => {
      const res = await createResource(payload);
      await loadResources();
      pushToast('success', 'Resource added', `"${res.data.title}" was added to ${res.data.courseCode}.`);
      return res.data;
    },
    [loadResources, pushToast]
  );

  const handleUpdateResource = useCallback(
    async (id, payload) => {
      const res = await updateResource(id, payload);
      await loadResources();
      pushToast('success', 'Resource updated', `Saved changes to "${res.data.title}".`);
      return res.data;
    },
    [loadResources, pushToast]
  );

  const handleVerifyResource = useCallback(
    async (id, payload) => {
      setActionLoadingId(id);
      try {
        const res = await verifyResource(id, payload);
        await loadResources();
        const msg =
          payload.outcome === 'verified'
            ? `Last-verified timestamp updated for "${res.data.title}".`
            : `Recorded "${payload.outcome}" check for "${res.data.title}".`;
        pushToast('success', 'Link check recorded', msg);
        return res.data;
      } catch (err) {
        pushToast('error', 'Check failed', err.message);
        throw err;
      } finally {
        setActionLoadingId(null);
      }
    },
    [loadResources, pushToast]
  );

  const handleReportBroken = useCallback(
    async (id, payload) => {
      setActionLoadingId(id);
      try {
        const res = await reportBrokenLink(id, payload);
        await loadResources();
        pushToast(
          'info',
          'Broken link reported',
          `"${res.data.title}" is now marked Broken (${res.data.brokenReportCount} total reports).`
        );
        return res.data;
      } catch (err) {
        pushToast('error', 'Report failed', err.message);
        throw err;
      } finally {
        setActionLoadingId(null);
      }
    },
    [loadResources, pushToast]
  );

  const handleAddFeedback = useCallback(
    async (id, payload) => {
      const res = await addResourceFeedback(id, payload);
      await loadResources();
      pushToast('success', 'Feedback submitted', `Added "${payload.rating.replace('_', ' ')}" feedback.`);
      return res.data;
    },
    [loadResources, pushToast]
  );

  const handleDeleteResource = useCallback(
    async (resource) => {
      setActionLoadingId(resource._id);
      try {
        await deleteResource(resource._id);
        await loadResources();
        pushToast('info', 'Resource deleted', `Removed "${resource.title}" from the directory.`);
      } catch (err) {
        pushToast('error', 'Delete failed', err.message);
        throw err;
      } finally {
        setActionLoadingId(null);
      }
    },
    [loadResources, pushToast]
  );

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.course !== 'all' ||
    filters.status !== 'all' ||
    filters.checkedOnly ||
    filters.sort !== 'newest';

  return {
    resources,
    summary,
    courses,
    filters,
    loading,
    error,
    actionLoadingId,
    toasts,
    hasActiveFilters,
    updateFilters,
    resetFilters,
    refresh,
    clearError,
    dismissToast,
    handleCreateResource,
    handleUpdateResource,
    handleVerifyResource,
    handleReportBroken,
    handleAddFeedback,
    handleDeleteResource,
  };
}

