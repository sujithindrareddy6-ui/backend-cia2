import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

export default function HeaderStats({
  summary,
  courses,
  filters,
  loading,
  onSelectStatFilter,
  onOpenAddModal,
  onRefresh,
}) {
  const verifiedPct =
    summary.total > 0 ? Math.round((summary.verified / summary.total) * 100) : 0;

  const statCards = [
    {
      id: 'total',
      label: 'Total Resources',
      value: summary.total,
      subtext: `${courses.length} active course${courses.length === 1 ? '' : 's'}`,
      icon: BookOpenCheck,
      tone: 'neutral',
      active: filters.status === 'all' && !filters.checkedOnly,
      onClick: () => onSelectStatFilter({ status: 'all', checkedOnly: false }),
    },
    {
      id: 'verified',
      label: 'Verified Links',
      value: summary.verified,
      subtext: `${verifiedPct}% healthy & active`,
      icon: CheckCircle2,
      tone: 'verified',
      active: filters.status === 'verified' && !filters.checkedOnly,
      onClick: () => onSelectStatFilter({ status: 'verified', checkedOnly: false }),
    },
    {
      id: 'needs_review',
      label: 'Needs Review',
      value: summary.needsReview,
      subtext: 'Unchecked or flagged outdated',
      icon: Clock,
      tone: 'review',
      active: filters.status === 'needs_review' && !filters.checkedOnly,
      onClick: () => onSelectStatFilter({ status: 'needs_review', checkedOnly: false }),
    },
    {
      id: 'broken',
      label: 'Broken Links',
      value: summary.broken,
      subtext: 'Reported dead or unreachable',
      icon: AlertTriangle,
      tone: 'broken',
      active: filters.status === 'broken' && !filters.checkedOnly,
      onClick: () => onSelectStatFilter({ status: 'broken', checkedOnly: false }),
    },
    {
      id: 'checked',
      label: 'Checked vs Unchecked',
      value: `${summary.checked} / ${summary.unchecked}`,
      subtext: 'Click to toggle Checked Only',
      icon: ClipboardCheck,
      tone: 'info',
      active: filters.checkedOnly,
      onClick: () => onSelectStatFilter({ checkedOnly: !filters.checkedOnly }),
    },
  ];

  return (
    <header className="app-header">
      <div className="container">
        <div className="header-top">
          <div className="brand-block">
            <div className="brand-mark" aria-hidden="true">
              <ShieldCheck size={24} />
            </div>
            <div>
              <div className="brand-title-row">
                <h1 className="brand-title">LearningResource Checker</h1>
                <span className="brand-pill">Study Link Quality Tracker</span>
              </div>
              <p className="brand-subtitle">
                Track course study links, inspect last-verified dates, record link checks, report
                broken URLs, and gather student relevance feedback.
              </p>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onRefresh}
              disabled={loading}
              title="Refresh directory"
            >
              <RefreshCw size={16} className={loading ? 'spin' : ''} />
              <span>Refresh</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={onOpenAddModal}>
              <Plus size={17} />
              <span>Add Resource</span>
            </button>
          </div>
        </div>

        <section className="stats-grid" aria-label="Resource health summary">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                className={`stat-card stat-card--${card.tone} ${
                  card.active ? 'stat-card--active' : ''
                }`}
                onClick={card.onClick}
              >
                <div className="stat-card-top">
                  <span className="stat-label">{card.label}</span>
                  <span className={`stat-icon stat-icon--${card.tone}`} aria-hidden="true">
                    <Icon size={17} />
                  </span>
                </div>
                <div className="stat-value">{card.value}</div>
                <div className="stat-subtext">{card.subtext}</div>
              </button>
            );
          })}
        </section>
      </div>
    </header>
  );
}

