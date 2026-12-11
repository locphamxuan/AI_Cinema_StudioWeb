import type { PaymentStatus, StatementDetail, StatementStatus } from '@/lib/api/finance-types';

/** The Badge tones of Studio Web. */
type Tone = 'action' | 'waiting' | 'done' | 'danger' | 'muted';

export const STATEMENT_STATUS_LABEL: Record<StatementStatus, string> = {
  FINALIZED: 'Chờ Hãng phim xác nhận',
  ACKNOWLEDGED: 'Đã xác nhận',
  DISPUTED: 'Đang khiếu nại',
};

export const STATEMENT_STATUS_TONE: Record<StatementStatus, Tone> = {
  FINALIZED: 'action',
  ACKNOWLEDGED: 'done',
  DISPUTED: 'danger',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  NOTHING_DUE: 'Không phải trả',
  UNPAID: 'Chưa thanh toán',
  PARTIALLY_PAID: 'Đã thanh toán một phần',
  PAID: 'Đã thanh toán đủ',
  ON_HOLD: 'Tạm giữ chờ giải quyết khiếu nại',
};

export const ADJUSTMENT_LABEL: Record<StatementDetail['adjustments'][number]['kind'], string> = {
  MANUAL: 'Điều chỉnh',
  CARRY_OVER: 'Chuyển số âm kỳ trước',
  SVOD_RECALCULATION: 'Tính lại chia gói Tháng',
};

/** "Tháng 11/2026" from "2026-11". */
export function monthLabel(period: string): string {
  const [year, month] = period.split('-');
  return `Tháng ${Number(month)}/${year}`;
}

/** The studio answers a statement only while AI Cinema waits for it, within its 7 days. */
export function canAnswer(statement: { status: StatementStatus; acknowledgeBy: string | null }, now = new Date()): boolean {
  if (statement.status !== 'FINALIZED') return false;
  return statement.acknowledgeBy === null || new Date(statement.acknowledgeBy).getTime() > now.getTime();
}

/** A dispute needs a reason AI Cinema can check (BE: 10 to 2000 characters). */
export function checkDisputeReason(reason: string): string | null {
  const text = reason.trim();
  if (text.length < 10) return 'Vui lòng ghi rõ lý do khiếu nại (ít nhất 10 ký tự).';
  if (text.length > 2000) return 'Lý do khiếu nại tối đa 2000 ký tự.';
  return null;
}

/** What the statement page says after the studio answered it (`?notice=`). */
export const STATEMENT_NOTICE = {
  acknowledged: 'Đã xác nhận bảng kê.',
  disputed: 'Đã gửi khiếu nại. AI Cinema sẽ kiểm tra và trả lời trên bảng kê này.',
} as const;

export type StatementNotice = keyof typeof STATEMENT_NOTICE;

export const toStatementNotice = (value: string | undefined): StatementNotice | null =>
  value === 'acknowledged' || value === 'disputed' ? value : null;

/** Where the browser downloads a statement PDF: Studio Web's own route, which adds the session's token. */
export const statementPdfHref = (statementId: string) => `/api/finance/statements/${encodeURIComponent(statementId)}/pdf`;
