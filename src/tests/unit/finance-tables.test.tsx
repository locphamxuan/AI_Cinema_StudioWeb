// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CommissionTable } from '@/components/CommissionTable';
import { ContractValueTable } from '@/components/ContractValueTable';
import type { ContractValue, EpisodeCommission, FilmCommission } from '@/lib/api/finance-types';

const episode = (n: number, commissionVnd: number): EpisodeCommission => ({
  episodeId: `e${n}`,
  episodeNumber: n,
  seasonNumber: 1,
  seasonEpisodeNumber: n,
  multiSeason: false,
  episodeTitle: `Tựa ${n}`,
  commissionPercent: 25,
  contractId: 'c1',
  unlockCount: 10,
  grossVnd: 1_200_000,
  refundVnd: 200_000,
  netVnd: 1_000_000,
  commissionVnd,
});

const film: FilmCommission = {
  movieId: 'm1',
  movieTitle: 'Phố đêm',
  studioId: 's1',
  studioName: 'Lumen Studio',
  commissionPercents: [25],
  unlockCount: 10,
  grossVnd: 1_200_000,
  refundVnd: 200_000,
  netVnd: 1_000_000,
  commissionVnd: 250_000,
  episodes: [episode(1, 250_000)],
};

const contract = (fields: Partial<ContractValue>): ContractValue => ({
  id: 'c1',
  round: 2,
  createdAt: '2026-11-07T03:00:00.000Z',
  commissionPercent: 25,
  costVnd: 170_000_000,
  valueVnd: 170_000_000,
  replaced: false,
  approvedEpisodes: 1,
  totalEpisodes: 2,
  earned: false,
  studio: { id: 's1', name: 'Lumen Studio' },
  project: { id: 'm1', movie: { title: 'Phố đêm' } },
  ...fields,
});

const rowOf = (title: string) => screen.getAllByRole('row').find((row) => within(row).queryByText(title)) as HTMLElement;

describe('commission table', () => {
  it('shows each film with the revenue after refunds, and its episodes once the film is opened', async () => {
    render(<CommissionTable films={[film]} />);
    expect(screen.getByRole('columnheader', { name: 'Doanh thu tính hoa hồng' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Hoàn trả' })).not.toBeInTheDocument();
    expect(within(rowOf('Phố đêm')).getByText('1.000.000 VND')).toBeInTheDocument();
    expect(screen.queryByText('Tập 1 · Tựa 1')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Phố đêm' }));
    expect(screen.getByText('Tập 1 · Tựa 1')).toBeInTheDocument();
    expect(within(rowOf('Tổng cộng')).getByText('1.000.000 VND')).toBeInTheDocument();
  });

  it('numbers the episodes of a multi-season film within their season', async () => {
    const second = { ...episode(4, 90_000), seasonNumber: 2, seasonEpisodeNumber: 1, multiSeason: true };
    render(<CommissionTable films={[{ ...film, episodes: [{ ...episode(1, 250_000), multiSeason: true }, second] }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Phố đêm' }));
    expect(screen.getByText('Mùa 1 · Tập 1 · Tựa 1')).toBeInTheDocument();
    expect(screen.getByText('Mùa 2 · Tập 1 · Tựa 4')).toBeInTheDocument();
  });

  it('adds the films up', () => {
    render(<CommissionTable films={[film, { ...film, movieId: 'm2', movieTitle: 'Gió bấc', commissionVnd: 80_000 }]} />);
    expect(within(rowOf('Tổng cộng')).getByText('330.000 VND')).toBeInTheDocument();
  });
});

describe('contract value table', () => {
  it('says which values are due and which wait for the film to be approved', () => {
    render(
      <ContractValueTable
        contracts={[contract({}), contract({ id: 'c2', earned: true, approvedEpisodes: 2, project: { id: 'm2', movie: { title: 'Gió bấc' } } })]}
      />,
    );
    const waiting = within(rowOf('Phố đêm'));
    expect(waiting.getByText('Vòng 2')).toBeInTheDocument();
    expect(waiting.getByText('1/2 tập đã duyệt')).toBeInTheDocument();
    expect(waiting.getByText('Chờ AI Cinema duyệt phim')).toBeInTheDocument();
    expect(within(rowOf('Gió bấc')).getByText('Đủ điều kiện thanh toán')).toBeInTheDocument();
  });

  it('marks a replaced studio, which earns only the part spent on it', () => {
    render(<ContractValueTable contracts={[contract({ replaced: true, earned: true, valueVnd: 50_000_000, commissionPercent: null })]} />);
    const row = within(rowOf('Phố đêm'));
    expect(row.getByText('170.000.000 VND')).toBeInTheDocument();
    expect(row.getByText('50.000.000 VND')).toBeInTheDocument();
    expect(row.getByText('Đã bị thay hãng phim, chỉ hưởng phần đã chi')).toBeInTheDocument();
    expect(row.getByText('Không có hoa hồng mở khóa tập')).toBeInTheDocument();
  });
});
