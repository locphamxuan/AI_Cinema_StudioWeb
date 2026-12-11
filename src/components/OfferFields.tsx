'use client';

import { parseCostVnd, parseSharePercent } from '@/lib/domain/contract';
import { formatVnd } from '@/lib/format';
import type { ShareLimits } from '@/lib/api/types';
import { INPUT } from './ui';

const HINT_OK = 'block text-xs text-muted';
const HINT_BAD = 'block text-xs text-red-600 dark:text-red-300';

export interface OfferText {
  cost: string;
  svod: string;
  tvod: string;
}

/** The cost and the two revenue shares the studio proposes, negotiated together (11/12/2026). */
export function OfferFields({ value, limits, onChange }: { value: OfferText; limits: ShareLimits; onChange: (value: OfferText) => void }) {
  const cost = value.cost ? parseCostVnd(value.cost) : null;
  const shares = [
    { key: 'svod', name: 'svodSharePercent', label: 'Chia doanh thu gói Tháng (%)', max: limits.max.svodSharePercent },
    { key: 'tvod', name: 'tvodSharePercent', label: 'Chia doanh thu mở khóa tập (%)', max: limits.max.tvodSharePercent },
  ] as const;
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="block space-y-1.5 text-sm">
        <span className="block text-xs font-semibold text-muted">Giá sản xuất (VND, tròn nghìn đồng)</span>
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
      {shares.map((share) => {
        const parsed = parseSharePercent(value[share.key], share.max);
        return (
          <label key={share.key} className="block space-y-1.5 text-sm">
            <span className="block text-xs font-semibold text-muted">{share.label}</span>
            <input
              name={share.name}
              inputMode="numeric"
              autoComplete="off"
              required
              value={value[share.key]}
              onChange={(event) => onChange({ ...value, [share.key]: event.target.value })}
              className={INPUT}
              aria-invalid={!parsed.ok}
            />
            <span className={parsed.ok ? HINT_OK : HINT_BAD}>{parsed.ok ? `Từ 0 đến ${share.max}%.` : parsed.message}</span>
          </label>
        );
      })}
    </div>
  );
}
