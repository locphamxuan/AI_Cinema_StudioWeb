import { CommissionTable } from '@/components/CommissionTable';
import { ContractValueTable } from '@/components/ContractValueTable';
import { CommissionByFilmChart, ContractValueChart } from '@/components/FinanceCharts';
import { FinanceTabs, financeTabOf, type FinanceTab } from '@/components/FinanceTabs';
import { CARD, EmptyNote, Guarded, PageTitle } from '@/components/ui';
import { formatVnd } from '@/lib/format';
import { pagePortal } from '@/lib/session/server';

export const metadata = { title: 'Tài chính - Cổng hãng phim' };

function Stat({ label, value, note, strong = false }: { label: string; value: string; note: string; strong?: boolean }) {
  return (
    <div className={`${CARD} space-y-1 p-4 ${strong ? 'border-primary/40' : ''}`}>
      <p className="text-xs text-muted">{label}</p>
      <p className={`text-lg font-bold tabular-nums ${strong ? 'text-primary' : ''}`}>{value}</p>
      <p className="text-xs text-muted">{note}</p>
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
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          strong
          label="Tổng được hưởng"
          value={formatVnd(commission.commissionVnd + contractValue.earnedVnd)}
          note="Hoa hồng và giá trị hợp đồng đã đủ điều kiện"
        />
        <Stat
          label="Hoa hồng được hưởng"
          value={formatVnd(commission.commissionVnd)}
          note={`Trên ${formatVnd(commission.netVnd)} doanh thu mở khóa tập`}
        />
        <Stat
          label="Giá trị hợp đồng đã đủ điều kiện"
          value={formatVnd(contractValue.earnedVnd)}
          note="AI Cinema đã duyệt đủ các tập của phim"
        />
        <Stat
          label="Giá trị hợp đồng chờ duyệt phim"
          value={formatVnd(contractValue.pendingVnd)}
          note="Được hưởng khi AI Cinema duyệt đủ các tập"
        />
      </div>
      <CommissionByFilmChart films={films} />
      <ContractValueChart earnedVnd={contractValue.earnedVnd} pendingVnd={contractValue.pendingVnd} />
    </div>
  );

  const commissionTable = (
    <section className={`${CARD} space-y-3 p-5`} aria-label="Hoa hồng theo từng phim">
      <h2 className="text-base font-semibold">Hoa hồng theo từng phim</h2>
      <p className="text-xs text-muted">
        Hoa hồng = doanh thu tính hoa hồng × tỷ lệ trong hợp đồng. Doanh thu tính hoa hồng là số Xu chính thành viên trả để
        mở khóa các tập do Hãng phim nộp, đã trừ Xu hoàn lại cho thành viên khi tập bị gỡ. Doanh thu gói Tháng thuộc về AI
        Cinema, không tính hoa hồng. Bấm vào tên phim để xem từng tập.
      </p>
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
