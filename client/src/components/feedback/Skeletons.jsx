export function SkeletonBlock({ className = '' }) {
  return <span className={`skeleton ${className}`} aria-hidden="true" />
}

export function TableSkeleton({ columns, rows = 5, className = '', tableClassName = '', label = 'records' }) {
  return (
    <div className={`table-scroll table-skeleton ${className}`} role="status" aria-busy="true">
      <span className="sr-only">Loading {label}</span>
      <table className={`students-table ${tableClassName}`} aria-hidden="true">
        <thead>
          <tr>{columns.map((column, index) => <th key={`${column}-${index}`}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, row) => (
            <tr key={row}>
              {columns.map((column, index) => (
                <td key={`${column}-${index}`}>
                  <SkeletonBlock className={`skeleton-table-cell skeleton-table-cell-${index + 1}`} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function RecentStudentsSkeleton({ rows = 3 }) {
  return (
    <div className="recent-list recent-list-skeleton" role="status" aria-busy="true">
      <span className="sr-only">Loading recent students</span>
      {Array.from({ length: rows }, (_, index) => (
        <div className="recent-row" key={index} aria-hidden="true">
          <SkeletonBlock className="skeleton-avatar" />
          <div className="recent-student-copy">
            <SkeletonBlock className="skeleton-student-name" />
            <SkeletonBlock className="skeleton-student-meta" />
          </div>
          <SkeletonBlock className="skeleton-status" />
        </div>
      ))}
    </div>
  )
}

export function StudentFormSkeleton() {
  return (
    <div className="content-card student-form student-form-skeleton" role="status" aria-busy="true">
      <span className="sr-only">Loading student form</span>
      <div className="form-section-heading" aria-hidden="true">
        <SkeletonBlock className="skeleton-form-title" />
        <SkeletonBlock className="skeleton-form-description" />
      </div>
      <div className="form-grid" aria-hidden="true">
        {Array.from({ length: 10 }, (_, index) => (
          <div className={`skeleton-form-field${index === 5 ? ' form-field-full' : ''}`} key={index}>
            <SkeletonBlock className="skeleton-form-label" />
            <SkeletonBlock className="skeleton-form-control" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function StudentDetailsSkeleton() {
  return (
    <div className="student-details-skeleton" role="status" aria-busy="true">
      <span className="sr-only">Loading student profile</span>
      <section className="content-card profile-card" aria-hidden="true">
        <div className="profile-hero">
          <SkeletonBlock className="skeleton-profile-avatar" />
          <div className="profile-hero-copy">
            <SkeletonBlock className="skeleton-profile-id" />
            <SkeletonBlock className="skeleton-profile-name" />
            <SkeletonBlock className="skeleton-profile-course" />
          </div>
          <SkeletonBlock className="skeleton-status" />
        </div>
        <div className="contact-grid">
          {Array.from({ length: 2 }, (_, index) => (
            <div className="contact-item skeleton-contact" key={index}>
              <SkeletonBlock className="skeleton-contact-icon" />
              <div>
                <SkeletonBlock className="skeleton-contact-label" />
                <SkeletonBlock className="skeleton-contact-value" />
              </div>
            </div>
          ))}
        </div>
      </section>
      <div className="profile-sections" aria-hidden="true">
        {Array.from({ length: 3 }, (_, section) => (
          <section className="content-card info-section skeleton-info-section" key={section}>
            <SkeletonBlock className="skeleton-info-title" />
            {Array.from({ length: 3 }, (_, row) => (
              <div className="info-row" key={row}>
                <SkeletonBlock className="skeleton-info-label" />
                <SkeletonBlock className="skeleton-info-value" />
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}

export function CatalogListSkeleton({ rows = 3, label = 'catalog items' }) {
  return (
    <div className="catalog-list-skeleton-wrap" role="status" aria-busy="true">
      <span className="sr-only">Loading {label}</span>
      <ul className="catalog-list catalog-list-skeleton" aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => (
          <li className="catalog-row" key={index}>
            <SkeletonBlock className="skeleton-catalog-icon" />
            <div className="catalog-row-copy">
              <SkeletonBlock className="skeleton-catalog-name" />
              <SkeletonBlock className="skeleton-catalog-date" />
            </div>
            <SkeletonBlock className="skeleton-catalog-action" />
            <SkeletonBlock className="skeleton-catalog-action" />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function AdminListSkeleton({ rows = 3 }) {
  return (
    <div className="admin-list-skeleton-wrap" role="status" aria-busy="true">
      <span className="sr-only">Loading administrator accounts</span>
      <ul className="admin-list admin-list-skeleton" aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => (
          <li className="admin-list-row" key={index}>
            <div>
              <SkeletonBlock className="skeleton-admin-name" />
              <SkeletonBlock className="skeleton-admin-email" />
            </div>
            <SkeletonBlock className="skeleton-catalog-action" />
          </li>
        ))}
      </ul>
    </div>
  )
}
