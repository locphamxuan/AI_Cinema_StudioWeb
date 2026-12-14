import type { CommissionMonth } from '@/lib/api/finance-types';
import { formatVnd } from '@/lib/format';
import { CARD } from './ui';

/**
 * The trend cards of the studio's finance overview (owner 14/12/2026): a headline figure with its change on the month
 * before, and the last twelve months drawn under it in plain SVG. The studio's money is in chart-3, unlocks in chart-1.
 */
const STUDIO = 'var(--chart-3)';
const UNLOCKS = 'var(--chart-1)';
const COUNT = new Intl.NumberFormat('vi-VN');
const COMPACT = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });

/** "T12" on the axis; January also names its year ("T1/27") so a window across the new year reads right. */
export const monthTick = (period: string) => {
  const month = Number(period.slice(5));
  return month === 1 ? `T1/${period.slice(2, 4)}` : `T${month}`;
};

/** This month against the last one, in whole percent; null when last month had nothing to compare with. */
export function monthChange(months: CommissionMonth[], pick: (m: CommissionMonth) => number): number | null {
  if (months.length < 2) return null;
  const now = pick(months[months.length - 1]);
  const before = pick(months[months.length - 2]);
  return before > 0 ? Math.round(((now - before) / before) * 100) : null;
}

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-muted">Chưa có tháng trước để so sánh</span>;
  const up = value >= 0;
  return (
    <span className={`text-sm font-semibold ${up ? 'text-success' : 'text-danger'}`}>
      {up ? '↑' : '↓'} {Math.abs(value)}% <span className="text-xs font-normal text-muted">so với tháng trước</span>
    </span>
  );
}

const W = 600;
const H = 160;
const AXIS = 22;

/** One bar a month, the current month darker. */
function Bars({ months, pick, label }: { months: CommissionMonth[]; pick: (m: CommissionMonth) => number; label: string }) {
  const max = Math.max(1, ...months.map(pick));
  const slot = W / months.length;
  return (
    <svg viewBox={`0 0 ${W} ${H + AXIS}`} className="h-44 w-full" role="img" aria-label={label}>
      {months.map((m, i) => {
        const h = (pick(m) / max) * (H - 8);
        const x = i * slot + slot * 0.22;
        return (
          <g key={m.period}>
            <title>{`${monthTick(m.period)}: ${formatVnd(pick(m))}`}</title>
            <rect x={x} y={H - h} width={slot * 0.56} height={Math.max(h, 1.5)} rx="4" fill={STUDIO} opacity={i === months.length - 1 ? 1 : 0.55} />
            <text x={i * slot + slot / 2} y={H + 16} textAnchor="middle" className="fill-current text-[11px] text-muted">
              {monthTick(m.period)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A smoothed line of a count per month, with a light area under it. */
function Line({ months, pick, label }: { months: CommissionMonth[]; pick: (m: CommissionMonth) => number; label: string }) {
  const max = Math.max(1, ...months.map(pick));
  // Room at both ends so the first and last month names are not cut off.
  const pad = 20;
  const step = (W - pad * 2) / Math.max(1, months.length - 1);
  const points = months.map((m, i) => [pad + i * step, H - (pick(m) / max) * (H - 12) - 4] as const);
  const path = points.reduce((d, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const [px, py] = points[i - 1];
    const mid = (px + x) / 2;
    return `${d} C ${mid} ${py}, ${mid} ${y}, ${x} ${y}`;
  }, '');
  return (
    <svg viewBox={`0 0 ${W} ${H + AXIS}`} className="h-44 w-full" role="img" aria-label={label}>
      <path d={`${path} L ${W - pad} ${H} L ${pad} ${H} Z`} fill={UNLOCKS} opacity="0.08" />
      <path d={path} fill="none" stroke={UNLOCKS} strokeWidth="2.5" strokeLinecap="round" />
      {months.map((m, i) => (
        <g key={m.period}>
          <title>{`${monthTick(m.period)}: ${COUNT.format(pick(m))} lượt`}</title>
          <circle cx={points[i][0]} cy={points[i][1]} r="3" fill={UNLOCKS} />
          <text x={points[i][0]} y={H + 16} textAnchor="middle" className="fill-current text-[11px] text-muted">
            {monthTick(m.period)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** "Hoa hồng được hưởng": the total so far, how this month moved, and the commission of each month. */
export function CommissionTrend({ totalVnd, netVnd, months }: { totalVnd: number; netVnd: number; months: CommissionMonth[] }) {
  const thisMonth = months.at(-1)?.commissionVnd ?? 0;
  return (
    <section className={`${CARD} flex flex-col gap-3 p-5`} aria-label="Hoa hồng được hưởng">
      <h2 className="text-base font-semibold">Hoa hồng được hưởng</h2>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-3xl font-bold tabular-nums">{formatVnd(totalVnd)}</p>
        <Change value={monthChange(months, (m) => m.commissionVnd)} />
      </div>
      <p className="text-xs text-muted">
        Trên {formatVnd(netVnd)} doanh thu mở khóa tập · tháng này {formatVnd(thisMonth)}
      </p>
      <Bars months={months} pick={(m) => m.commissionVnd} label="Hoa hồng từng tháng trong 12 tháng gần nhất" />
    </section>
  );
}

/** "Tổng quan": three figures side by side, then the unlocks of each month. */
export function OverviewTrend({ figures, months }: { figures: { label: string; value: string }[]; months: CommissionMonth[] }) {
  return (
    <section className={`${CARD} flex flex-col gap-4 p-5`} aria-label="Tổng quan">
      <h2 className="text-base font-semibold">Tổng quan</h2>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_1fr_1fr]">
        {figures.map((f) => (
          <div key={f.label} className="rounded-lg border border-border px-3 py-2.5">
            <dt className="text-xs text-muted">{f.label}</dt>
            <dd className="mt-1 text-base font-semibold whitespace-nowrap tabular-nums">{f.value}</dd>
          </div>
        ))}
      </dl>
      <div>
        <p className="text-xs text-muted">Lượt mở khóa tập theo tháng</p>
        <Line months={months} pick={(m) => m.unlockCount} label="Lượt mở khóa tập từng tháng trong 12 tháng gần nhất" />
      </div>
    </section>
  );
}

export const compactVnd = (n: number) => (n === 0 ? '0' : COMPACT.format(n));
