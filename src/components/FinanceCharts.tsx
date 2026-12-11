'use client';

import type { FilmCommission } from '@/lib/api/finance-types';
import { formatVnd } from '@/lib/format';
import { CARD } from './ui';

/**
 * The charts of the studio's finance tab. Colour follows the meaning, as on the back office: money received in
 * chart-3, money still to receive in chart-2. The table below carries the exact figures.
 */
const RECEIVED = 'var(--chart-3)';
const WAITING = 'var(--chart-2)';
const TOP_FILMS = 8;

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: item.color }} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** The commission of each film, the part received next to the part still to receive, largest first. */
export function CommissionByFilmChart({ films }: { films: FilmCommission[] }) {
  const top = [...films].filter((f) => f.commissionVnd > 0).sort((a, b) => b.commissionVnd - a.commissionVnd).slice(0, TOP_FILMS);
  const max = Math.max(1, ...top.map((f) => f.commissionVnd));
  const width = (n: number) => `${(Math.max(0, n) / max) * 100}%`;
  return (
    <section className={`${CARD} space-y-4 p-5`} aria-label="Hoa hồng theo phim">
      <div>
        <h2 className="text-base font-semibold">Hoa hồng theo phim</h2>
        <p className="text-xs text-muted">Phần đã nhận và phần còn chờ nhận của {top.length} phim có hoa hồng lớn nhất.</p>
      </div>
      {top.length === 0 ? (
        <p className="py-8 text-center text-xs text-muted">Chưa có lượt mở khóa tập nào tính hoa hồng.</p>
      ) : (
        <ol className="space-y-3">
          {top.map((f) => {
            const received = Math.min(f.paidVnd, f.commissionVnd);
            return (
              <li
                key={f.movieId}
                aria-label={`${f.movieTitle}: hoa hồng ${formatVnd(f.commissionVnd)}, đã nhận ${formatVnd(received)}, còn chờ ${formatVnd(f.outstandingVnd)}`}
                className="space-y-1"
              >
                <div className="flex justify-between gap-3 text-xs">
                  <span className="truncate font-medium">{f.movieTitle}</span>
                  <span className="shrink-0 tabular-nums text-muted">{formatVnd(f.commissionVnd)}</span>
                </div>
                <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
                  {received > 0 && <span className="h-full rounded-full" style={{ width: width(received), backgroundColor: RECEIVED }} />}
                  {f.outstandingVnd > 0 && (
                    <span className="h-full rounded-full" style={{ width: width(f.outstandingVnd), backgroundColor: WAITING }} />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <Legend items={[{ label: 'Đã nhận', color: RECEIVED }, { label: 'Còn chờ nhận', color: WAITING }]} />
    </section>
  );
}

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** One ring: how much of what AI Cinema owes was received, the rest is the grey track. */
function ReceivedRing({ title, paidVnd, totalVnd }: { title: string; paidVnd: number; totalVnd: number }) {
  const share = totalVnd > 0 ? Math.min(1, paidVnd / totalVnd) : 0;
  const percent = Math.round(share * 100);
  return (
    <figure className="flex items-center gap-4">
      <svg viewBox="0 0 128 128" className="size-28 shrink-0 -rotate-90" role="img" aria-label={`${title}: đã nhận ${percent}%`}>
        <circle cx="64" cy="64" r={RADIUS} fill="none" stroke="var(--subtle)" strokeWidth="14" />
        {share > 0 && (
          <circle
            cx="64"
            cy="64"
            r={RADIUS}
            fill="none"
            stroke={RECEIVED}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={`${share * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          />
        )}
        <text x="64" y="64" transform="rotate(90 64 64)" textAnchor="middle" dominantBaseline="central" className="fill-current text-[22px] font-bold">
          {percent}%
        </text>
      </svg>
      <figcaption className="space-y-1 text-xs">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: RECEIVED }} aria-hidden="true" />
          Đã nhận <span className="font-medium tabular-nums">{formatVnd(paidVnd)}</span>
        </span>
        <span className="flex items-center gap-1.5 text-muted">
          <span className="size-2.5 rounded-[3px] bg-subtle ring-1 ring-border" aria-hidden="true" />
          Còn chờ <span className="tabular-nums">{formatVnd(Math.max(0, totalVnd - paidVnd))}</span>
        </span>
      </figcaption>
    </figure>
  );
}

/** How much of the commission and of the fixed production fees AI Cinema already paid. */
export function ReceivedCharts({
  commission,
  fees,
}: {
  commission: { paidVnd: number; commissionVnd: number };
  fees: { paidVnd: number; payableVnd: number };
}) {
  return (
    <section className={`${CARD} space-y-4 p-5`} aria-label="Tiến độ nhận tiền">
      <div>
        <h2 className="text-base font-semibold">Tiến độ nhận tiền</h2>
        <p className="text-xs text-muted">Phần AI Cinema đã thanh toán so với số phải trả.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
        <ReceivedRing title="Hoa hồng mở khóa tập" paidVnd={commission.paidVnd} totalVnd={commission.commissionVnd} />
        <ReceivedRing title="Phí sản xuất cố định" paidVnd={fees.paidVnd} totalVnd={fees.payableVnd} />
      </div>
    </section>
  );
}
