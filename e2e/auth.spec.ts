import { expect, logIn, STUDIO, test } from './fixtures';

test('a visitor without a session lands on the login page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Cổng hãng phim' })).toBeVisible();
  // Another account type goes back to the AI Cinema login page.
  await expect(page.getByRole('link', { name: 'Quay lại đăng nhập AI Cinema' })).toHaveAttribute('href', /\/login$/);
});

test('a studio logs in and reaches its dashboard', async ({ page }) => {
  await logIn(page);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Xin chào, Lumen Studio' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Cần Hãng phim ký/ })).toContainText('2');
  await expect(page.getByRole('img', { name: /Cần Hãng phim ký: 2 dự án/ })).toBeVisible();
  await page.getByRole('link', { name: /Xem thông báo/ }).click();
  await expect(page).toHaveURL(/\/notifications$/);
  await expect(page.getByText('AI Cinema đề xuất giá mới')).toBeVisible();
});

test('a wrong password is refused with a clear message', async ({ page }) => {
  await logIn(page, STUDIO.email, 'sai-mat-khau');
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Email hoặc mật khẩu không đúng.');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel('Email')).toHaveValue(STUDIO.email);
});

test('logging out ends the session', async ({ loggedIn: page }) => {
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/contracts');
  await expect(page).toHaveURL(/\/login$/);
});

test('ST-STUDIO-06 the login page links back to the AI Cinema sign-in', async ({ page }) => {
  await page.goto('/login');
  // The link points at the AI Cinema web login (port 3000 by default), not this Studio Web /login.
  await expect(page.getByRole('link', { name: 'Quay lại đăng nhập AI Cinema' })).toHaveAttribute('href', /localhost:3000\/login$/);
});
