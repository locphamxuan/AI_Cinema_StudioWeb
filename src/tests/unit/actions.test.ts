import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const jar = new Map<string, string>();

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
  unstable_rethrow: (error: unknown) => {
    if (error instanceof Error && error.message.startsWith('REDIRECT')) throw error;
  },
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { login, logout } from '@/app/actions/auth';
import { actOnContract } from '@/app/actions/contracts';
import { retryDelivery } from '@/app/actions/deliveries';
import { saveProfile } from '@/app/actions/profile';

const form = (fields: Record<string, string>, file?: File) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  if (file) data.set('file', file);
  return data;
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const authSession = (role: string) => ({
  accessToken: 'acc',
  accessTokenExpiresIn: 1800,
  refreshToken: 'ref-ref-ref-ref-ref-ref',
  user: { id: 'u', email: 'x@y.z', fullName: 'X', role },
});

beforeEach(() => jar.clear());
afterEach(() => vi.unstubAllGlobals());

describe('login', () => {
  it('refuses an account that is not a studio and revokes its session', async () => {
    const fetchMock = vi.fn(async (url: string) => (url.endsWith('/auth/login') ? json(authSession('ADMIN')) : new Response(null, { status: 204 })));
    vi.stubGlobal('fetch', fetchMock);
    const state = await login({}, form({ email: 'admin@aicinema.com', password: 'pw' }));
    expect(state.error).toBe('Đây không phải tài khoản Hãng phim.');
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'http://localhost:3001/api/auth/login',
      'http://localhost:3001/api/auth/logout',
    ]);
    expect(jar.size).toBe(0);
  });

  it('still refuses a non-studio account when revoking its session fails', async () => {
    const fetchMock = vi.fn(async (url: string) => (url.endsWith('/auth/login') ? json(authSession('ADMIN')) : Promise.reject(new Error('offline'))));
    vi.stubGlobal('fetch', fetchMock);
    const state = await login({}, form({ email: 'admin@aicinema.com', password: 'pw' }));
    expect(state.error).toBe('Đây không phải tài khoản Hãng phim.');
  });

  it('stores the session of a studio account and goes to the overview', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(authSession('STUDIO'))));
    await expect(login({}, form({ email: 'studio@aicinema.com', password: 'pw' }))).rejects.toThrow('REDIRECT /');
    expect(jar.get('sw_access')).toBe('acc');
    expect(jar.get('sw_refresh')).toBe('ref-ref-ref-ref-ref-ref');
  });

  it('shows the API error of a wrong password', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } }, 401)));
    const state = await login({}, form({ email: 'studio@aicinema.com', password: 'bad' }));
    expect(state.error).toBe('Email hoặc mật khẩu không đúng.');
  });

  it('asks for both fields before calling the API, and explains any other refusal', async () => {
    const fetchMock = vi.fn(async () => json({ error: { code: 'INTERNAL', message: 'Down for maintenance' } }, 503));
    vi.stubGlobal('fetch', fetchMock);
    expect((await login({}, new FormData())).error).toBe('Vui lòng nhập email và mật khẩu.');
    expect(fetchMock).not.toHaveBeenCalled();
    const state = await login({}, form({ email: 'studio@aicinema.com', password: 'pw' }));
    expect(state.error).toBe('Lỗi máy chủ (503).');
  });
});

describe('logout', () => {
  it('ends the session at the API, clears the cookies and goes to the login page', async () => {
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(async () => Promise.reject(new Error('offline')));
    vi.stubGlobal('fetch', fetchMock);
    jar.set('sw_access', 'acc');
    jar.set('sw_refresh', 'ref');
    await expect(logout()).rejects.toThrow('REDIRECT /login');
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3001/api/auth/logout');
    expect(jar.size).toBe(0);
    fetchMock.mockClear();
    await expect(logout()).rejects.toThrow('REDIRECT /login');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('actOnContract', () => {
  const signedIn = () => {
    jar.set('sw_access', 'acc');
    jar.set('sw_expires', String(Date.now() + 600_000));
  };

  it('checks the cost before calling the API', async () => {
    signedIn();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const state = await actOnContract(
      {},
      form({ contractId: 'c1', action: 'propose', priceMode: 'other', costVnd: '1500', agree: 'on' }),
    );
    expect(state.error).toBe('Giá phải tròn nghìn đồng, ví dụ 170.000.000.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('needs the terms accepted', async () => {
    signedIn();
    const state = await actOnContract({}, form({ contractId: 'c1', action: 'sign' }));
    expect(state.error).toContain('đồng ý điều khoản');
  });

  it('explains in Vietnamese that the profile holds no signature image yet', async () => {
    signedIn();
    const body = {
      error: {
        code: 'BAD_REQUEST',
        message: 'Upload your signature image in your profile before signing a contract',
        details: { reason: 'SIGNATURE_IMAGE_MISSING' },
      },
    };
    vi.stubGlobal('fetch', vi.fn(async () => json(body, 400)));
    const state = await actOnContract({}, form({ contractId: 'c1', action: 'sign', agree: 'on' }));
    expect(state.error).toBe('Vui lòng tải ảnh chữ ký trong Hồ sơ pháp lý trước khi ký hợp đồng.');
  });

  it('signs at the budget without sending a cost', async () => {
    signedIn();
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => json({ id: 'c1' }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(
      actOnContract({}, form({ contractId: 'c1', action: 'propose', priceMode: 'budget', costVnd: '1500', agree: 'on' })),
    ).rejects.toThrow('REDIRECT /contracts?tab=waiting&notice=propose');
    expect(fetchMock.mock.calls[0][1]?.body).toBe('{}');
  });

  it('reloads the contracts when AI Cinema moved the round on meanwhile', async () => {
    signedIn();
    const stale = { error: { code: 'CONFLICT', message: 'Cannot sign a contract that is SUPERSEDED (expected ADMIN_COUNTERED)' } };
    vi.stubGlobal('fetch', vi.fn(async () => json(stale, 409)));
    await expect(actOnContract({}, form({ contractId: 'c1', action: 'sign', agree: 'on' }))).rejects.toThrow(
      'REDIRECT /contracts?tab=todo&notice=changed',
    );
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: { code: 'NOT_FOUND', message: 'Contract not found' } }, 404)));
    await expect(actOnContract({}, form({ contractId: 'c1', action: 'sign', agree: 'on' }))).rejects.toThrow(
      'REDIRECT /contracts?tab=todo&notice=changed',
    );
  });

  it('explains an incomplete legal profile in Vietnamese, naming the fields', async () => {
    signedIn();
    const body = {
      error: {
        code: 'CONFLICT',
        message: 'The studio legal profile is incomplete (taxCode, bankAccount); complete it before signing the contract',
        details: { reason: 'STUDIO_PROFILE_INCOMPLETE', studioId: '3f0c', missing: ['taxCode', 'bankAccount'] },
      },
    };
    vi.stubGlobal('fetch', vi.fn(async () => json(body, 409)));
    const state = await actOnContract({}, form({ contractId: 'c1', action: 'sign', agree: 'on' }));
    expect(state.error).toBe(
      'Hồ sơ pháp lý của Hãng phim còn thiếu: mã số thuế, số tài khoản. Hãy hoàn thiện hồ sơ pháp lý trước khi ký hợp đồng.',
    );
  });

  it('proposes another cost and reports the API refusal', async () => {
    signedIn();
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => json({ error: { code: 'CONFLICT', message: 'This project already has a contract' } }, 409));
    vi.stubGlobal('fetch', fetchMock);
    const state = await actOnContract(
      {},
      form({ contractId: 'c1', action: 'propose', priceMode: 'other', costVnd: '170.000.000', svodSharePercent: '20', tvodSharePercent: '25%', agree: 'on' }),
    );
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3001/api/studio-portal/contracts/c1/propose');
    expect(fetchMock.mock.calls[0][1]?.body).toBe(JSON.stringify({ costVnd: 170_000_000, svodSharePercent: 20, tvodSharePercent: 25 }));
    expect(state.error).toBe('Dự án đã có hợp đồng.');
  });

  it('counters with the cost and shares typed, and refuses a malformed request, a missing cost or share', async () => {
    signedIn();
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => json({ id: 'c2' }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(
      actOnContract({}, form({ contractId: 'c1', action: 'counter', costVnd: '160000000', svodSharePercent: '20', tvodSharePercent: '20', agree: 'on' })),
    ).rejects.toThrow('REDIRECT /contracts?tab=waiting&notice=counter');
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3001/api/studio-portal/contracts/c1/counter');
    expect(fetchMock.mock.calls[0][1]?.body).toBe(JSON.stringify({ costVnd: 160_000_000, svodSharePercent: 20, tvodSharePercent: 20 }));
    const missing = await actOnContract({}, form({ contractId: 'c1', action: 'counter', agree: 'on' }));
    expect(missing.error).toBe('Vui lòng nhập giá sản xuất.');
    const noShare = await actOnContract({}, form({ contractId: 'c1', action: 'counter', costVnd: '160000000', svodSharePercent: '2.5', agree: 'on' }));
    expect(noShare.error).toBe('Tỷ lệ chia là số nguyên từ 0.');
    expect((await actOnContract({}, new FormData())).error).toBe('Yêu cầu không hợp lệ.');
  });

  it('sends the studio to the login page without a session', async () => {
    await expect(actOnContract({}, form({ contractId: 'c1', action: 'sign', agree: 'on' }))).rejects.toThrow(
      'REDIRECT /login?expired=1',
    );
  });

  it('ends the session when the API refuses the token', async () => {
    signedIn();
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: { code: 'UNAUTHORIZED', message: 'Invalid token' } }, 401)));
    await expect(actOnContract({}, form({ contractId: 'c1', action: 'sign', agree: 'on' }))).rejects.toThrow(
      'REDIRECT /login?expired=1',
    );
    expect(jar.size).toBe(0);
  });
});

describe('retryDelivery', () => {
  const signedIn = () => {
    jar.set('sw_access', 'acc');
    jar.set('sw_expires', String(Date.now() + 600_000));
  };

  it('asks the API to process the failed delivery again', async () => {
    signedIn();
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => json({ id: 'm1', ingestStatus: 'PENDING' }));
    vi.stubGlobal('fetch', fetchMock);
    const state = await retryDelivery({}, form({ mediaAssetId: 'm1' }));
    expect(state.done).toContain('xử lý lại');
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3001/api/studio-portal/media-assets/m1/retry');
    expect(fetchMock.mock.calls[0][1]?.method).toBe('POST');
  });

  it('shows why the API refused, e.g. a newer delivery exists', async () => {
    signedIn();
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: { code: 'CONFLICT', message: 'A newer version was delivered; retry that one' } }, 409)));
    const state = await retryDelivery({}, form({ mediaAssetId: 'm1' }));
    expect(state.error).toBe('Đã có bản phim mới hơn được nộp; hãy xử lý lại bản đó.');
  });

  it('needs a delivery and a session', async () => {
    expect((await retryDelivery({}, form({}))).error).toBe('Yêu cầu không hợp lệ.');
    await expect(retryDelivery({}, form({ mediaAssetId: 'm1' }))).rejects.toThrow('REDIRECT /login?expired=1');
  });
});

describe('saveProfile', () => {
  const PROFILE = {
    phone: '028 3822 1234',
    address: '12 Nguyễn Huệ, Quận 1',
    taxCode: '0312345678',
    bankAccount: '0123 456 789',
    bankName: 'ACB',
    representativeTitle: 'Giám đốc',
  };
  const signedIn = () => {
    jar.set('sw_access', 'acc');
    jar.set('sw_expires', String(Date.now() + 600_000));
  };

  it('names the wrong fields without calling the API, keeping what was typed', async () => {
    signedIn();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const state = await saveProfile({}, form({ ...PROFILE, taxCode: '123' }));
    expect(state.errors).toEqual({ taxCode: expect.stringContaining('10 chữ số') });
    expect(state.values?.taxCode).toBe('123');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('saves the cleaned profile with PUT', async () => {
    signedIn();
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => json({ complete: true }));
    vi.stubGlobal('fetch', fetchMock);
    const state = await saveProfile({}, form(PROFILE));
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3001/api/studio-portal/profile');
    expect(fetchMock.mock.calls[0][1]?.method).toBe('PUT');
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ ...PROFILE, bankAccount: '0123456789' });
    expect(state.done).toContain('Đã lưu hồ sơ pháp lý');
  });
});
