/** Studio revenue sharing (BE studio-portal/finance): statements, fees and payments; every amount is whole VND. */

export type StatementStatus = 'FINALIZED' | 'ACKNOWLEDGED' | 'DISPUTED';
export type PaymentStatus = 'NOTHING_DUE' | 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'ON_HOLD';

/** The studio's money at a glance (BE StatementStudioService.summary); every amount is whole VND. */
export interface FinanceSummary {
  revenueShare: { svodShareVnd: number; tvodShareVnd: number; adjustmentVnd: number; totalDueVnd: number; paidVnd: number; outstandingVnd: number };
  fixedFees: { costVnd: number; paidVnd: number; outstandingVnd: number };
  awaitingAcknowledgement: number;
  disputed: number;
}

/** A monthly revenue-share statement AI Cinema finalized for the studio. */
export interface Statement {
  id: string;
  number: string;
  /** "YYYY-MM", a month in Vietnam. */
  period: string;
  status: StatementStatus;
  svodShareVnd: number;
  tvodShareVnd: number;
  adjustmentVnd: number;
  totalDueVnd: number;
  paidVnd: number;
  outstandingVnd: number;
  paymentStatus: PaymentStatus;
  finalizedAt: string | null;
  /** The last moment to acknowledge or dispute; after it the statement counts as acknowledged. */
  acknowledgeBy: string | null;
  acknowledgedAt: string | null;
}

export interface StatementLine {
  id: string;
  source: 'SVOD' | 'TVOD';
  netVnd: number;
  refundVnd: number;
  sharePercent: number;
  studioShareVnd: number;
  unlockCount: number | null;
  watchSeconds: number | null;
  totalWatchSeconds: number | null;
  movie: { id: string; title: string };
  episode: { id: string; episodeNumber: number; title: string } | null;
  contract: { id: string; contractNo: string };
}

export interface StudioPaymentRecord {
  id: string;
  amountVnd: number;
  paidOn: string;
  reference: string;
  method: string;
  note: string | null;
}

export interface StatementDetail extends Statement {
  lines: StatementLine[];
  adjustments: { id: string; kind: 'MANUAL' | 'CARRY_OVER' | 'SVOD_RECALCULATION'; amountVnd: number; reason: string; createdAt: string }[];
  payments: StudioPaymentRecord[];
  disputes: { id: string; reason: string; status: 'OPEN' | 'RESOLVED'; response: string | null; createdAt: string; resolvedAt: string | null }[];
}

/** The fixed fee of each signed contract, and every payment recorded for the studio. */
export interface StudioPayments {
  fees: {
    id: string;
    round: number;
    costVnd: number;
    paidVnd: number;
    outstandingVnd: number;
    project: { id: string; movie: { title: string } };
  }[];
  payments: (StudioPaymentRecord & {
    statement: { id: string; number: string; period: string } | null;
    contract: { id: string; project: { movie: { title: string } } } | null;
  })[];
}
