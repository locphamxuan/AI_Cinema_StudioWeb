import { expect, test } from './fixtures';

test('ST-STUDIO-20 reads its commission film by film, the fixed fees and the payments AI Cinema recorded', async ({ loggedIn: page }) => {
  await page.getByRole('link', { name: 'Tài chính', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tài chính', level: 1 })).toBeVisible();
  await expect(page.getByLabel('Phí sản xuất cố định').getByText('Phố đêm')).toBeVisible();
  await expect(page.getByLabel('Phí sản xuất cố định').getByText(/hoa hồng 25%/)).toBeVisible();
  // The charts: each film's commission received against still to receive, and the share of all of it received.
  const chart = page.getByRole('region', { name: 'Hoa hồng theo phim' });
  await expect(chart.getByLabel('Phố đêm: hoa hồng 500.000 VND, đã nhận 200.000 VND, còn chờ 300.000 VND')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Hoa hồng mở khóa tập: đã nhận 52%' })).toBeVisible();

  const table = page.getByRole('region', { name: 'Hoa hồng theo từng phim' });
  // Refunds after a payment leave the studio paid more than earned: the next commission makes up for it.
  await expect(table.getByText('Đã nhận dư 20.000 VND, trừ vào hoa hồng sau')).toBeVisible();
  // Totals per episode only: never a member's data (privacy).
  await table.getByText('Phố đêm').click();
  await expect(table.getByText('Tập 1 · Đèn đường · 40 lượt mở · 25%')).toBeVisible();

  const history = page.getByRole('region', { name: 'Lịch sử thanh toán' });
  await expect(history.getByText(/Hoa hồng phim "Phố đêm"/)).toBeVisible();
  await expect(page.getByText(/bảng kê/i)).toHaveCount(0);
});
