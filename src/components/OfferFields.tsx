'use client';

import { parseCommissionPercent, parseCostVnd } from '@/lib/domain/contract';
import { formatVnd } from '@/lib/format';
import { INPUT } from './ui';

const HINT_OK = 'block text-xs text-muted';
const HINT_BAD = 'block text-xs text-red-600 dark:text-red-300';

export interface OfferText {
  cost: string;
  commission: string;
}

/** The cost and the commission on episode unlocks the studio proposes, negotiated together (11/12/2026). */
export function OfferFields({ value, onChange }: { value: OfferText; onChange: (value: OfferText) => void }) {
  const cost = value.cost ? parseCostVnd(value.cost) : null;
  const commission = parseCommissionPercent(value.commission);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block space-y-1.5 text-sm">
        <span className="block text-xs font-semibold text-muted">Giá trị hợp đồng (VND, tròn nghìn đồng)</span>
        <input
          name="costVnd"
          inputMode="numeric"
          autoComplete="off"
          required
          value={value.cost}
          onChange={(event) => onChange({ ...value, cost: event.target.value })}
          className={INPUT}
          placeholder="Ví dụ: 170.000.000"
          aria-invalid={cost ? !cost.ok : undefined}
        />
        {cost && <span className={cost.ok ? HINT_OK : HINT_BAD}>{cost.ok ? `= ${formatVnd(cost.value)}` : cost.message}</span>}
      </label>
      <label className="block space-y-1.5 text-sm">
        <span className="block text-xs font-semibold text-muted">Hoa hồng mở khóa tập (%)</span>
        <input
          name="commissionPercent"
          inputMode="numeric"
          autoComplete="off"
          required
          value={value.commission}
          onChange={(event) => onChange({ ...value, commission: event.target.value })}
          className={INPUT}
          aria-invalid={!commission.ok}
        />
        <span className={commission.ok ? HINT_OK : HINT_BAD}>
          {commission.ok ? 'Phần Xu chính thành viên trả để mở khóa các tập do Hãng phim nộp, từ 0 đến 100%.' : commission.message}
        </span>
      </label>
    </div>
  );
}
