import { CommissionByFilmChart, ReceivedCharts } from '@/components/FinanceCharts';
import { CARD, EmptyNote, Guarded, PageTitle } from '@/components/ui';
import type { FilmCommission } from '@/lib/api/finance-types';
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

/** One film's commission, with its episodes one click away. No member data is ever shown. */
function FilmRow({ film: f }: { film: FilmCommission }) {
  return (
    <tr className="border-b border-border last:border-0">
      <td className={TD}>
        <details>
          <summary className="cursor-pointer font-semibold">{f.movieTitle}</summary>
          <ul className="mt-2 space-y-1 text-xs text-muted">
            {f.episodes.map((e) => (
              <li key={e.episodeId} className="flex flex-wrap justify-between gap-2">
                <span>
                  Tập {e.episodeNumber} · {e.episodeTitle} · {e.unlockCount.toLocaleString('vi-VN')} lượt mở · {e.commissionPercent}%
                </span>
                <span className="tabular-nums">{formatVnd(e.commissionVnd)}</span>
              </li>
            ))}
          </ul>
        </details>
      </td>
      <td className={`${TD} text-right tabular-nums`}>{f.unlockCount.toLocaleString('vi-VN')}</td>
      <td className={`${TD} text-right tabular-nums`}>
        {formatVnd(f.netVnd)}
        {f.refundVnd > 0 && <span className="block text-xs text-muted">đã trừ hoàn {formatVnd(f.refundVnd)}</span>}
      </td>
      <td className={`${TD} text-right tabular-nums`}>{formatVnd(f.commissionVnd)}</td>
      <td className={`${TD} text-right tabular-nums`}>{formatVnd(f.paidVnd)}</td>
      <td className={`${TD} text-right font-semibold tabular-nums`}>
        {formatVnd(f.outstandingVnd)}
        {f.balanceVnd < 0 && (
          <span className="block text-xs font-normal text-amber-700 dark:text-amber-300">
            Đã nhận dư {formatVnd(-f.balanceVnd)}, trừ vào hoa hồng sau
          </span>
        )}
      </td>
    </tr>
  );
}

/**
 * What AI Cinema owes the studio (11/12/2026), read-only: the commission on the unlocks of the episodes it delivered,
 * film by film and updated as members unlock, the fixed fees of its contracts and every payment AI Cinema recorded.
 */
async function Finance() {
  const api = await pagePortal();
  const [summary, films, { fees, payments }] = await Promise.all([api.financeSummary(), api.commissions(), api.payments()]);
  const { commission, fixedFees } = summary;
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Hoa hồng phát sinh" value={formatVnd(commission.commissionVnd)} note={`Trên ${formatVnd(commission.netVnd)} doanh thu mở khóa tập`} />
        <Stat label="Hoa hồng đã nhận" value={formatVnd(commission.paidVnd)} />
        <Stat label="Hoa hồng còn chờ nhận" value={formatVnd(commission.outstandingVnd)} />
        <Stat
          label="Phí sản xuất cố định"
          value={formatVnd(fixedFees.payableVnd)}
          note={`Đã nhận ${formatVnd(fixedFees.paidVnd)} · Còn ${formatVnd(fixedFees.outstandingVnd)}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CommissionByFilmChart films={films} />
        </div>
        <ReceivedCharts commission={commission} fees={fixedFees} />
      </div>

      <section className={`${CARD} space-y-3 p-5`} aria-label="Hoa hồng theo từng phim">
        <h2 className="text-base font-semibold">Hoa hồng theo từng phim</h2>
        <p className="text-xs text-muted">
          Hoa hồng = (Xu chính thành viên trả để mở khóa các tập Hãng phim giao − Xu hoàn) × tỷ lệ trong hợp đồng. Doanh thu gói
          Tháng thuộc về AI Cinema, không tính hoa hồng.
        </p>
        {films.length === 0 ? (
          <EmptyNote>Chưa có lượt mở khóa tập nào tính hoa hồng.</EmptyNote>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className={TH}>Phim</th>
                  <th className={`${TH} text-right`}>Lượt mở khóa</th>
                  <th className={`${TH} text-right`}>Doanh thu mở khóa tập</th>
                  <th className={`${TH} text-right`}>Hoa hồng</th>
                  <th className={`${TH} text-right`}>Đã nhận</th>
                  <th className={`${TH} text-right`}>Còn chờ nhận</th>
                </tr>
              </thead>
              <tbody>
                {films.map((f) => (
                  <FilmRow key={f.movieId} film={f} />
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
                <span className="font-medium">
                  {f.project.movie.title}
                  <span className="font-normal text-muted">
                    {' '}· {f.commissionPercent === null ? 'không có hoa hồng' : `hoa hồng ${f.commissionPercent}%`}
                    {f.replaced && ' · Hãng phim đã được thay, chỉ nhận phần đã chi'}
                  </span>
                </span>
                <span className="tabular-nums text-muted">
                  {formatVnd(f.payableVnd)} · đã nhận {formatVnd(f.paidVnd)} · còn {formatVnd(f.outstandingVnd)}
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
                  {p.movie ? `Hoa hồng phim "${p.movie.title}"` : `Phí sản xuất "${p.contract?.project.movie.title ?? ''}"`}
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
      <PageTitle title="Tài chính" description="Hoa hồng mở khóa tập theo hợp đồng, phí sản xuất cố định và các khoản AI Cinema đã thanh toán." />
      <Guarded load={Finance} />
    </>
  );
}
