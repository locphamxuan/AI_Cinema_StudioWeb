import { type NextRequest } from 'next/server';
import { fail, proxyDownload, UUID } from '@/lib/api/download';

/** Downloads a finalized revenue-share statement of the studio as a PDF (contract clause 3.7). */
export async function GET(request: NextRequest, context: { params: Promise<{ statementId: string }> }) {
  const { statementId } = await context.params;
  if (!UUID.test(statementId)) return fail(400, 'Đường dẫn bảng kê không hợp lệ.');
  return proxyDownload(request, `/studio-portal/finance/statements/${statementId}/pdf`, {
    missing: 'Không tìm thấy bảng kê này.',
    fallbackType: 'application/pdf',
  });
}
