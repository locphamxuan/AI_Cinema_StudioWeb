// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MonthlyShareChart, ReceivedCharts } from '@/components/FinanceCharts';
import type { Statement } from '@/lib/api/finance-types';

const statement = (period: string, svodShareVnd: number, tvodShareVnd: number) =>
  ({ id: period, period, svodShareVnd, tvodShareVnd, totalDueVnd: svodShareVnd + tvodShareVnd }) as Statement;

describe('finance charts', () => {
  it('stacks each month by source, oldest first, and details the month under the pointer', () => {
    render(<MonthlyShareChart statements={[statement('2026-11', 1_000_000, 500_000), statement('2026-10', 900_000, 0)]} />);

    const months = screen.getAllByRole('listitem').filter((li) => li.hasAttribute('aria-label'));
    expect(months.map((li) => li.getAttribute('aria-label'))).toEqual([
      'Tháng 10/2026: gói Tháng 900.000 VND, mở khóa tập 0 VND',
      'Tháng 11/2026: gói Tháng 1.000.000 VND, mở khóa tập 500.000 VND',
    ]);
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.mouseEnter(months[1]);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Phải trả1.500.000 VND');
    fireEvent.mouseLeave(months[1]);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('shows how much was received, and 0% when nothing is owed yet', () => {
    render(<ReceivedCharts share={{ paidVnd: 750_000, totalDueVnd: 1_000_000 }} fees={{ paidVnd: 0, costVnd: 0 }} />);

    expect(screen.getByRole('img', { name: 'Doanh thu được chia: đã nhận 75%' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Phí sản xuất cố định: đã nhận 0%' })).toBeInTheDocument();
    expect(screen.getByText('250.000 VND')).toBeInTheDocument();
  });
});
