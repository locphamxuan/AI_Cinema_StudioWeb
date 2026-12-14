import { CommissionTable } from '@/components/CommissionTable';
import { ContractValueTable } from '@/components/ContractValueTable';
import { CommissionByFilmChart, ContractValueChart } from '@/components/FinanceCharts';
import { CommissionTrend, OverviewTrend } from '@/components/FinanceTrend';
import { FinanceTabs, financeTabOf, type FinanceTab } from '@/components/FinanceTabs';
import { CARD, EmptyNote, Guarded, PageTitle } from '@/components/ui';
import { formatVnd } from '@/lib/format';
import { pagePortal } from '@/lib/session/server';

export const metadata = { title: 'Tài chính - Cổng hãng phim' };

/**
 * What the studio earns (owner 12/12/2026), read-only: the commission on the unlocks of the episodes it delivered, film
 * by film, and the value of each signed contract, due once AI Cinema approved every episode of the film. Whether it was
 * paid is reconciled outside the system, so nothing here says paid or owed. Since 13/12/2026 in three tabs: the
 * overview (since 14/12/2026 four cards two a row: the commission with its months, the key figures with the unlocks of each
 * month, the commission by film and the contract values), the commission table and the contract values.
 */
async function Finance({ tab }: { tab: FinanceTab }) {
  const api = await pagePortal();
  const [summary, films, contracts, months] = await Promise.all([
    api.financeSummary(),
    api.commissions(),
    api.contractValues(),
    api.commissionMonths(),
  ]);
  const { commission, contractValue } = summary;
  const unlocks = films.reduce((total, f) => total + f.unlockCount, 0);

  const overview = (
    <div className="grid gap-5 lg:grid-cols-2">
      <CommissionTrend totalVnd={commission.commissionVnd} netVnd={commission.netVnd} months={months} />
      <OverviewTrend
        months={months}
        figures={[
          { label: 'Tổng được hưởng', value: formatVnd(commission.commissionVnd + contractValue.earnedVnd) },
          { label: 'Lượt mở khóa tập', value: unlocks.toLocaleString('vi-VN') },
          { label: 'Hợp đồng đã ký', value: String(contractValue.contracts) },
        ]}
      />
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
