// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const router = { push: vi.fn(), refresh: vi.fn() };
let pathname = '/';
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => pathname,
  unstable_rethrow: (error: unknown) => {
    if (error instanceof Error && error.message.startsWith('NEXT_REDIRECT')) throw error;
  },
}));
vi.mock('@/app/actions/auth', () => ({ login: vi.fn(async () => ({})), logout: vi.fn() }));
const submitFilm = vi.fn();
vi.mock('@/lib/api/submit-film', () => ({ submitFilm: (...args: unknown[]) => submitFilm(...args) }));
import { resetUploads } from '@/lib/upload/uploads';

import LoginPage from '@/app/login/page';
import { LoginForm } from '@/components/LoginForm';
import { PortalHeader } from '@/components/PortalHeader';
import { SubmitFilmForm } from '@/components/SubmitFilmForm';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Guarded } from '@/components/ui';
import { ApiError } from '@/lib/api/http';

beforeEach(() => {
  router.push.mockClear();
  router.refresh.mockClear();
  submitFilm.mockReset();
  resetUploads();
});

describe('LoginForm', () => {
  it('shows why the studio has to log in again', () => {
    render(<LoginForm notice="Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Phiên đăng nhập đã hết hạn');
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
  });
});

describe('LoginPage', () => {
  const page = async (search: { expired?: string }) =>
    render(<ThemeProvider>{await LoginPage({ searchParams: Promise.resolve(search) })}</ThemeProvider>);

  it('logs the studio in with its email and password, with a way back to the AI Cinema login', async () => {
    await page({});
    expect(screen.getByRole('heading', { name: 'Cổng hãng phim', level: 1 })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Mật khẩu')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quay lại đăng nhập AI Cinema' })).toHaveAttribute('href', 'http://localhost:3000/login');
    expect(screen.getByRole('heading', { name: 'Cổng hãng phim' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says when the session ended', async () => {
    await page({ expired: '1' });
    expect(screen.getByRole('alert')).toHaveTextContent('Phiên đăng nhập đã hết hạn');
  });
});

describe('PortalHeader', () => {
  it('marks the section of the current page', () => {
    pathname = '/projects/p1/episodes/e1';
    render(<PortalHeader studioName="Lumen Studio" />);
    expect(screen.getByText('Lumen Studio')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Dự án/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /Tổng quan/ })).not.toHaveAttribute('aria-current');
  });

  it('marks the overview only on its own page', () => {
    pathname = '/';
    render(<PortalHeader studioName="Lumen Studio" />);
    expect(screen.getByRole('link', { name: /Tổng quan/ })).toHaveAttribute('aria-current', 'page');
  });
});

async function fillDisclosure() {
  await userEvent.click(screen.getByLabelText('Hình ảnh động / video'));
  await userEvent.click(screen.getByLabelText(/không dùng hình ảnh, giọng nói/));
  await userEvent.click(screen.getByLabelText(/không dùng tư liệu có bản quyền/));
  await userEvent.selectOptions(screen.getByRole('combobox'), 'AI_GENERATED');
}

describe('SubmitFilmForm', () => {
  it('lists every missing part before sending', async () => {
    render(<SubmitFilmForm projectId="p1" episodeId="e1" />);
    await userEvent.click(screen.getByRole('button', { name: /Nộp phim cho AI Cinema/ }));
    expect(screen.getAllByRole('alert')).toHaveLength(5);
    expect(submitFilm).not.toHaveBeenCalled();
  });

  it('uploads the film with the AI Disclosure and offers the way back to the project', async () => {
    submitFilm.mockResolvedValue({ ok: true });
    render(<SubmitFilmForm projectId="p1" episodeId="e1" />);
    expect(screen.queryByLabelText(/Link HLS/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Link tệp video/)).not.toBeInTheDocument();
    await userEvent.upload(screen.getByLabelText('Tệp phim'), new File(['x'], 'tap-1.mp4', { type: 'video/mp4' }));
    await fillDisclosure();
    await userEvent.click(screen.getByRole('button', { name: /Nộp phim cho AI Cinema/ }));
    const dialog = screen.getByRole('dialog', { name: 'Nộp phim cho AI Cinema?' });
    expect(dialog).toHaveTextContent('tap-1.mp4');
    expect(dialog).toHaveTextContent('Nội dung do AI tạo ra');
    expect(submitFilm).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Nộp phim' }));
    expect(submitFilm).toHaveBeenCalledWith(
      'e1',
      expect.objectContaining({
        proposedLabelType: 'AI_GENERATED',
        disclosure: { aiGeneratedParts: ['video'], noRealPersonLikeness: true, noCopyrightedMaterial: true },
      }),
      expect.any(Function),
    );
    expect(await screen.findByRole('status')).toHaveTextContent('Đã nộp phim cho AI Cinema. AI Cinema đang xử lý video.');
    expect(screen.getByRole('link', { name: 'Về trang dự án' })).toHaveAttribute('href', '/projects/p1');
    // Refreshing would swap the confirmation for the closed-episode notice of the page.
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it('keeps the upload and its progress when the page is left and opened again', async () => {
    let progress: (percent: number) => void = () => undefined;
    let finish: (value: { ok: true }) => void = () => undefined;
    submitFilm.mockImplementation((_id: string, _input: unknown, onProgress: (percent: number) => void) => {
      progress = onProgress;
      return new Promise((resolve) => (finish = resolve));
    });
    const first = render(<SubmitFilmForm projectId="p1" episodeId="e1" />);
    await userEvent.upload(screen.getByLabelText('Tệp phim'), new File(['x'], 'tap-1.mp4', { type: 'video/mp4' }));
    await fillDisclosure();
    await userEvent.click(screen.getByRole('button', { name: /Nộp phim cho AI Cinema/ }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Nộp phim' }));
    act(() => progress(14));
    expect(screen.getByText(/Đang tải lên 14%/)).toBeInTheDocument();
    first.unmount();

    render(<SubmitFilmForm projectId="p1" episodeId="e1" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '14');
    act(() => progress(60));
    expect(screen.getByText(/Đang tải lên 60%/)).toBeInTheDocument();
    await act(async () => finish({ ok: true }));
    expect(screen.getByRole('status')).toHaveTextContent('Đã nộp phim cho AI Cinema.');
    expect(submitFilm).toHaveBeenCalledTimes(1);
  });

  it('sends the studio to the login page when its session ended', async () => {
    submitFilm.mockResolvedValue({ ok: false, status: 401, error: 'Phiên đăng nhập đã hết hạn' });
    render(<SubmitFilmForm projectId="p1" episodeId="e1" />);
    await userEvent.upload(screen.getByLabelText('Tệp phim'), new File(['x'], 'tap-1.mp4', { type: 'video/mp4' }));
    await fillDisclosure();
    await userEvent.click(screen.getByRole('button', { name: /Nộp phim cho AI Cinema/ }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Nộp phim' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Phiên đăng nhập đã hết hạn');
    expect(router.push).toHaveBeenCalledWith('/login?expired=1');
  });
});

describe('SubmitFilmForm upload', () => {
  it('shows the chosen file and refuses one that is not MP4/MOV', async () => {
    render(<SubmitFilmForm projectId="p1" episodeId="e1" />);
    expect(screen.getByText(/tối đa 2 GB/)).toBeInTheDocument();
    await userEvent.upload(screen.getByLabelText('Tệp phim'), new File(['x'], 'tap.webm', { type: 'video/webm' }), { applyAccept: false });
    expect(screen.getByText('Đã chọn tap.webm (1 B).')).toBeInTheDocument();
    await fillDisclosure();
    await userEvent.click(screen.getByRole('button', { name: /Nộp phim cho AI Cinema/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('Tệp phim phải là MP4, M4V hoặc MOV.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Guarded', () => {
  it('shows the loaded content', async () => {
    render(await Guarded({ load: async () => <p>Nội dung</p> }));
    expect(screen.getByText('Nội dung')).toBeInTheDocument();
  });

  it('shows an API error instead of crashing the page', async () => {
    render(await Guarded({ load: async () => Promise.reject(new ApiError(404, 'NOT_FOUND', 'Movie project not found')) }));
    expect(screen.getByRole('alert')).toHaveTextContent('Không tìm thấy dự án phim.');
  });

  it('lets a redirect through', async () => {
    await expect(Guarded({ load: async () => Promise.reject(new Error('NEXT_REDIRECT;/login')) })).rejects.toThrow('NEXT_REDIRECT');
  });
});

describe('ThemeToggle', () => {
  it('switches dark class on document root when toggled', async () => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Chuyển đổi giao diện sáng / tối' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
