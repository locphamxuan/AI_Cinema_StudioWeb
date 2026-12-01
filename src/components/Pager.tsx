import Link from 'next/link';

const LINK = 'rounded-md border border-border bg-card px-3 py-1.5 text-sm font-semibold hover:bg-subtle';

/** Previous / next links of a paged list and where the studio is; nothing when everything fits on one page. */
export function Pager({
  page,
  pages,
  href,
  label = 'Phân trang',
  className = '',
}: {
  page: number;
  pages: number;
  href: (page: number) => string;
  label?: string;
  className?: string;
}) {
  if (pages <= 1 && page <= 1) return null;
  return (
    <nav aria-label={label} className={`flex items-center justify-between gap-3 text-sm ${className}`}>
      {page > 1 ? (
        <Link href={href(page - 1)} className={LINK}>
          Trang trước
        </Link>
      ) : (
        <span />
      )}
      <span className="text-muted tabular-nums">
        Trang {page}/{Math.max(pages, page)}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={LINK}>
          Trang sau
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
