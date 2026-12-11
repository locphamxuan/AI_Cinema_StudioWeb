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

import type { NextRequest } from 'next/server';
import { answerStatement } from '@/app/actions/finance';
import { GET } from '@/app/api/finance/statements/[statementId]/pdf/route';
import { canAnswer, checkDisputeReason, monthLabel, statementPdfHref, toStatementNotice } from '@/lib/domain/finance';

const STATEMENT = '7f1c8a2e-5b4d-4c3a-9e2f-1a2b3c4d5e6f';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

beforeEach(() => {
  jar.clear();
  jar.set('sw_access', 'acc');
  jar.set('sw_expires', String(Date.now() + 600_000));
});
afterEach(() => vi.unstubAllGlobals());

describe('finance domain', () => {
  it('names the month and answers only a waiting statement within its 7 days', () => {
    expect(monthLabel('2026-01')).toBe('Tháng 1/2026');
    const now = new Date('2026-12-05T00:00:00Z');
    expect(canAnswer({ status: 'FINALIZED', acknowledgeBy: '2026-12-09T00:00:00Z' }, now)).toBe(true);
    expect(canAnswer({ status: 'FINALIZED', acknowledgeBy: '2026-12-01T00:00:00Z' }, now)).toBe(false);
    expect(canAnswer({ status: 'ACKNOWLEDGED', acknowledgeBy: '2026-12-09T00:00:00Z' }, now)).toBe(false);
    expect(canAnswer({ status: 'DISPUTED', acknowledgeBy: null }, now)).toBe(false);
    expect(checkDisputeReason('ngắn')).toContain('ít nhất 10 ký tự');
    expect(checkDisputeReason('Thiếu lượt mở khóa tập 3')).toBeNull();
    expect(statementPdfHref('s/1')).toBe('/api/finance/statements/s%2F1/pdf');
    expect(toStatementNotice('acknowledged')).toBe('acknowledged');
    expect(toStatementNotice('paid')).toBeNull();
  });
});

describe('answerStatement', () => {
  it('acknowledges a statement', async () => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => json({ id: 's1' }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(answerStatement({}, form({ statementId: 's1', answer: 'acknowledge' }))).rejects.toThrow(
      'REDIRECT /finance/s1?notice=acknowledged',
    );
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3001/api/studio-portal/finance/statements/s1/acknowledge');
  });

  it('disputes with a reason, checked before calling the API', async () => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => json({ id: 'd1' }));
    vi.stubGlobal('fetch', fetchMock);
    expect((await answerStatement({}, form({ statementId: 's1', answer: 'dispute', reason: 'sai' }))).error).toContain('ít nhất 10 ký tự');
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(answerStatement({}, form({ statementId: 's1', answer: 'dispute', reason: ' Thiếu lượt mở khóa tập 3 ' }))).rejects.toThrow(
      'REDIRECT /finance/s1?notice=disputed',
    );
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3001/api/studio-portal/finance/statements/s1/disputes');
    expect(fetchMock.mock.calls[0][1]?.body).toBe(JSON.stringify({ reason: 'Thiếu lượt mở khóa tập 3' }));
  });

  it('reports a statement already answered, and refuses a malformed request', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: { code: 'CONFLICT', message: 'This statement was already acknowledged or disputed' } }, 409)));
    expect((await answerStatement({}, form({ statementId: 's1', answer: 'acknowledge' }))).error).toBeTruthy();
    expect((await answerStatement({}, form({ statementId: 's1', answer: 'pay' }))).error).toBe('Yêu cầu không hợp lệ.');
  });
});

describe('GET /api/finance/statements/:id/pdf', () => {
  const call = (id: string) =>
    GET(new Request(`http://localhost:3100/api/finance/statements/${id}/pdf`) as unknown as NextRequest, {
      params: Promise.resolve({ statementId: id }),
    });

  it('downloads the statement PDF with the session token', async () => {
    const fetchMock = vi.fn(async () => new Response('%PDF-1.7', { status: 200, headers: { 'content-type': 'application/pdf' } }));
    vi.stubGlobal('fetch', fetchMock);
    const response = await call(STATEMENT);
    expect(response.status).toBe(200);
    expect(fetchMock.mock.calls[0]).toEqual([
      `http://localhost:3001/api/studio-portal/finance/statements/${STATEMENT}/pdf`,
      expect.objectContaining({ headers: { Authorization: 'Bearer acc' } }),
    ]);
  });

  it('refuses an id that is not a UUID', async () => {
    expect((await call('abc')).status).toBe(400);
  });
});
