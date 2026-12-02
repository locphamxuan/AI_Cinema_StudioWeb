import { FAKE_API_URL } from './env';
import { expect, logIn, test } from './fixtures';

/** "Phố đêm" of the fake API seed: in production, contract signed by both sides. */
const PRODUCING = '0b6f0c1e-3333-4a6b-9c55-000000000003';

test('a project AI Cinema stopped is shown plainly, with no way to deliver to it', async ({ page, request }) => {
  const stop = await request.post(`${FAKE_API_URL}/__test/projects/${PRODUCING}/stop`, { data: { reason: 'Hết ngân sách' } });
  expect(stop.status()).toBe(204);
  await logIn(page);

  await page.getByRole('link', { name: 'Thông báo', exact: true }).click();
  await expect(page).toHaveURL(/\/notifications$/);
  const list = page.locator('#notifications');
  const item = list.getByRole('listitem').filter({ hasText: 'Dự án phim "Phố đêm" đã bị dừng' });
  await expect(item.getByText('Dự án đã dừng', { exact: true })).toBeVisible();
  await expect(item.getByText('Lý do: Hết ngân sách')).toBeVisible();
  await item.getByRole('button', { name: 'Xem chi tiết' }).click();

  await expect(page).toHaveURL(new RegExp(`/projects/${PRODUCING}$`));
  await expect(page.getByRole('heading', { name: 'Phố đêm', level: 1 })).toBeVisible();
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: 'AI Cinema đã dừng dự án này.' })).toContainText(
    'Lý do: Hết ngân sách',
  );
  await expect(page.getByRole('link', { name: /Nộp phim|Nộp lại phim/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Xử lý lại' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /poster/ })).toHaveCount(0);
  await expect(page.getByText('Dự án đã dừng, không nộp phim được nữa.').first()).toBeVisible();

  await page.getByRole('link', { name: 'Tất cả dự án' }).click();
  await expect(page.getByRole('link', { name: /Phố đêm/ })).toContainText('Đã dừng');
});
