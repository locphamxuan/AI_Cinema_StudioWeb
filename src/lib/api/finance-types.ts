/** What AI Cinema owes the studio (BE studio-portal/finance, 11/12/2026); every amount is whole VND. */

/** The studio's money at a glance (BE CommissionService.summary). */
export interface FinanceSummary {
  commission: { netVnd: number; commissionVnd: number; paidVnd: number; outstandingVnd: number };
  /** Each fee at what is owed on it: a replaced studio is owed only what was forfeited to it. */
  fixedFees: { payableVnd: number; paidVnd: number; outstandingVnd: number };
}

export interface StudioPaymentRecord {
  id: string;
  amountVnd: number;
  paidOn: string;
  reference: string;
  method: string;
  note: string | null;
}

/** One episode the studio delivered: its unlocks since it was published and the commission on them. */
export interface EpisodeCommission {
  episodeId: string;
  episodeNumber: number;
  episodeTitle: string;
  commissionPercent: number;
  unlockCount: number;
  grossVnd: number;
  refundVnd: number;
  netVnd: number;
  commissionVnd: number;
}

/** What the studio earned on one film from episode unlocks, what AI Cinema paid, and what is still owed. */
export interface FilmCommission {
  movieId: string;
  movieTitle: string;
  commissionPercents: number[];
  unlockCount: number;
  netVnd: number;
  refundVnd: number;
  commissionVnd: number;
  paidVnd: number;
  /** Negative when refunds came after a payment: the next commissions make up for it. */
  balanceVnd: number;
  outstandingVnd: number;
  episodes: EpisodeCommission[];
  payments: StudioPaymentRecord[];
}

/** The fixed fee of each signed contract, and every payment recorded for the studio. */
export interface StudioPayments {
  fees: {
    id: string;
    round: number;
    costVnd: number;
    payableVnd: number;
    replaced: boolean;
    paidVnd: number;
    outstandingVnd: number;
    commissionPercent: number | null;
    project: { id: string; movie: { title: string } };
  }[];
  payments: (StudioPaymentRecord & {
    movie: { id: string; title: string } | null;
    contract: { id: string; project: { movie: { title: string } } } | null;
  })[];
}
