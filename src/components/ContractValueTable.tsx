import type { ContractValue } from '@/lib/api/finance-types';
import { formatVnd } from '@/lib/format';
import { Badge, TD, TD_NUM, TH } from './ui';

/** How many episodes of the film AI Cinema approved, out of all of them. */
function Progress({ approved, total }: { approved: number; total: number }) {
  const share = total > 0 ? Math.min(1, approved / total) : 0;
  return (
    <div className="min-w-28 space-y-1">
      <span className="block text-xs tabular-nums">
        {approved}/{total} tập đã duyệt
      </span>
      <div className="h-1.5 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
        <span className="block h-full rounded-full" style={{ width: `${share * 100}%`, backgroundColor: 'var(--chart-3)' }} />
      </div>
    </div>
  );
}

/**
 * "Giá trị hợp đồng" (owner 12/12/2026): each signed contract, what the studio earns from it and whether AI Cinema has
 * approved every episode of the film, which makes the value due. The value is paid once, outside the system.
 */
export function ContractValueTable({ contracts }: { contracts: ContractValue[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className={TH}>Phim</th>
            <th className={TH}>Vòng hợp đồng</th>
            <th className={`${TH} text-right`}>Giá trị hợp đồng</th>
            <th className={`${TH} text-right`}>Được hưởng</th>
            <th className={TH}>Tiến độ duyệt</th>
            <th className={TH}>Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {contracts.map((c) => (
            <tr key={c.id} className="border-b border-border last:border-0">
              <td className={TD}>
                <span className="font-semibold">{c.project.movie.title}</span>
                <span className="block text-xs text-muted">
                  {c.commissionPercent === null ? 'Không có hoa hồng mở khóa tập' : `Hoa hồng mở khóa tập ${c.commissionPercent}%`}
                </span>
              </td>
              <td className={`${TD} whitespace-nowrap`}>Vòng {c.round}</td>
              <td className={TD_NUM}>{formatVnd(c.costVnd)}</td>
              <td className={TD_NUM}>
                <span className="font-semibold">{formatVnd(c.valueVnd)}</span>
                {c.replaced && (
                  <span className="block text-xs font-normal text-amber-700 dark:text-amber-300">Đã bị thay hãng phim, chỉ hưởng phần đã chi</span>
                )}
              </td>
              <td className={TD}>
                <Progress approved={c.approvedEpisodes} total={c.totalEpisodes} />
              </td>
              <td className={TD}>
                {c.earned ? <Badge tone="done">Đủ điều kiện thanh toán</Badge> : <Badge tone="waiting">Chờ AI Cinema duyệt phim</Badge>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
