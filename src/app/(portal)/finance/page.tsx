import { CommissionTable } from '@/components/CommissionTable';
import { ContractValueTable } from '@/components/ContractValueTable';
import { CommissionByFilmChart, ContractValueChart } from '@/components/FinanceCharts';
import { FinanceTabs, financeTabOf, type FinanceTab } from '@/components/FinanceTabs';
import { CARD, EmptyNote, Guarded, PageTitle } from '@/components/ui';
import { formatVnd } from '@/lib/format';
import { pagePortal } from '@/lib/session/server';

export const metadata = { title: 'Tài chính - Cổng hãng phim' };

/** One figure of the overview: what it is on the left, the amount on the right. */
function Figure({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-border py-3">
      <dt className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted">{note}</span>
      </dt>
      <dd className="shrink-0 text-base font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * What the studio earns (owner 12/12/2026), read-only: the commission on the unlocks of the episodes it delivered, film
 * by film, and the value of each signed contract, due once AI Cinema approved every episode of the film. Whether it was
 * paid is reconciled outside the system, so nothing here says paid or owed. Since 13/12/2026 in three tabs: the
 * overview (figures and the two charts, one under the other), the commission table and the contract values.
 */
async function Finance({ tab }: { tab: FinanceTab }) {
  const api = await pagePortal();
  const [summary, films, contracts] = await Promise.all([api.financeSummary(), api.commissions(), api.contractValues()]);
  const { commission, contractValue } = summary;

  const overview = (
    <div className="space-y-6">
      <section className={`${CARD} px-5 pt-5 pb-2`} aria-label="Số liệu chính">
        <p className="text-sm text-muted">Tổng được hưởng</p>
        <p className="mt-1 text-3xl font-bold tabular-nums text-primary">
          {formatVnd(commission.commissionVnd + contractValue.earnedVnd)}
        </p>
        <p className="mt-1 mb-4 text-xs text-muted">Gồm hoa hồng và giá trị hợp đồng đã đủ điều kiện.</p>
        <dl>
          <Figure
            label="Hoa hồng được hưởng"
            value={formatVnd(commission.commissionVnd)}
            note={`Trên ${formatVnd(commission.netVnd)} doanh thu mở khóa tập`}
          />
          <Figure
            label="Giá trị hợp đồng đã đủ điều kiện"
            value={formatVnd(contractValue.earnedVnd)}
            note="AI Cinema đã duyệt đủ các tập của phim"
          />
          <Figure
            label="Giá trị hợp đồng chờ duyệt phim"
            value={formatVnd(contractValue.pendingVnd)}
            note="Chưa tính vào tổng; được hưởng khi AI Cinema duyệt đủ các tập"
          />
        </dl>
      </section>
      <CommissionByFilmChart films={films} />
      <ContractValueChart earnedVnd={contractValue.earnedVnd} pendingVnd={contractValue.pendingVnd} />
    </div>
  );

  const commissionTable = (
    <section className={`${CARD} space-y-3 p-5`} aria-label="Hoa hồng theo từng phim">
      <h2 className="text-base font-semibold">Hoa hồng theo từng phim</h2>
      {films.length === 0 ? <EmptyNote>Chưa có lượt mở khóa tập nào tính hoa hồng.</EmptyNote> : <CommissionTable films={films} />}
    </section>
  );

  const contractTable = (
    <section className={`${CARD} space-y-3 p-5`} aria-label="Bảng giá trị hợp đồng">
      <h2 className="text-base font-semibold">Giá trị hợp đồng</h2>
      <p className="text-xs text-muted">
        Hãng phim được hưởng toàn bộ giá trị hợp đồng một lần, sau khi AI Cinema duyệt đủ các tập của phim. Khoản thanh toán
        được đối soát và chuyển khoản ngoài hệ thống.
      </p>
      {contracts.length === 0 ? <EmptyNote>Chưa có hợp đồng nào đã ký.</EmptyNote> : <ContractValueTable contracts={contracts} />}
    </section>
  );

  return (
    <div className="space-y-4">
      <FinanceTabs active={tab} />
      {tab === 'overview' ? overview : tab === 'commission' ? commissionTable : contractTable}
    </div>
  );
}

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = financeTabOf((await searchParams).tab);
  return (
    <>
      <PageTitle title="Tài chính" description="Hoa hồng mở khóa tập và giá trị hợp đồng Hãng phim được hưởng." />
      <Guarded load={() => Finance({ tab })} />
    </>
  );
}
