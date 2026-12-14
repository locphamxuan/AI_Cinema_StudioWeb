// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CommissionTrend, OverviewTrend, monthChange, monthTick } from '@/components/FinanceTrend';
import type { CommissionMonth } from '@/lib/api/finance-types';

const month = (period: string, commissionVnd: number, unlockCount = 0): CommissionMonth => ({ period, commissionVnd, unlockCount, netVnd: commissionVnd * 5 });

describe('finance trend cards (14/12/2026)', () => {
  it('compares this month with the last one, and says so when last month earned nothing', () => {
    expect(monthChange([month('2026-11', 200_000), month('2026-12', 250_000)], (m) => m.commissionVnd)).toBe(25);
    expect(monthChange([month('2026-11', 200_000), month('2026-12', 100_000)], (m) => m.commissionVnd)).toBe(-50);
    expect(monthChange([month('2026-11', 0), month('2026-12', 100_000)], (m) => m.commissionVnd)).toBeNull();
  });

  it('names January with its year on the axis', () => {
    expect(monthTick('2026-12')).toBe('T12');
    expect(monthTick('2027-01')).toBe('T1/27');
  });

  it('shows the total commission, its change and a bar a month', () => {
    render(<CommissionTrend totalVnd={712_000} netVnd={3_560_000} months={[month('2026-11', 200_000), month('2026-12', 380_000)]} />);
    expect(screen.getByText('712.000 VND')).toBeInTheDocument();
    expect(screen.getByText(/↑ 90%/)).toBeInTheDocument();
    expect(screen.getByText(/Trên 3.560.000 VND doanh thu mở khóa tập · tháng này 380.000 VND/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Hoa hồng từng tháng trong 12 tháng gần nhất' })).toBeInTheDocument();
  });

  it('shows the key figures and the unlocks of each month', () => {
    render(<OverviewTrend figures={[{ label: 'Lượt mở khóa tập', value: '50' }]} months={[month('2026-11', 0, 20), month('2026-12', 0, 30)]} />);
    expect(screen.getByText('Lượt mở khóa tập')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Lượt mở khóa tập từng tháng trong 12 tháng gần nhất' })).toBeInTheDocument();
  });
});
