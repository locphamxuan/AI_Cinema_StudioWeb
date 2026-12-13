'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { episodeLabel, type FilmCommission } from '@/lib/api/finance-types';
import { formatVnd } from '@/lib/format';
import { TD, TD_NUM, TH } from './ui';

const count = (n: number) => n.toLocaleString('vi-VN');
const percents = (values: number[]) => (values.length ? values.map((p) => `${p}%`).join(', ') : '-');

interface Figures {
  unlockCount: number;
  grossVnd: number;
  refundVnd: number;
  netVnd: number;
  commissionVnd: number;
}

/** The money columns of a film, an episode or the total row, in the order of the header. */
function FigureCells({ row, strong = false }: { row: Figures; strong?: boolean }) {
  return (
    <>
      <td className={TD_NUM}>{count(row.unlockCount)}</td>
      <td className={TD_NUM}>{formatVnd(row.grossVnd)}</td>
      <td className={TD_NUM}>{row.refundVnd > 0 ? `−${formatVnd(row.refundVnd)}` : formatVnd(0)}</td>
      <td className={TD_NUM}>{formatVnd(row.netVnd)}</td>
      <td className={`${TD_NUM} ${strong ? 'font-semibold' : ''}`}>{formatVnd(row.commissionVnd)}</td>
    </>
  );
}

/** One film's commission; its episodes open under it on demand. Totals per episode only, never a member's data. */
function FilmRows({ film: f }: { film: FilmCommission }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <tr className="border-b border-border">
        <td className={TD}>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="flex cursor-pointer items-center gap-1.5 text-left font-semibold hover:text-primary"
          >
            <ChevronRight className={`size-4 shrink-0 transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true" />
            {f.movieTitle}
          </button>
          <span className="ml-5.5 block text-xs text-muted">{f.episodes.length} tập</span>
        </td>
        <td className={TD_NUM}>{percents(f.commissionPercents)}</td>
        <FigureCells row={f} strong />
      </tr>
      {open &&
        f.episodes.map((e) => (
          <tr
            key={e.episodeId}
            className="border-b border-border bg-subtle/50 text-xs text-muted last:border-0"
          >
            <td className={`${TD} pl-9`}>
              {episodeLabel(e)} · {e.episodeTitle}
            </td>
            <td className={TD_NUM}>{e.commissionPercent}%</td>
            <FigureCells row={e} />
          </tr>
        ))}
    </>
  );
}

/**
 * "Hoa hồng theo phim": per film the % of its contract, the unlocks of the episodes the studio delivered, the Xu chính
 * members paid, the refunds, the revenue the commission is worked out on and the commission; episodes on demand.
 */
export function CommissionTable({ films }: { films: FilmCommission[] }) {
  const total = films.reduce<Figures>(
    (sum, f) => ({
      unlockCount: sum.unlockCount + f.unlockCount,
      grossVnd: sum.grossVnd + f.grossVnd,
      refundVnd: sum.refundVnd + f.refundVnd,
      netVnd: sum.netVnd + f.netVnd,
      commissionVnd: sum.commissionVnd + f.commissionVnd,
    }),
    { unlockCount: 0, grossVnd: 0, refundVnd: 0, netVnd: 0, commissionVnd: 0 },
  );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className={TH}>Phim</th>
            <th className={`${TH} text-right`}>% hoa hồng</th>
            <th className={`${TH} text-right`}>Lượt mở khóa</th>
            <th className={`${TH} text-right`}>Doanh thu mở khóa tập</th>
            <th className={`${TH} text-right`}>Hoàn trả</th>
            <th className={`${TH} text-right`}>Doanh thu tính hoa hồng</th>
            <th className={`${TH} text-right`}>Hoa hồng</th>
          </tr>
        </thead>
        <tbody>
          {films.map((f) => (
            <FilmRows key={f.movieId} film={f} />
          ))}
        </tbody>
        {films.length > 0 && (
          <tfoot>
            <tr className="border-t-2 border-border font-semibold">
              <td className={TD} colSpan={2}>
                Tổng cộng
              </td>
              <FigureCells row={total} strong />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
