import Link from 'next/link';
import { StatementAnswer } from '@/components/StatementAnswer';
import { Badge, BUTTON_GHOST, CARD, Facts, Guarded, PageTitle, SuccessCard } from '@/components/ui';
import type { StatementLine } from '@/lib/api/finance-types';
import {
  ADJUSTMENT_LABEL,
  PAYMENT_STATUS_LABEL,
  STATEMENT_STATUS_LABEL,
  STATEMENT_STATUS_TONE,
  canAnswer,
  monthLabel,
  STATEMENT_NOTICE,
  statementPdfHref,
  toStatementNotice,
} from '@/lib/domain/finance';
import { formatDate, formatDateTime, formatDuration, formatVnd } from '@/lib/format';
import { pagePortal } from '@/lib/session/server';

export const metadata = { title: 'Bảng kê - Cổng hãng phim' };

const TH = 'px-3 py-2 text-left text-xs font-semibold text-muted';
const TD = 'px-3 py-2 align-top';

/** How a line was worked out: unlocks of an episode, or the film's share of Monthly-plan watch time. */
function basis(line: StatementLine): string {
  if (line.source === 'TVOD') return `${line.unlockCount ?? 0} lượt mở khóa`;
  if (line.watchSeconds === null || line.totalWatchSeconds === null) return '-';
  return `${formatDuration(line.watchSeconds)} trên ${formatDuration(line.totalWatchSeconds)} xem gói Tháng`;
}

/** A statement with the basis of every line (RS-09): no member data, only totals per film or episode. */
async function Statement({ statementId }: { statementId: string }) {
  const s = await (await pagePortal()).statement(statementId);
  return (
    <div className="space-y-5">
      <section className={`${CARD} space-y-4 p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">{monthLabel(s.period)}</h2>
            <p className="text-xs text-muted">{s.number}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={STATEMENT_STATUS_TONE[s.status]}>{STATEMENT_STATUS_LABEL[s.status]}</Badge>
            <a href={statementPdfHref(s.id)} className={`${BUTTON_GHOST} h-8 px-3 text-xs`} download>
              Tải bảng kê (PDF)
            </a>
          </div>
        </div>
        <Facts
          items={[
            ['Chia gói Tháng', formatVnd(s.svodShareVnd)],
            ['Chia mở khóa tập', formatVnd(s.tvodShareVnd)],
            ['Điều chỉnh', formatVnd(s.adjustmentVnd)],
            ['Tổng phải trả', formatVnd(s.totalDueVnd)],
            ['Đã thanh toán', formatVnd(s.paidVnd)],
            ['Thanh toán', PAYMENT_STATUS_LABEL[s.paymentStatus]],
            ['Gửi lúc', formatDateTime(s.finalizedAt)],
          ]}
        />
        {canAnswer(s) && <StatementAnswer statementId={s.id} acknowledgeBy={s.acknowledgeBy} />}
      </section>

      <section className={`${CARD} space-y-3 p-5`} aria-label="Chi tiết doanh thu">
        <h2 className="text-base font-semibold">Chi tiết doanh thu</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className={TH}>Phim</th>
                <th className={TH}>Nguồn</th>
                <th className={TH}>Cơ sở tính</th>
                <th className={`${TH} text-right`}>Doanh thu thuần</th>
                <th className={`${TH} text-right`}>Tỷ lệ</th>
                <th className={`${TH} text-right`}>Phần Hãng phim</th>
              </tr>
            </thead>
            <tbody>
              {s.lines.map((line) => (
                <tr key={line.id} className="border-b border-border last:border-0">
                  <td className={TD}>
                    <p className="font-medium">{line.movie.title}</p>
                    <p className="text-xs text-muted">
                      {line.episode ? `Tập ${line.episode.episodeNumber} · ${line.episode.title}` : 'Cả phim'} · HĐ {line.contract.contractNo}
                    </p>
                  </td>
                  <td className={TD}>{line.source === 'SVOD' ? 'Gói Tháng' : 'Mở khóa tập'}</td>
                  <td className={TD}>{basis(line)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatVnd(line.netVnd)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{line.sharePercent}%</td>
                  <td className={`${TD} text-right font-semibold tabular-nums`}>{formatVnd(line.studioShareVnd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {s.lines.length === 0 && <p className="text-sm text-muted">Tháng này không có doanh thu được chia.</p>}
      </section>

      {(s.adjustments.length > 0 || s.payments.length > 0 || s.disputes.length > 0) && (
        <section className={`${CARD} space-y-3 p-5 text-sm`} aria-label="Điều chỉnh, thanh toán và khiếu nại">
          {s.adjustments.map((a) => (
            <p key={a.id}>
              <strong>{ADJUSTMENT_LABEL[a.kind]}</strong>: {formatVnd(a.amountVnd)}. {a.reason}
            </p>
          ))}
          {s.payments.map((p) => (
            <p key={p.id}>
              Thanh toán {formatDate(p.paidOn)}: {formatVnd(p.amountVnd)} · {p.method} · mã {p.reference}
            </p>
          ))}
          {s.disputes.map((d) => (
            <div key={d.id} className="rounded-lg bg-subtle px-3 py-2">
              <p>
                Khiếu nại {formatDateTime(d.createdAt)}: {d.reason}
              </p>
              <p className="text-muted">{d.response ? `AI Cinema trả lời: ${d.response}` : 'Đang chờ AI Cinema trả lời.'}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export default async function StatementPage({
  params,
  searchParams,
}: {
  params: Promise<{ statementId: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { statementId } = await params;
  const notice = toStatementNotice((await searchParams).notice);
  return (
    <>
      <PageTitle title="Bảng kê doanh thu" description="Số liệu tổng hợp theo phim và tập; không có thông tin cá nhân của người xem.">
        <Link href="/finance" className={`${BUTTON_GHOST} h-8 px-3 text-xs`}>
          Quay lại Tài chính
        </Link>
      </PageTitle>
      {notice && <SuccessCard message={STATEMENT_NOTICE[notice]} />}
      <Guarded load={() => Statement({ statementId })} />
    </>
  );
}
