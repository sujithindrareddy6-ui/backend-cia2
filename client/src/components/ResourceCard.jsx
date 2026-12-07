import { useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Flag,
  History,
  Pencil,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
  STATUS_META,
  VERIFICATION_OUTCOMES,
  extractHostname,
  formatExactDate,
  formatFeedbackRating,
  formatRelativeDate,
  formatResourceType,
} from '../api/resourcesApi';

export default function ResourceCard({
  resource,
  isBusy,
  onRecordCheck,
  onOpenDrawer,
  onEdit,
  onDelete,
}) {
  const [copied, setCopied] = useState(false);
  const [checkPanelOpen, setCheckPanelOpen] = useState(false);
  const [checkOutcome, setCheckOutcome] = useState('verified');
  const [checkedBy, setCheckedBy] = useState('');
  const [checkNote, setCheckNote] = useState('');
  const [submittingCheck, setSubmittingCheck] = useState(false);

  const statusInfo = STATUS_META[resource.status] || STATUS_META.needs_review;
  const hostname = extractHostname(resource.url);
  const latestFeedback =
    Array.isArray(resource.feedback) && resource.feedback.length > 0 ? resource.feedback[0] : null;
  const latestRatingMeta = latestFeedback ? formatFeedbackRating(latestFeedback.rating) : null;
  const relativeVerified = formatRelativeDate(resource.lastVerifiedAt);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(resource.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleSubmitQuickCheck = async (e) => {
    e.preventDefault();
    setSubmittingCheck(true);
    try {
      await onRecordCheck(resource._id, {
        outcome: checkOutcome,
        checkedBy: checkedBy.trim() || 'Reviewer',
        note: checkNote.trim(),
      });
      setCheckPanelOpen(false);
      setCheckNote('');
      setCheckedBy('');
      setCheckOutcome('verified');
    } catch {
      // Error toast is already surfaced by useResources
    } finally {
      setSubmittingCheck(false);
    }
  };

  const formattedRelevance =
    resource.relevanceScore > 0 ? `+${resource.relevanceScore}` : `${resource.relevanceScore ?? 0}`;

  return (
    <article className={`resource-card resource-card--${statusInfo.tone}`}>
      <div className="resource-card-header">
        <div className="resource-badges">
          <span className={`status-badge status-badge--${statusInfo.tone}`}>
            <span className="status-dot" aria-hidden="true" />
            {statusInfo.label}
          </span>

          <span
            className={`checked-badge ${
              resource.isChecked ? 'checked-badge--yes' : 'checked-badge--no'
            }`}
            title={
              resource.isChecked
                ? `${resource.checkCount} verification check${resource.checkCount === 1 ? '' : 's'} recorded`
                : 'No verification check has been recorded yet'
            }
          >
            <ClipboardCheck size={12} aria-hidden="true" />
            {resource.isChecked ? `Checked (${resource.checkCount || 1})` : 'Unchecked'}
          </span>

          <span className="type-badge">{formatResourceType(resource.resourceType)}</span>
        </div>

        <div className="card-icon-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEdit(resource)}
            title="Edit resource metadata"
            aria-label={`Edit ${resource.title}`}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--danger"
            onClick={() => onDelete(resource)}
            disabled={isBusy}
            title="Delete resource"
            aria-label={`Delete ${resource.title}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div className="course-badge-row">
        <span className="course-code-pill">{resource.courseCode}</span>
        <span className="course-name-label">{resource.courseName}</span>
      </div>

      <h2 className="resource-title">
        <a href={resource.url} target="_blank" rel="noopener noreferrer">
          {resource.title}
        </a>
      </h2>

      <div className="resource-url-bar">
        <a
          href={resource.url}
          target="_blank"
          rel="noopener noreferrer"
          className="resource-url-link"
          title={resource.url}
        >
          <ExternalLink size={13} aria-hidden="true" />
          <span className="resource-host">{hostname}</span>
          <span className="resource-url-path">{resource.url.replace(/^https?:\/\/[^/]+/, '')}</span>
        </a>
        <button
          type="button"
          className="copy-url-btn"
          onClick={handleCopyUrl}
          title="Copy URL"
          aria-label="Copy resource URL"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      {/* Differentiating Feature: Last-Verified Date Banner */}
      <div
        className={`verified-strip ${
          resource.lastVerifiedAt ? 'verified-strip--fresh' : 'verified-strip--never'
        }`}
      >
        <div className="verified-strip-main">
          <CalendarCheck2 size={15} aria-hidden="true" />
          <div>
            <span className="verified-label">Last verified: </span>
            <strong className="verified-date">
              {resource.lastVerifiedAt ? formatExactDate(resource.lastVerifiedAt) : 'Not yet verified'}
            </strong>
            {relativeVerified && <span className="verified-relative"> ({relativeVerified})</span>}
          </div>
        </div>
      </div>

      {/* Metrics Strip: Relevance Score, Broken Reports, Checks */}
      <div className="metrics-strip">
        <span
          className={`metric-chip ${
            resource.relevanceScore > 0
              ? 'metric-chip--positive'
              : resource.relevanceScore < 0
                ? 'metric-chip--negative'
                : ''
          }`}
          title="Computed from helpful (+1) vs irrelevant (-1) student feedback"
        >
          <ThumbsUp size={13} aria-hidden="true" />
          <span>
            Relevance: <strong>{formattedRelevance}</strong>
          </span>
        </span>

        <span
          className={`metric-chip ${
            resource.brokenReportCount > 0 ? 'metric-chip--danger' : ''
          }`}
          title="Total broken link reports recorded"
        >
          <AlertTriangle size={13} aria-hidden="true" />
          <span>
            Broken reports: <strong>{resource.brokenReportCount || 0}</strong>
          </span>
        </span>
      </div>

      {/* Latest Feedback Snippet */}
      {latestFeedback && (
        <div className="feedback-snippet">
          <div className="feedback-snippet-top">
            <span className={`rating-pill rating-pill--${latestRatingMeta.tone}`}>
              {latestRatingMeta.label}
            </span>
            <span className="snippet-author">{latestFeedback.authorName}</span>
            <span className="snippet-time">{formatRelativeDate(latestFeedback.createdAt)}</span>
          </div>
          {latestFeedback.comment && (
            <p className="snippet-comment">“{latestFeedback.comment}”</p>
          )}
        </div>
      )}

      {/* Inline Quick "Record Check" Form */}
      {checkPanelOpen && (
        <form className="inline-check-panel" onSubmit={handleSubmitQuickCheck}>
          <div className="inline-check-header">
            <strong>Record Link Check</strong>
            <button
              type="button"
              className="icon-btn icon-btn--xs"
              onClick={() => setCheckPanelOpen(false)}
              aria-label="Close check form"
            >
              <X size={14} />
            </button>
          </div>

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

          <div className="inline-check-inputs">
            <input
              type="text"
              value={checkedBy}
              onChange={(e) => setCheckedBy(e.target.value)}
              placeholder="Reviewer name (optional)"
              maxLength={60}
              aria-label="Reviewer name"
            />
            <input
              type="text"
              value={checkNote}
              onChange={(e) => setCheckNote(e.target.value)}
              placeholder="Optional note (e.g., loads cleanly, matches Week 4)"
              maxLength={240}
              aria-label="Verification note"
            />
          </div>

          <div className="inline-check-actions">
            <button
              type="button"
              className="btn-card"
              onClick={() => setCheckPanelOpen(false)}
              disabled={submittingCheck}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-card btn-card--verify"
              disabled={submittingCheck}
            >
              <CheckCircle2 size={14} />
              <span>{submittingCheck ? 'Saving...' : 'Save Check'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Card Footer Actions */}
      <div className="resource-card-footer">
        <div className="card-actions">
          <button
            type="button"
            className="btn-card btn-card--verify"
            onClick={() => setCheckPanelOpen((prev) => !prev)}
            disabled={isBusy}
          >
            <CheckCircle2 size={14} />
            <span>Record Check</span>
          </button>

          <button
            type="button"
            className="btn-card btn-card--report"
            onClick={() => onOpenDrawer(resource, 'report')}
            disabled={isBusy}
          >
            <Flag size={14} />
            <span>Report Broken</span>
          </button>

          <button
            type="button"
            className="btn-card btn-card--feedback"
            onClick={() => onOpenDrawer(resource, 'feedback')}
          >
            <History size={14} />
            <span>Feedback &amp; History ({resource.feedback?.length || 0})</span>
          </button>
        </div>
      </div>
    </article>
  );
}

