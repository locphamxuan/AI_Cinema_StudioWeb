import Link from 'next/link';

export const FINANCE_TABS = [
  { key: 'overview', label: 'Tổng quan' },
  { key: 'commission', label: 'Hoa hồng theo từng phim' },
  { key: 'contract', label: 'Giá trị hợp đồng' },
] as const;

export type FinanceTab = (typeof FINANCE_TABS)[number]['key'];

/** The tab named in the address, the overview when it names none or one that does not exist. */
export const financeTabOf = (value: string | undefined): FinanceTab =>
  FINANCE_TABS.find((t) => t.key === value)?.key ?? 'overview';

/** The sub-tabs of Tài chính (owner 13/12/2026): the overview with the charts, the commission table, the contract values. */
export function FinanceTabs({ active }: { active: FinanceTab }) {
  return (
    <nav aria-label="Nhóm tài chính" className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-subtle p-1">
      {FINANCE_TABS.map(({ key, label }) => {
        const current = key === active;
        return (
          <Link
            key={key}
            href={`/finance?tab=${key}`}
            aria-current={current ? 'page' : undefined}
            className={`shrink-0 rounded-md px-3 py-1.5 text-sm transition-colors ${
              current ? 'bg-card font-semibold text-foreground shadow-xs' : 'text-muted hover:text-foreground'
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
