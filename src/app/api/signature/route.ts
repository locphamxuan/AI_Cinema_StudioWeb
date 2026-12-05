import { type NextRequest } from 'next/server';
import { proxyDownload } from '@/lib/api/download';

/** The signature image kept in the studio account's profile, for its preview. */
export async function GET(request: NextRequest) {
  return proxyDownload(request, '/me/signature/content', {
    missing: 'Chưa có ảnh chữ ký.',
    fallbackType: 'image/png',
  });
}
