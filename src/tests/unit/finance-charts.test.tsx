// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CommissionByFilmChart, ReceivedCharts } from '@/components/FinanceCharts';
import type { FilmCommission } from '@/lib/api/finance-types';

const film = (movieTitle: string, commissionVnd: number, paidVnd: number) =>
  ({ movieId: movieTitle, movieTitle, commissionVnd, paidVnd, outstandingVnd: Math.max(0, commissionVnd - paidVnd) }) as FilmCommission;

describe('finance charts', () => {
  it('shows each film commission received and still to receive, largest first, without films earning nothing', () => {
    render(<CommissionByFilmChart films={[film('Bến Xưa', 200_000, 200_000), film('Mưa', 500_000, 100_000), film('Trống', 0, 0)]} />);

    const bars = screen.getAllByRole('listitem').filter((li) => li.hasAttribute('aria-label'));
    expect(bars.map((li) => li.getAttribute('aria-label'))).toEqual([
      'Mưa: hoa hồng 500.000 VND, đã nhận 100.000 VND, còn chờ 400.000 VND',
      'Bến Xưa: hoa hồng 200.000 VND, đã nhận 200.000 VND, còn chờ 0 VND',
    ]);
  });

  it('says so before any unlock earned a commission', () => {
    render(<CommissionByFilmChart films={[]} />);
    expect(screen.getByText('Chưa có lượt mở khóa tập nào tính hoa hồng.')).toBeInTheDocument();
  });

  it('shows how much was received, and 0% when nothing is owed yet', () => {
    render(<ReceivedCharts commission={{ paidVnd: 750_000, commissionVnd: 1_000_000 }} fees={{ paidVnd: 0, payableVnd: 0 }} />);

    expect(screen.getByRole('img', { name: 'Hoa hồng mở khóa tập: đã nhận 75%' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Phí sản xuất cố định: đã nhận 0%' })).toBeInTheDocument();
    expect(screen.getByText('250.000 VND')).toBeInTheDocument();
  });
});
