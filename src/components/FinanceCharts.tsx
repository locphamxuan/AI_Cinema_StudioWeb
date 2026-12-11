'use client';

import { useState } from 'react';
import type { Statement } from '@/lib/api/finance-types';
import { monthLabel } from '@/lib/domain/finance';
import { formatVnd } from '@/lib/format';
import { CARD } from './ui';

/**
 * The charts of the studio's finance tab. Colour follows the meaning, as on the back office: the Monthly plan in
 * chart-1, episode unlocks in chart-2, money received in chart-3. The tables below carry the exact figures.
 */
const PLAN = 'var(--chart-1)';
const UNLOCKS = 'var(--chart-2)';
const RECEIVED = 'var(--chart-3)';
const MONTHS = 12;

const COMPACT = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });
/** "T10/26": a month short enough for the axis. */
const shortMonth = (period: string) => `T${Number(period.slice(5))}/${period.slice(2, 4)}`;

/** The top of the value axis: a round number just above the largest month, split into four steps. */
function axisTop(max: number): number {
  if (max <= 0) return 1;
  const step = 10 ** Math.floor(Math.log10(max / 4));
  return Math.ceil(max / 4 / step) * step * 4;
}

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

/** The revenue share of each month, stacked by source: the Monthly plan under the episode unlocks. */
export function MonthlyShareChart({ statements }: { statements: Statement[] }) {
  const months = [...statements].sort((a, b) => a.period.localeCompare(b.period)).slice(-MONTHS);
  const [active, setActive] = useState<string | null>(null);
  const top = axisTop(Math.max(0, ...months.map((s) => s.svodShareVnd + s.tvodShareVnd)));
  const ticks = [4, 3, 2, 1, 0].map((i) => (top / 4) * i);
  const pct = (n: number) => `${(Math.max(0, n) / top) * 100}%`;

  return (
    <section className={`${CARD} space-y-4 p-5`} aria-label="Doanh thu được chia theo tháng">
      <div>
        <h2 className="text-base font-semibold">Doanh thu được chia theo tháng</h2>
        <p className="text-xs text-muted">Phần chia từ gói Tháng và từ mở khóa tập trên các bảng kê, {months.length} tháng gần nhất.</p>
      </div>
      <div className="flex gap-2">
        <div className="relative h-52 w-12 shrink-0 text-right text-[11px] tabular-nums text-muted" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - (t / top) * 100}%` }}>
              {t === 0 ? '0' : COMPACT.format(t)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-52">
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-border" style={{ top: `${100 - (t / top) * 100}%` }} aria-hidden="true" />
            ))}
            <ol className="absolute inset-0 flex items-end justify-around gap-1">
              {months.map((s) => {
                const label = `${monthLabel(s.period)}: gói Tháng ${formatVnd(s.svodShareVnd)}, mở khóa tập ${formatVnd(s.tvodShareVnd)}`;
                return (
                  <li
                    key={s.id}
                    tabIndex={0}
                    aria-label={label}
                    onMouseEnter={() => setActive(s.id)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(s.id)}
                    onBlur={() => setActive(null)}
                    className="relative flex h-full w-full max-w-12 flex-col justify-end rounded-md px-1 outline-none hover:bg-subtle focus-visible:bg-subtle"
                  >
                    <span className="flex flex-col gap-0.5" style={{ height: pct(s.svodShareVnd + s.tvodShareVnd) }}>
                      {s.tvodShareVnd > 0 && <span className="rounded-t-[4px]" style={{ flexGrow: s.tvodShareVnd, backgroundColor: UNLOCKS }} />}
                      {s.svodShareVnd > 0 && (
                        <span className={s.tvodShareVnd > 0 ? '' : 'rounded-t-[4px]'} style={{ flexGrow: s.svodShareVnd, backgroundColor: PLAN }} />
                      )}
                    </span>
                    {active === s.id && (
                      <span role="tooltip" className={`${CARD} absolute bottom-full left-1/2 z-10 mb-2 w-52 -translate-x-1/2 space-y-1 p-3 text-xs shadow-lg`}>
                        <span className="block font-semibold">{monthLabel(s.period)}</span>
                        <Row color={PLAN} label="Gói Tháng" value={s.svodShareVnd} />
                        <Row color={UNLOCKS} label="Mở khóa tập" value={s.tvodShareVnd} />
                        <span className="flex justify-between border-t border-border pt-1 font-semibold">
                          <span>Phải trả</span>
                          <span className="tabular-nums">{formatVnd(s.totalDueVnd)}</span>
                        </span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
          <ol className="mt-1.5 flex justify-around gap-1 text-[11px] text-muted" aria-hidden="true">
            {months.map((s) => (
              <li key={s.id} className="w-full max-w-12 text-center">
                {shortMonth(s.period)}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <Legend items={[{ label: 'Gói Tháng', color: PLAN }, { label: 'Mở khóa tập', color: UNLOCKS }]} />
    </section>
  );
}

function Row({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <span className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-1.5 text-muted">
        <span className="size-2 rounded-[2px]" style={{ backgroundColor: color }} />
        {label}
      </span>
      <span className="tabular-nums">{formatVnd(value)}</span>
    </span>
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

/** How much of the revenue share and of the fixed production fees AI Cinema already paid. */
export function ReceivedCharts({ share, fees }: { share: { paidVnd: number; totalDueVnd: number }; fees: { paidVnd: number; costVnd: number } }) {
  return (
    <section className={`${CARD} space-y-4 p-5`} aria-label="Tiến độ nhận tiền">
      <div>
        <h2 className="text-base font-semibold">Tiến độ nhận tiền</h2>
        <p className="text-xs text-muted">Phần AI Cinema đã thanh toán so với số phải trả.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
        <ReceivedRing title="Doanh thu được chia" paidVnd={share.paidVnd} totalVnd={share.totalDueVnd} />
        <ReceivedRing title="Phí sản xuất cố định" paidVnd={fees.paidVnd} totalVnd={fees.costVnd} />
      </div>
    </section>
  );
}
