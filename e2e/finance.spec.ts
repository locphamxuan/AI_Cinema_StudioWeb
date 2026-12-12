import { expect, test } from './fixtures';

test('ST-STUDIO-20 reads its commission film by film and the value of its contracts, with no payment shown', async ({ loggedIn: page }) => {
  await page.getByRole('link', { name: 'Tài chính', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tài chính', level: 1 })).toBeVisible();
  await expect(page.getByText('Trên 2.400.000 VND doanh thu mở khóa tập')).toBeVisible();

  // The charts: commission by film, the revenue it is worked out on, and the contract values earned or pending.
  const byFilm = page.getByRole('region', { name: 'Hoa hồng theo phim', exact: true });
  await expect(byFilm.getByLabel('Phố đêm: hoa hồng 500.000 VND')).toBeVisible();
  const revenue = page.getByRole('region', { name: 'Doanh thu mở khóa và hoa hồng' });
  await expect(revenue.getByLabel('Gió bấc: doanh thu tính hoa hồng 400.000 VND, hoa hồng 80.000 VND')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Giá trị hợp đồng: 23% đã đủ điều kiện thanh toán' })).toBeVisible();

  // Totals per episode only: never a member's data (privacy).
  const commissions = page.getByRole('region', { name: 'Hoa hồng theo từng phim' });
  await commissions.getByRole('button', { name: 'Phố đêm' }).click();
  await expect(commissions.getByText('Tập 1 · Đèn đường')).toBeVisible();
  await expect(commissions.getByRole('row', { name: /Tổng cộng 50/ })).toContainText('580.000 VND');

  const contracts = page.getByRole('region', { name: 'Bảng giá trị hợp đồng' });
  await expect(contracts.getByRole('row', { name: /Phố đêm/ })).toContainText('Chờ AI Cinema duyệt phim');
  await expect(contracts.getByRole('row', { name: /Gió bấc/ })).toContainText('Đủ điều kiện thanh toán');

  // Payments are reconciled outside the system: nothing on the page says paid, owed or a fixed fee.
  await expect(page.getByText(/đã nhận|còn chờ nhận|còn nợ|đã thanh toán|phí sản xuất/i)).toHaveCount(0);
});
