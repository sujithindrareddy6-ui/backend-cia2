import { ClipboardCheck, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';

export default function FilterBar({
  filters,
  summary,
  courses,
  hasActiveFilters,
  totalMatches,
  onChangeFilters,
  onResetFilters,
}) {
  const statusPills = [
    { value: 'all', label: 'All', count: summary.total },
    { value: 'verified', label: 'Verified', count: summary.verified },
    { value: 'needs_review', label: 'Needs Review', count: summary.needsReview },
    { value: 'broken', label: 'Broken', count: summary.broken },
  ];

  return (
    <section className="filter-panel" aria-label="Filter and sort study resources">
      <div className="filter-row-primary">
        <div className="search-input-wrap">
          <Search size={17} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="search-input"
            value={filters.search}
            onChange={(e) => onChangeFilters({ search: e.target.value })}
            placeholder="Search by title, URL, course code (e.g., CS-301), or course name..."
            aria-label="Search study links"
          />
          {filters.search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onChangeFilters({ search: '' })}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="filter-selects">
          <label className="select-group">
            <span className="sr-only">Filter by course</span>
            <select
              className="filter-select"
              value={filters.course}
              onChange={(e) => onChangeFilters({ course: e.target.value })}
              aria-label="Filter by course"
            >
              <option value="all">All Courses</option>
              {courses.map((course) => (
                <option key={course.courseCode} value={course.courseCode}>
                  {course.courseCode} — {course.courseName}
                </option>
              ))}
            </select>
          </label>

          <label className="select-group">
            <SlidersHorizontal size={15} className="select-prefix-icon" aria-hidden="true" />
            <span className="sr-only">Sort resources</span>
            <select
              className="filter-select filter-select--with-icon"
              value={filters.sort}
              onChange={(e) => onChangeFilters({ sort: e.target.value })}
              aria-label="Sort resources"
            >
              <option value="newest">Sort: Newest Added</option>
              <option value="lastVerified">Sort: Last Verified</option>
              <option value="mostReported">Sort: Most Reported</option>
              <option value="relevance">Sort: Highest Relevance</option>
            </select>
          </label>
        </div>
      </div>

      <div className="filter-row-secondary">
        <div className="status-pills" role="group" aria-label="Filter by status">
          {statusPills.map((pill) => (
            <button
              key={pill.value}
              type="button"
              className={`status-pill ${
                filters.status === pill.value ? 'status-pill--active' : ''
              }`}
              onClick={() => onChangeFilters({ status: pill.value })}
            >
              <span>{pill.label}</span>
              <span className="pill-count">{pill.count ?? 0}</span>
            </button>
          ))}

          <button
            type="button"
            className={`status-pill status-pill--checked ${
              filters.checkedOnly ? 'status-pill--active' : ''
            }`}
            onClick={() => onChangeFilters({ checkedOnly: !filters.checkedOnly })}
            aria-pressed={filters.checkedOnly}
          >
            <ClipboardCheck size={14} />
            <span>Checked Only</span>
            <span className="pill-count">{summary.checked ?? 0}</span>
          </button>
        </div>

        <div className="filter-meta">
          <span className="results-count">
            Showing <strong>{totalMatches}</strong> of <strong>{summary.total}</strong> link
            {summary.total === 1 ? '' : 's'}
          </span>
          {hasActiveFilters && (
            <button type="button" className="btn-link" onClick={onResetFilters}>
              <RotateCcw size={13} />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

