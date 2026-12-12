// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CommissionByFilmChart, ContractValueChart, RevenueVsCommissionChart } from '@/components/FinanceCharts';
import type { FilmCommission } from '@/lib/api/finance-types';

const film = (movieTitle: string, netVnd: number, commissionVnd: number) =>
  ({ movieId: movieTitle, movieTitle, netVnd, commissionVnd, episodes: [] }) as unknown as FilmCommission;

const bars = () =>
  screen
    .getAllByRole('listitem')
    .filter((li) => li.hasAttribute('aria-label'))
    .map((li) => li.getAttribute('aria-label'));

describe('finance charts', () => {
  it('draws the commission of each film, largest first, without films earning nothing', () => {
    render(<CommissionByFilmChart films={[film('Bến Xưa', 1_000_000, 200_000), film('Mưa', 2_000_000, 500_000), film('Trống', 0, 0)]} />);
    expect(bars()).toEqual(['Mưa: hoa hồng 500.000 VND', 'Bến Xưa: hoa hồng 200.000 VND']);
  });

  it('sets the unlock revenue of each film next to its commission', () => {
    render(<RevenueVsCommissionChart films={[film('Mưa', 2_000_000, 500_000), film('Trống', 0, 0)]} />);
    expect(bars()).toEqual(['Mưa: doanh thu tính hoa hồng 2.000.000 VND, hoa hồng 500.000 VND']);
    expect(screen.getByText('Doanh thu tính hoa hồng')).toBeInTheDocument();
  });

  it('says so before any unlock earned a commission', () => {
    render(
      <>
        <CommissionByFilmChart films={[]} />
        <RevenueVsCommissionChart films={[]} />
      </>,
    );
    expect(screen.getAllByText('Chưa có lượt mở khóa tập nào tính hoa hồng.')).toHaveLength(2);
  });

  it('splits the contract values into earned and awaiting approval', () => {
    render(<ContractValueChart earnedVnd={100_000_000} pendingVnd={300_000_000} />);
    expect(screen.getByRole('img', { name: 'Giá trị hợp đồng: 25% đã đủ điều kiện thanh toán' })).toBeInTheDocument();
    expect(screen.getByText('100.000.000 VND')).toBeInTheDocument();
    expect(screen.getByText('300.000.000 VND')).toBeInTheDocument();
    expect(screen.getByText('Tổng 400.000.000 VND')).toBeInTheDocument();
  });

  it('says so while no contract was signed', () => {
    render(<ContractValueChart earnedVnd={0} pendingVnd={0} />);
    expect(screen.getByText('Chưa có hợp đồng nào đã ký.')).toBeInTheDocument();
  });
});
