import { expect, test } from './fixtures';

test('ST-STUDIO-20 reads its revenue share and statements, downloads one and acknowledges it', async ({ loggedIn: page }) => {
  await page.getByRole('link', { name: 'Tài chính', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tài chính', level: 1 })).toBeVisible();
  await expect(page.getByText('1 bảng kê đang chờ Hãng phim xác nhận.')).toBeVisible();
  await expect(page.getByLabel('Phí sản xuất cố định').getByText('Phố đêm')).toBeVisible();
  // The charts: each month's share stacked by source, and how much of it was received.
  const months = page.getByRole('region', { name: 'Doanh thu được chia theo tháng' });
  await months.getByLabel(/^Tháng 11\/2026: gói Tháng 1\.000\.000 VND, mở khóa tập 500\.000 VND$/).hover();
  await expect(months.getByRole('tooltip')).toContainText('Phải trả1.500.000 VND');
  await expect(page.getByRole('img', { name: 'Doanh thu được chia: đã nhận 69%' })).toBeVisible();

  await page.getByRole('link', { name: 'Tháng 11/2026' }).click();
  await expect(page.getByRole('heading', { name: 'Bảng kê doanh thu', level: 1 })).toBeVisible();
  // Totals per episode only: never a member's data (privacy).
  await expect(page.getByText('40 lượt mở khóa')).toBeVisible();
  await expect(page.getByText('Tập 1 · Đèn đường · HĐ AIC-2026-0B6F0C1E-R1')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Tải bảng kê (PDF)' }).click();
  expect((await download).suggestedFilename()).toBe('bang-ke-SK-202611-0B6F0C1E.pdf');

  await page.getByRole('button', { name: 'Xác nhận bảng kê' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();
  await expect(page.getByRole('status')).toContainText('Đã xác nhận bảng kê.');
  await page.reload();
  await expect(page.getByText('Đã xác nhận', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xác nhận bảng kê' })).toHaveCount(0);
});

test('ST-STUDIO-21 disputes a statement with a reason, which holds its payment', async ({ loggedIn: page }) => {
  await page.goto('/finance');
  await page.getByRole('link', { name: 'Tháng 11/2026' }).click();
  await page.getByRole('button', { name: 'Gửi khiếu nại' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('ít nhất 10 ký tự');
  await page.getByLabel('Lý do khiếu nại (nếu không đồng ý)').fill('Số lượt mở khóa tập 1 thấp hơn số liệu của chúng tôi');
  await page.getByRole('button', { name: 'Gửi khiếu nại' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Gửi khiếu nại' }).click();
  await expect(page.getByRole('status')).toContainText('Đã gửi khiếu nại');
  await page.reload();
  await expect(page.getByText('Đang khiếu nại')).toBeVisible();
  await expect(page.getByText('Tạm giữ chờ giải quyết khiếu nại')).toBeVisible();
  await expect(page.getByText('Đang chờ AI Cinema trả lời.')).toBeVisible();
});
