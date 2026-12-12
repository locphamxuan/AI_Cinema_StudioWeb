'use client';

import type { FilmCommission } from '@/lib/api/finance-types';
import { formatVnd } from '@/lib/format';
import { CARD } from './ui';

/**
 * The charts of the studio's finance tab (owner 12/12/2026), drawn in plain SVG/CSS. Colour follows the meaning: the
 * studio's money (commission, contract value already earned) in chart-3, the unlock revenue it is worked out on in
 * chart-1, contract value still awaiting the film's approval in chart-2. The tables below carry the exact figures.
 */
const STUDIO = 'var(--chart-3)';
const REVENUE = 'var(--chart-1)';
const PENDING = 'var(--chart-2)';
const TOP_FILMS = 8;

export function Legend({ items }: { items: { label: string; color: string }[] }) {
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

function ChartCard({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className={`${CARD} flex flex-col gap-4 p-5`} aria-label={title}>
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-xs text-muted">{note}</p>
      </div>
      {children}
    </section>
  );
}

const NoData = ({ children }: { children: React.ReactNode }) => <p className="py-8 text-center text-xs text-muted">{children}</p>;
const NO_UNLOCK = 'Chưa có lượt mở khóa tập nào tính hoa hồng.';
const share = (n: number, max: number) => `${(Math.max(0, n) / Math.max(1, max)) * 100}%`;

/** The commission of each film, largest first. */
export function CommissionByFilmChart({ films }: { films: FilmCommission[] }) {
  const top = films.filter((f) => f.commissionVnd > 0).sort((a, b) => b.commissionVnd - a.commissionVnd).slice(0, TOP_FILMS);
  const max = Math.max(0, ...top.map((f) => f.commissionVnd));
  return (
    <ChartCard title="Hoa hồng theo phim" note={`${top.length} phim có hoa hồng lớn nhất.`}>
      {top.length === 0 ? (
        <NoData>{NO_UNLOCK}</NoData>
      ) : (
        <ol className="space-y-3">
          {top.map((f) => (
            <li key={f.movieId} aria-label={`${f.movieTitle}: hoa hồng ${formatVnd(f.commissionVnd)}`} className="space-y-1">
              <div className="flex justify-between gap-3 text-xs">
                <span className="truncate font-medium">{f.movieTitle}</span>
                <span className="shrink-0 tabular-nums text-muted">{formatVnd(f.commissionVnd)}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
                <span className="block h-full rounded-full" style={{ width: share(f.commissionVnd, max), backgroundColor: STUDIO }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </ChartCard>
  );
}

/** For each film, the unlock revenue the commission is worked out on next to the commission, on the same scale. */
export function RevenueVsCommissionChart({ films }: { films: FilmCommission[] }) {
  const top = films.filter((f) => f.netVnd > 0 || f.commissionVnd > 0).sort((a, b) => b.netVnd - a.netVnd).slice(0, TOP_FILMS);
  const max = Math.max(0, ...top.map((f) => Math.max(f.netVnd, f.commissionVnd)));
  return (
    <ChartCard title="Doanh thu mở khóa và hoa hồng" note="Doanh thu tính hoa hồng (đã trừ hoàn trả) so với hoa hồng của từng phim.">
      {top.length === 0 ? (
        <NoData>{NO_UNLOCK}</NoData>
      ) : (
        <ol className="space-y-3">
          {top.map((f) => (
            <li
              key={f.movieId}
              aria-label={`${f.movieTitle}: doanh thu tính hoa hồng ${formatVnd(f.netVnd)}, hoa hồng ${formatVnd(f.commissionVnd)}`}
              className="space-y-1"
            >
              <span className="block truncate text-xs font-medium">{f.movieTitle}</span>
              {[
                { value: f.netVnd, color: REVENUE },
                { value: f.commissionVnd, color: STUDIO },
              ].map((bar) => (
                <div key={bar.color} className="flex items-center gap-2" aria-hidden="true">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-subtle">
                    <span className="block h-full rounded-full" style={{ width: share(bar.value, max), backgroundColor: bar.color }} />
                  </div>
                  <span className="w-28 shrink-0 text-right text-[11px] tabular-nums text-muted">{formatVnd(bar.value)}</span>
                </div>
              ))}
            </li>
          ))}
        </ol>
      )}
      <Legend items={[{ label: 'Doanh thu tính hoa hồng', color: REVENUE }, { label: 'Hoa hồng', color: STUDIO }]} />
    </ChartCard>
  );
}

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * The contract values in two parts: earned (the Content Manager approved every episode of the film) and still waiting
 * for that approval. Whether an earned value was paid is reconciled outside the system.
 */
export function ContractValueChart({ earnedVnd, pendingVnd }: { earnedVnd: number; pendingVnd: number }) {
  const total = earnedVnd + pendingVnd;
  const earnedShare = total > 0 ? earnedVnd / total : 0;
  const percent = Math.round(earnedShare * 100);
  return (
    <ChartCard title="Giá trị hợp đồng" note="Phần đã đủ điều kiện thanh toán so với phần còn chờ AI Cinema duyệt phim.">
      {total === 0 ? (
        <NoData>Chưa có hợp đồng nào đã ký.</NoData>
      ) : (
        <figure className="flex flex-wrap items-center justify-center gap-5">
          <svg
            viewBox="0 0 128 128"
            className="size-32 shrink-0 -rotate-90"
            role="img"
            aria-label={`Giá trị hợp đồng: ${percent}% đã đủ điều kiện thanh toán`}
          >
            <circle cx="64" cy="64" r={RADIUS} fill="none" stroke={pendingVnd > 0 ? PENDING : 'var(--subtle)'} strokeWidth="14" />
            {earnedShare > 0 && (
              <circle
                cx="64"
                cy="64"
                r={RADIUS}
                fill="none"
                stroke={STUDIO}
                strokeWidth="14"
                strokeDasharray={`${earnedShare * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              />
            )}
            <text x="64" y="64" transform="rotate(90 64 64)" textAnchor="middle" dominantBaseline="central" className="fill-current text-[22px] font-bold">
              {percent}%
            </text>
          </svg>
          <figcaption className="space-y-1.5 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: STUDIO }} aria-hidden="true" />
              Đủ điều kiện thanh toán <span className="font-medium tabular-nums">{formatVnd(earnedVnd)}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: PENDING }} aria-hidden="true" />
              Chờ AI Cinema duyệt phim <span className="font-medium tabular-nums">{formatVnd(pendingVnd)}</span>
            </span>
            <span className="block text-muted">Tổng {formatVnd(total)}</span>
          </figcaption>
        </figure>
      )}
    </ChartCard>
  );
}
