import Link from 'next/link';
import { MonthlyShareChart, ReceivedCharts } from '@/components/FinanceCharts';
import { Badge, CARD, EmptyNote, Guarded, PageTitle } from '@/components/ui';
import { PAYMENT_STATUS_LABEL, STATEMENT_STATUS_LABEL, STATEMENT_STATUS_TONE, monthLabel } from '@/lib/domain/finance';
import { formatDate, formatVnd } from '@/lib/format';
import { pagePortal } from '@/lib/session/server';

export const metadata = { title: 'Tài chính - Cổng hãng phim' };

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className={`${CARD} space-y-1 p-4`}>
      <p className="text-xs text-muted">{label}</p>
      <p className="text-lg font-bold tabular-nums">{value}</p>
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
  );
}

const TH = 'px-3 py-2 text-left text-xs font-semibold text-muted';
const TD = 'px-3 py-2 align-top';

/**
 * The studio's money (RS-11): revenue share accrued, paid and owed, the fixed fees of its signed contracts, its
 * monthly statements and every payment AI Cinema recorded. Read-only, except answering a statement.
 */
async function Finance() {
  const api = await pagePortal();
  const [summary, statements, { fees, payments }] = await Promise.all([api.financeSummary(), api.statements(), api.payments()]);
  const share = summary.revenueShare;
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Doanh thu được chia" value={formatVnd(share.totalDueVnd)} note={`Gói Tháng ${formatVnd(share.svodShareVnd)} · Mở khóa tập ${formatVnd(share.tvodShareVnd)}`} />
        <Stat label="Đã nhận" value={formatVnd(share.paidVnd)} />
        <Stat label="Còn chờ nhận" value={formatVnd(share.outstandingVnd)} />
        <Stat label="Phí sản xuất cố định" value={formatVnd(summary.fixedFees.costVnd)} note={`Đã nhận ${formatVnd(summary.fixedFees.paidVnd)} · Còn ${formatVnd(summary.fixedFees.outstandingVnd)}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {statements.length > 0 && (
          <div className="lg:col-span-2">
            <MonthlyShareChart statements={statements} />
          </div>
        )}
        <div className={statements.length > 0 ? '' : 'lg:col-span-3'}>
          <ReceivedCharts share={share} fees={summary.fixedFees} />
        </div>
      </div>

      <section className={`${CARD} space-y-3 p-5`} aria-label="Bảng kê hàng tháng">
        <h2 className="text-base font-semibold">Bảng kê hàng tháng</h2>
        {summary.awaitingAcknowledgement > 0 && (
          <p className="text-sm text-amber-700 dark:text-amber-300">{summary.awaitingAcknowledgement} bảng kê đang chờ Hãng phim xác nhận.</p>
        )}
        {statements.length === 0 ? (
          <EmptyNote>AI Cinema chưa gửi bảng kê nào. Bảng kê tháng trước được gửi vào đầu mỗi tháng.</EmptyNote>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className={TH}>Tháng</th>
                  <th className={TH}>Trạng thái</th>
                  <th className={`${TH} text-right`}>Phải trả</th>
                  <th className={TH}>Thanh toán</th>
                </tr>
              </thead>
              <tbody>
                {statements.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0">
                    <td className={TD}>
                      <Link href={`/finance/${s.id}`} className="font-semibold hover:underline">
                        {monthLabel(s.period)}
                      </Link>
                      <p className="text-xs text-muted">{s.number}</p>
                    </td>
                    <td className={TD}>
                      <Badge tone={STATEMENT_STATUS_TONE[s.status]}>{STATEMENT_STATUS_LABEL[s.status]}</Badge>
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>{formatVnd(s.totalDueVnd)}</td>
                    <td className={TD}>{PAYMENT_STATUS_LABEL[s.paymentStatus]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={`${CARD} space-y-3 p-5`} aria-label="Phí sản xuất cố định">
        <h2 className="text-base font-semibold">Phí sản xuất cố định</h2>
        {fees.length === 0 ? (
          <EmptyNote>Chưa có hợp đồng nào đã ký.</EmptyNote>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {fees.map((f) => (
              <li key={f.id} className="flex flex-wrap justify-between gap-2">
                <span className="font-medium">{f.project.movie.title}</span>
                <span className="tabular-nums text-muted">
                  {formatVnd(f.costVnd)} · đã nhận {formatVnd(f.paidVnd)} · còn {formatVnd(f.outstandingVnd)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${CARD} space-y-3 p-5`} aria-label="Lịch sử thanh toán">
        <h2 className="text-base font-semibold">Lịch sử thanh toán</h2>
        {payments.length === 0 ? (
          <EmptyNote>AI Cinema chưa ghi nhận khoản thanh toán nào.</EmptyNote>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2">
                <span>
                  {formatDate(p.paidOn)} ·{' '}
                  {p.statement ? `Bảng kê ${monthLabel(p.statement.period)}` : `Phí sản xuất "${p.contract?.project.movie.title ?? ''}"`}
                </span>
                <span className="tabular-nums">
                  {formatVnd(p.amountVnd)} · {p.method} · mã {p.reference}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function FinancePage() {
  return (
    <>
      <PageTitle title="Tài chính" description="Doanh thu được chia theo hợp đồng, bảng kê hàng tháng và các khoản AI Cinema đã thanh toán." />
      <Guarded load={Finance} />
    </>
  );
}
