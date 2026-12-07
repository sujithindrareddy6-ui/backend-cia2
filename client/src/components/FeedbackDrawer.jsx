import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Flag,
  History,
  MessageSquare,
  X,
} from 'lucide-react';
import {
  BROKEN_REASON_PRESETS,
  FEEDBACK_RATING_OPTIONS,
  STATUS_META,
  VERIFICATION_OUTCOMES,
  formatDateTime,
  formatExactDate,
  formatFeedbackRating,
  formatRelativeDate,
} from '../api/resourcesApi';

export default function FeedbackDrawer({
  resource,
  initialTab = 'feedback',
  onClose,
  onAddFeedback,
  onReportBroken,
  onRecordCheck,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  // Feedback form
  const [fbAuthor, setFbAuthor] = useState('');
  const [fbRating, setFbRating] = useState('helpful');
  const [fbComment, setFbComment] = useState('');
  const [fbError, setFbError] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);

  // Report broken form
  const [reportAuthor, setReportAuthor] = useState('');
  const [reportReason, setReportReason] = useState(BROKEN_REASON_PRESETS[0]);
  const [reportComment, setReportComment] = useState('');
  const [reportError, setReportError] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  // Record verification check form
  const [checkBy, setCheckBy] = useState('');
  const [checkOutcome, setCheckOutcome] = useState('verified');
  const [checkNote, setCheckNote] = useState('');
  const [checkError, setCheckError] = useState('');
  const [checkSubmitting, setCheckSubmitting] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab || 'feedback');
  }, [initialTab, resource?._id]);

  useEffect(() => {
    if (!resource) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resource, onClose]);

  if (!resource) return null;

  const statusInfo = STATUS_META[resource.status] || STATUS_META.needs_review;
  const feedbackList = resource.feedback || [];
  const historyList = resource.verificationHistory || [];

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setFbError('');
    setFbSubmitting(true);
    try {
      await onAddFeedback(resource._id, {
        authorName: fbAuthor.trim() || 'Anonymous Student',
        rating: fbRating,
        comment: fbComment.trim(),
      });
      setFbAuthor('');
      setFbComment('');
      setFbRating('helpful');
    } catch (err) {
      setFbError(err.message || 'Unable to submit feedback.');
    } finally {
      setFbSubmitting(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setReportError('');
    setReportSubmitting(true);
    try {
      await onReportBroken(resource._id, {
        authorName: reportAuthor.trim() || 'Anonymous Student',
        reason: reportReason,
        comment: reportComment.trim(),
      });
      setReportAuthor('');
      setReportComment('');
    } catch (err) {
      setReportError(err.message || 'Unable to report broken link.');
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleCheckSubmit = async (e) => {
    e.preventDefault();
    setCheckError('');
    setCheckSubmitting(true);
    try {
      await onRecordCheck(resource._id, {
        checkedBy: checkBy.trim() || 'Reviewer',
        outcome: checkOutcome,
        note: checkNote.trim(),
      });
      setCheckBy('');
      setCheckNote('');
      setCheckOutcome('verified');
    } catch (err) {
      setCheckError(err.message || 'Unable to record link check.');
    } finally {
      setCheckSubmitting(false);
    }
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-resource-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer-panel">
        <div className="drawer-header">
          <div className="drawer-header-top">
            <div className="resource-badges">
              <span className={`status-badge status-badge--${statusInfo.tone}`}>
                <span className="status-dot" aria-hidden="true" />
                {statusInfo.label}
              </span>
              <span
                className={`checked-badge ${
                  resource.isChecked ? 'checked-badge--yes' : 'checked-badge--no'
                }`}
              >
                <ClipboardCheck size={12} />
                {resource.isChecked ? `Checked (${resource.checkCount || 1})` : 'Unchecked'}
              </span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close drawer"
            >
              <X size={18} />
            </button>
          </div>

          <h2 id="drawer-resource-title" className="drawer-title">
            {resource.title}
          </h2>

          <div className="drawer-meta-row">
            <span className="drawer-course">
              {resource.courseCode} — {resource.courseName}
            </span>
            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="drawer-open-link"
            >
              <span>Open URL</span>
              <ExternalLink size={13} />
            </a>
          </div>

          <div className="drawer-verified-summary">
            <CalendarCheck2 size={15} />
            <span>
              Last verified:{' '}
              <strong>
                {resource.lastVerifiedAt ? formatExactDate(resource.lastVerifiedAt) : 'Never checked'}
              </strong>
              {resource.lastVerifiedAt && ` (${formatRelativeDate(resource.lastVerifiedAt)})`}
              {' · '}Relevance:{' '}
              <strong>
                {resource.relevanceScore > 0 ? `+${resource.relevanceScore}` : resource.relevanceScore}
              </strong>
              {' · '}Broken reports: <strong>{resource.brokenReportCount || 0}</strong>
            </span>
          </div>
        </div>

        <div className="drawer-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'feedback'}
            className={`drawer-tab ${activeTab === 'feedback' ? 'drawer-tab--active' : ''}`}
            onClick={() => setActiveTab('feedback')}
          >
            <MessageSquare size={15} />
            <span>Feedback</span>
            <span className="tab-count">{feedbackList.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            className={`drawer-tab ${activeTab === 'history' ? 'drawer-tab--active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            <History size={15} />
            <span>Check Log</span>
            <span className="tab-count">{historyList.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'report'}
            className={`drawer-tab ${activeTab === 'report' ? 'drawer-tab--active' : ''}`}
            onClick={() => setActiveTab('report')}
          >
            <Flag size={15} />
            <span>Report Broken</span>
            <span
              className={`tab-count ${resource.brokenReportCount > 0 ? 'tab-count--alert' : ''}`}
            >
              {resource.brokenReportCount || 0}
            </span>
          </button>
        </div>

        <div className="drawer-body">
          {/* TAB 1: FEEDBACK */}
          {activeTab === 'feedback' && (
            <div className="drawer-section">
              <form className="drawer-form" onSubmit={handleFeedbackSubmit} noValidate>
                <h3 className="drawer-subheading">Submit Course Feedback</h3>
                {fbError && (
                  <div className="form-alert" role="alert">
                    <AlertCircle size={15} />
                    <span>{fbError}</span>
                  </div>
                )}

                <div className="reason-grid" role="radiogroup" aria-label="Feedback rating">
                  {FEEDBACK_RATING_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className={`reason-card ${
                        fbRating === opt.value ? `reason-card--selected-${opt.tone}` : ''
                      }`}
                    >
                      <input
                        type="radio"
                        name="feedback-rating"
                        value={opt.value}
                        checked={fbRating === opt.value}
                        onChange={() => setFbRating(opt.value)}
                      />
                      <div>
                        <div className="reason-title">{opt.label}</div>
                        <div className="reason-hint">{opt.hint}</div>
                      </div>
                    </label>
                  ))}
                </div>

                <div className="form-field">
                  <label htmlFor="fb-author">Your Name (optional)</label>
                  <input
                    id="fb-author"
                    type="text"
                    value={fbAuthor}
                    onChange={(e) => setFbAuthor(e.target.value)}
                    placeholder="Anonymous Student"
                    maxLength={60}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="fb-comment">Comment (optional)</label>
                  <textarea
                    id="fb-comment"
                    rows={3}
                    value={fbComment}
                    onChange={(e) => setFbComment(e.target.value)}
                    placeholder="Share how relevant, accurate, or outdated this resource is for the course..."
                    maxLength={400}
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-full" disabled={fbSubmitting}>
                  {fbSubmitting ? 'Submitting feedback...' : 'Submit Feedback'}
                </button>
              </form>

              <div className="drawer-list">
                <h3 className="drawer-subheading">Student Feedback ({feedbackList.length})</h3>
                {feedbackList.length === 0 ? (
                  <p className="empty-inline">
                    No student feedback yet. Submit the first rating above.
                  </p>
                ) : (
                  feedbackList.map((entry) => {
                    const meta = formatFeedbackRating(entry.rating);
                    return (
                      <div key={entry._id} className="feedback-item">
                        <div className="feedback-item-top">
                          <span className={`rating-pill rating-pill--${meta.tone}`}>
                            {meta.label}
                          </span>
                          <span className="feedback-date">{formatDateTime(entry.createdAt)}</span>
                        </div>
                        <div className="feedback-author">{entry.authorName}</div>
                        {entry.comment && <p className="feedback-comment">{entry.comment}</p>}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: VERIFICATION HISTORY */}
          {activeTab === 'history' && (
            <div className="drawer-section">
              <form className="drawer-form" onSubmit={handleCheckSubmit} noValidate>
                <h3 className="drawer-subheading">Record Verification Check</h3>
                <p className="drawer-hint">
                  Choosing <strong>Verified Working</strong> updates the Last-Verified timestamp
                  immediately and sets status to Verified.
                </p>

                {checkError && (
                  <div className="form-alert" role="alert">
                    <AlertCircle size={15} />
                    <span>{checkError}</span>
                  </div>
                )}

                <div className="pill-radio-group" role="radiogroup" aria-label="Check outcome">
                  {VERIFICATION_OUTCOMES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`pill-radio pill-radio--${opt.tone} ${
                        checkOutcome === opt.value ? 'pill-radio--active' : ''
                      }`}
                      onClick={() => setCheckOutcome(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="form-field">
                  <label htmlFor="check-by">Checked By (optional)</label>
                  <input
                    id="check-by"
                    type="text"
                    value={checkBy}
                    onChange={(e) => setCheckBy(e.target.value)}
                    placeholder="Reviewer / TA Name"
                    maxLength={60}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="check-note">Note (optional)</label>
                  <textarea
                    id="check-note"
                    rows={2}
                    value={checkNote}
                    onChange={(e) => setCheckNote(e.target.value)}
                    placeholder="e.g., Tested PDF downloads and verified section alignment."
                    maxLength={240}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-full"
                  disabled={checkSubmitting}
                >
                  <CheckCircle2 size={15} />
                  <span>{checkSubmitting ? 'Recording check...' : 'Record Link Check'}</span>
                </button>
              </form>

              <div className="drawer-list">
                <h3 className="drawer-subheading">
                  Verification History (Last {historyList.length})
                </h3>
                {historyList.length === 0 ? (
                  <p className="empty-inline">
                    No checks recorded yet. Open the link and record the first check above.
                  </p>
                ) : (
                  <ol className="timeline-list">
                    {historyList.map((entry) => (
                      <li
                        key={entry._id}
                        className={`timeline-item timeline-item--${entry.outcome}`}
                      >
                        <div className="timeline-dot" aria-hidden="true" />
                        <div className="timeline-content">
                          <div className="timeline-top">
                            <span className={`outcome-pill outcome-pill--${entry.outcome}`}>
                              {entry.outcome === 'verified'
                                ? 'Verified'
                                : entry.outcome === 'outdated'
                                  ? 'Outdated'
                                  : 'Broken'}
                            </span>
                            <span className="timeline-date">{formatDateTime(entry.checkedAt)}</span>
                          </div>
                          <div className="timeline-checker">Checked by {entry.checkedBy}</div>
                          {entry.note && <p className="timeline-note">{entry.note}</p>}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: REPORT BROKEN LINK */}
          {activeTab === 'report' && (
            <div className="drawer-section">
              <form className="drawer-form" onSubmit={handleReportSubmit} noValidate>
                <h3 className="drawer-subheading">Report Broken Link</h3>
                <p className="drawer-hint">
                  Submitting a report immediately flags this resource as <strong>Broken</strong>,
                  increments the broken report counter, and logs the report in feedback &amp;
                  verification history.
                </p>

                {reportError && (
                  <div className="form-alert" role="alert">
                    <AlertCircle size={15} />
                    <span>{reportError}</span>
                  </div>
                )}

                <div className="form-field">
                  <label htmlFor="report-reason">Issue Reason</label>
                  <select
                    id="report-reason"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                  >
                    {BROKEN_REASON_PRESETS.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="report-author">Your Name (optional)</label>
                  <input
                    id="report-author"
                    type="text"
                    value={reportAuthor}
                    onChange={(e) => setReportAuthor(e.target.value)}
                    placeholder="Anonymous Student"
                    maxLength={60}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="report-comment">Additional Details (optional)</label>
                  <textarea
                    id="report-comment"
                    rows={3}
                    value={reportComment}
                    onChange={(e) => setReportComment(e.target.value)}
                    placeholder="Optional: HTTP status code, redirect issue, or working mirror URL..."
                    maxLength={400}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-danger btn-full"
                  disabled={reportSubmitting}
                >
                  <Flag size={15} />
                  <span>{reportSubmitting ? 'Reporting link...' : 'Submit Broken Link Report'}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
