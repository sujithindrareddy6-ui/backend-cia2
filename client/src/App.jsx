import { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, Plus, RefreshCw, RotateCcw, X } from 'lucide-react';
import { useResources } from './hooks/useResources';
import HeaderStats from './components/HeaderStats';
import FilterBar from './components/FilterBar';
import ResourceCard from './components/ResourceCard';
import AddResourceModal from './components/AddResourceModal';
import FeedbackDrawer from './components/FeedbackDrawer';
import ToastBanner from './components/ToastBanner';

export default function App() {
  const {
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
  } = useResources();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [drawerState, setDrawerState] = useState({
    resourceId: null,
    fallback: null,
    tab: 'feedback',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const activeDrawerResource = useMemo(() => {
    if (!drawerState.resourceId) return null;
    return (
      resources.find((item) => item._id === drawerState.resourceId) || drawerState.fallback || null
    );
  }, [drawerState, resources]);

  const openAddModal = () => {
    setEditingResource(null);
    setModalOpen(true);
  };

  const openEditModal = (resource) => {
    setEditingResource(resource);
    setModalOpen(true);
  };

  const openDrawer = (resource, tab = 'feedback') => {
    setDrawerState({ resourceId: resource._id, fallback: resource, tab });
  };

  const closeDrawer = () => {
    setDrawerState({ resourceId: null, fallback: null, tab: 'feedback' });
  };

  const handleSaveResource = async (payload, editing) => {
    if (editing) {
      const updated = await handleUpdateResource(editing._id, payload);
      if (drawerState.resourceId === updated._id) {
        setDrawerState((prev) => ({ ...prev, fallback: updated }));
      }
      return updated;
    }
    return handleCreateResource(payload);
  };

  const handleRecordCheck = async (id, payload) => {
    const updated = await handleVerifyResource(id, payload);
    if (drawerState.resourceId === updated._id) {
      setDrawerState((prev) => ({ ...prev, fallback: updated }));
    }
    return updated;
  };

  const handleDrawerReport = async (id, payload) => {
    const updated = await handleReportBroken(id, payload);
    setDrawerState((prev) => ({ ...prev, fallback: updated }));
    return updated;
  };

  const handleDrawerFeedback = async (id, payload) => {
    const updated = await handleAddFeedback(id, payload);
    setDrawerState((prev) => ({ ...prev, fallback: updated }));
    return updated;
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await handleDeleteResource(deleteTarget);
      if (drawerState.resourceId === deleteTarget._id) {
        closeDrawer();
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="app-shell">
      <HeaderStats
        summary={summary}
        courses={courses}
        filters={filters}
        loading={loading}
        onSelectStatFilter={(patch) => updateFilters(patch)}
        onOpenAddModal={openAddModal}
        onRefresh={refresh}
      />

      <main className="main-content">
        <div className="container">
          <FilterBar
            filters={filters}
            summary={summary}
            courses={courses}
            hasActiveFilters={hasActiveFilters}
            totalMatches={resources.length}
            onChangeFilters={updateFilters}
            onResetFilters={resetFilters}
          />

          {/* Dismissible Error Banner with Retry */}
          {error && (
            <section className="error-banner" role="alert">
              <div className="error-banner-left">
                <AlertTriangle size={20} aria-hidden="true" />
                <div>
                  <strong>Unable to load study links</strong>
                  <p>{error}</p>
                </div>
              </div>
              <div className="error-banner-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={refresh}>
                  <RefreshCw size={14} />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={clearError}
                  aria-label="Dismiss error banner"
                >
                  <X size={16} />
                </button>
              </div>
            </section>
          )}

          {/* Loading Skeletons */}
          {loading && (
            <section className="resource-grid" aria-label="Loading study resources">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="skeleton-card" aria-hidden="true">
                  <div className="skeleton-line skeleton-line--sm" />
                  <div className="skeleton-line skeleton-line--lg" />
                  <div className="skeleton-line skeleton-line--md" />
                  <div className="skeleton-box" />
                  <div className="skeleton-line skeleton-line--md" />
                </div>
              ))}
            </section>
          )}

          {/* Empty State */}
          {!loading && !error && resources.length === 0 && (
            <section className="state-card">
              <BookOpen size={30} />
              <h2>
                {hasActiveFilters
                  ? 'No study links match your filters'
                  : 'No learning resources yet'}
              </h2>
              <p>
                {hasActiveFilters
                  ? 'Try clearing your search query, switching courses, or resetting active status filters.'
                  : 'Add your first course study link to start tracking last-verified dates and student feedback.'}
              </p>
              <div className="state-actions">
                {hasActiveFilters && (
                  <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                    <RotateCcw size={15} />
                    <span>Reset Filters</span>
                  </button>
                )}
                <button type="button" className="btn btn-primary" onClick={openAddModal}>
                  <Plus size={15} />
                  <span>Add Resource</span>
                </button>
              </div>
            </section>
          )}

          {/* Resource Directory Grid */}
          {!loading && resources.length > 0 && (
            <section className="resource-grid" aria-label="Study resources directory">
              {resources.map((resource) => (
                <ResourceCard
                  key={resource._id}
                  resource={resource}
                  isBusy={actionLoadingId === resource._id}
                  onRecordCheck={handleRecordCheck}
                  onOpenDrawer={openDrawer}
                  onEdit={openEditModal}
                  onDelete={(res) => setDeleteTarget(res)}
                />
              ))}
            </section>
          )}
        </div>
      </main>

      <footer className="app-footer">
        <div className="container footer-inner">
          <span>
            <strong>LearningResource Checker</strong> — Course study link verification &amp; quality
            directory
          </span>
          <span>MERN Stack · Last-Verified Tracking · Broken Link Reporting</span>
        </div>
      </footer>

      <AddResourceModal
        isOpen={modalOpen}
        editingResource={editingResource}
        courses={courses}
        onClose={() => {
          setModalOpen(false);
          setEditingResource(null);
        }}
        onSubmit={handleSaveResource}
      />

      <FeedbackDrawer
        resource={activeDrawerResource}
        initialTab={drawerState.tab}
        onClose={closeDrawer}
        onAddFeedback={handleDrawerFeedback}
        onReportBroken={handleDrawerReport}
        onRecordCheck={handleRecordCheck}
      />

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeleteTarget(null);
          }}
        >
          <div className="modal-sheet modal-sheet--sm">
            <div className="confirm-body">
              <div className="confirm-icon">
                <AlertTriangle size={22} />
              </div>
              <h2 id="delete-modal-title">Delete study resource?</h2>
              <p>
                This will permanently remove <strong>{deleteTarget.title}</strong> (
                {deleteTarget.courseCode}) along with its verification history and student feedback.
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={deleting}
                onClick={confirmDelete}
              >
                {deleting ? 'Deleting...' : 'Delete Resource'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

