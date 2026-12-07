import { useEffect, useState } from 'react';
import { AlertCircle, Link2, X } from 'lucide-react';
import { RESOURCE_TYPES } from '../api/resourcesApi';

function validateFormLocally(values) {
  const errors = {};

  if (!values.title.trim() || values.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters.';
  } else if (values.title.trim().length > 140) {
    errors.title = 'Title cannot exceed 140 characters.';
  }

  try {
    const parsed = new URL(values.url.trim());
    const validProtocol = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    const validHost =
      parsed.hostname === 'localhost' ||
      (parsed.hostname.includes('.') &&
        !parsed.hostname.startsWith('.') &&
        !parsed.hostname.endsWith('.'));
    if (!validProtocol || !validHost) {
      errors.url = 'URL must be a valid http:// or https:// address.';
    }
  } catch {
    errors.url = 'Please enter a valid http:// or https:// URL.';
  }

  if (!values.courseCode.trim() || values.courseCode.trim().length < 2) {
    errors.courseCode = 'Course code must be at least 2 characters (e.g., CS-301).';
  } else if (values.courseCode.trim().length > 30) {
    errors.courseCode = 'Course code cannot exceed 30 characters.';
  }

  if (!values.courseName.trim() || values.courseName.trim().length < 2) {
    errors.courseName = 'Course name must be at least 2 characters.';
  } else if (values.courseName.trim().length > 100) {
    errors.courseName = 'Course name cannot exceed 100 characters.';
  }

  return errors;
}

export default function AddResourceModal({
  isOpen,
  editingResource,
  courses,
  onClose,
  onSubmit,
}) {
  const isEditMode = Boolean(editingResource);

  const [form, setForm] = useState({
    title: '',
    url: '',
    courseCode: '',
    courseName: '',
    resourceType: 'article',
    status: 'needs_review',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingResource) {
      setForm({
        title: editingResource.title || '',
        url: editingResource.url || '',
        courseCode: editingResource.courseCode || '',
        courseName: editingResource.courseName || '',
        resourceType: editingResource.resourceType || 'article',
        status: editingResource.status || 'needs_review',
      });
    } else {
      setForm({
        title: '',
        url: '',
        courseCode: '',
        courseName: '',
        resourceType: 'documentation',
        status: 'needs_review',
      });
    }
    setErrors({});
    setFormError('');
  }, [isOpen, editingResource]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'courseCode' && !prev.courseName.trim()) {
        const match = (courses || []).find(
          (c) => c.courseCode.toUpperCase() === value.trim().toUpperCase()
        );
        if (match) next.courseName = match.courseName;
      }
      return next;
    });

    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (formError) setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const localErrors = validateFormLocally(form);
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      setFormError('Please fix the highlighted validation errors.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      url: form.url.trim(),
      courseCode: form.courseCode.trim().toUpperCase(),
      courseName: form.courseName.trim(),
      resourceType: form.resourceType,
      status: form.status,
    };

    setSubmitting(true);
    setFormError('');
    try {
      await onSubmit(payload, editingResource);
      onClose();
    } catch (err) {
      if (err.details && typeof err.details === 'object') {
        setErrors(err.details);
      }
      setFormError(err.message || 'Unable to save study resource.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="modal-icon" aria-hidden="true">
              <Link2 size={18} />
            </span>
            <div>
              <h2 id="resource-modal-title">
                {isEditMode ? 'Edit Study Resource' : 'Add Study Resource'}
              </h2>
              <p className="modal-subtitle">
                {isEditMode
                  ? 'Update link metadata, course details, or status.'
                  : 'Add a course learning link to track verification status and student feedback.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="form-alert" role="alert">
              <AlertCircle size={16} />
              <span>{formError}</span>
            </div>
          )}

          <div className="form-field">
            <label htmlFor="res-title">
              Title <span className="required">*</span>
            </label>
            <input
              id="res-title"
              type="text"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g., Official React Docs — Synchronizing with Effects"
              maxLength={140}
              className={errors.title ? 'input-error' : ''}
              autoFocus
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="res-url">
              Resource URL <span className="required">*</span>
            </label>
            <input
              id="res-url"
              type="url"
              value={form.url}
              onChange={(e) => updateField('url', e.target.value)}
              placeholder="https://react.dev/learn/synchronizing-with-effects"
              className={`mono-input ${errors.url ? 'input-error' : ''}`}
            />
            {errors.url && <span className="field-error">{errors.url}</span>}
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="res-course-code">
                Course Code <span className="required">*</span>
              </label>
              <input
                id="res-course-code"
                type="text"
                list="course-code-options"
                value={form.courseCode}
                onChange={(e) => updateField('courseCode', e.target.value.toUpperCase())}
                placeholder="e.g., CS-301"
                maxLength={30}
                className={`mono-input ${errors.courseCode ? 'input-error' : ''}`}
              />
              <datalist id="course-code-options">
                {(courses || []).map((c) => (
                  <option key={c.courseCode} value={c.courseCode}>
                    {c.courseName}
                  </option>
                ))}
              </datalist>
              {errors.courseCode && <span className="field-error">{errors.courseCode}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="res-course-name">
                Course Name <span className="required">*</span>
              </label>
              <input
                id="res-course-name"
                type="text"
                value={form.courseName}
                onChange={(e) => updateField('courseName', e.target.value)}
                placeholder="e.g., Operating Systems"
                maxLength={100}
                className={errors.courseName ? 'input-error' : ''}
              />
              {errors.courseName && <span className="field-error">{errors.courseName}</span>}
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="res-type">
                Resource Type <span className="required">*</span>
              </label>
              <select
                id="res-type"
                value={form.resourceType}
                onChange={(e) => updateField('resourceType', e.target.value)}
                className={errors.resourceType ? 'input-error' : ''}
              >
                {RESOURCE_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
              {errors.resourceType && <span className="field-error">{errors.resourceType}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="res-status">Initial / Current Status</label>
              <select
                id="res-status"
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
                className={errors.status ? 'input-error' : ''}
              >
                <option value="needs_review">Needs Review (Unchecked)</option>
                <option value="verified">Verified</option>
                <option value="broken">Broken</option>
              </select>
              {errors.status && <span className="field-error">{errors.status}</span>}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? isEditMode
                  ? 'Saving changes...'
                  : 'Adding resource...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Add Resource'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
