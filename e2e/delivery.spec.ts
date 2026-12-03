import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const episodeCard = (page: Page, title: string) =>
  page.locator('article').filter({ has: page.getByRole('heading', { name: new RegExp(title) }) });

test.beforeEach(async ({ loggedIn: page }) => {
  await page.getByRole('link', { name: 'Dự án', exact: true }).click();
  await page.getByRole('link', { name: /Phố đêm/ }).click();
  await expect(page.getByRole('heading', { name: 'Phố đêm', level: 1 })).toBeVisible();
});

test('delivers the film of an episode as a file only, with the AI Disclosure', async ({ page }) => {
  await episodeCard(page, 'Đèn đường').getByRole('link', { name: /Nộp phim/ }).click();
  await expect(page.getByLabel(/Link tệp video/)).toHaveCount(0);
  await expect(page.getByLabel(/Link HLS/)).toHaveCount(0);
  await page.getByLabel('Tệp phim').setInputFiles({ name: 'tap-1.mp4', mimeType: 'video/mp4', buffer: Buffer.from('fake-mp4') });
  await page.getByLabel('Hình ảnh động / video').check();
  await page.getByLabel(/không dùng hình ảnh, giọng nói/).check();
  await page.getByLabel(/không dùng tư liệu có bản quyền/).check();
  await page.getByLabel('Loại nhãn AI đề xuất').selectOption('AI_GENERATED');
  await page.getByRole('button', { name: /Nộp phim cho AI Cinema/ }).click();
  await expect(page.getByRole('dialog')).toContainText('tap-1.mp4');
  await page.getByRole('dialog').getByRole('button', { name: 'Nộp phim' }).click();
  await expect(page.getByRole('status')).toContainText('Đã nộp phim cho AI Cinema. AI Cinema đang xử lý video.');

  await page.getByRole('link', { name: 'Về trang dự án' }).click();
  const card = episodeCard(page, 'Đèn đường');
  await expect(card).toContainText('bản 1');
  await expect(card).toContainText('Đang chờ xử lý');
});

test('refuses an incomplete delivery before sending it', async ({ page }) => {
  await episodeCard(page, 'Đèn đường').getByRole('link', { name: /Nộp phim/ }).click();
  await page.getByRole('button', { name: /Nộp phim cho AI Cinema/ }).click();
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(5);
});

test('uploads an MP4 file through the forwarding route', async ({ page }) => {
  await episodeCard(page, 'Đèn đường').getByRole('link', { name: /Nộp phim/ }).click();
  await page.getByLabel('Tệp phim').setInputFiles({ name: 'tap-1.mp4', mimeType: 'video/mp4', buffer: Buffer.from('fake-mp4') });
  await expect(page.getByText('Đã chọn tap-1.mp4 (8 B).')).toBeVisible();
  await page.getByLabel('Hình ảnh động / video').check();
  await page.getByLabel(/không dùng hình ảnh, giọng nói/).check();
  await page.getByLabel(/không dùng tư liệu có bản quyền/).check();
  await page.getByLabel('Loại nhãn AI đề xuất').selectOption('AI_ASSISTED');
  await page.getByRole('button', { name: /Nộp phim cho AI Cinema/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Nộp phim' }).click();
  await expect(page.getByRole('status')).toContainText('Đã nộp phim cho AI Cinema. AI Cinema đang xử lý video.');
});

test('processes a failed delivery again', async ({ page }) => {
  const card = episodeCard(page, 'Mưa phố');
  await expect(card).toContainText('Lỗi xử lý: Không tải được tệp từ đường dẫn');
  await card.getByRole('button', { name: 'Xử lý lại' }).click();
  await page.getByRole('dialog', { name: 'Xử lý lại bản 1?' }).getByRole('button', { name: 'Xử lý lại' }).click();
  await expect(card).toContainText('Đang chờ xử lý');
  await expect(card.getByRole('button', { name: 'Xử lý lại' })).toHaveCount(0);
  await expect(card).not.toContainText('Lỗi xử lý:');
});

test('ST-STUDIO-23 refuses delivery while the contract still waits for a signature', async ({ page }) => {
  // "Hành trình ánh sáng" is still negotiating (round 2 not signed), so no film can be delivered for it.
  await page.getByRole('link', { name: 'Dự án', exact: true }).click();
  await page.getByRole('link', { name: /Hành trình ánh sáng/ }).click();
  await expect(page.getByRole('heading', { name: 'Hành trình ánh sáng', level: 1 })).toBeVisible();
  await expect(page.getByText('Chỉ nộp phim được khi hợp đồng đủ hai chữ ký.')).toBeVisible();
  // The episode is listed, but there is no way to submit a film before both signatures.
  await expect(page.getByRole('heading', { name: /Danh sách tập \(1\)/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Nộp phim/ })).toHaveCount(0);
});
