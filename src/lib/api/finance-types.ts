/**
 * What the studio earns (BE studio-portal/finance, owner 12/12/2026); every amount is whole VND (the API turns BigInt
 * into numbers). Payments are reconciled outside the system: nothing here says what was paid.
 */

/** The studio's money at a glance (BE CommissionService.summary). */
export interface FinanceSummary {
  /** The commission on the unlocks of the episodes it delivered, and the net unlock revenue it is worked out on. */
  commission: { netVnd: number; commissionVnd: number };
  /** Contract values: earned once the Content Manager approved every episode of the film, else still pending. */
  contractValue: { earnedVnd: number; pendingVnd: number; contracts: number };
}

/** One month of the studio's commission (BE CommissionMonths, 14/12/2026): unlocks paid and refunds made that month. */
export interface CommissionMonth {
  /** "2026-12", the month in Vietnam time. */
  period: string;
  unlockCount: number;
  netVnd: number;
  commissionVnd: number;
}

/** One episode the studio delivered: its unlocks since it was published and the commission on them. */
export interface EpisodeCommission {
  episodeId: string;
  episodeNumber: number;
  /** Its season and its place in that season (BE 13/12/2026). */
  seasonNumber: number;
  seasonEpisodeNumber: number;
  /** A multi-season film: its episodes read "Mùa S · Tập N". */
  multiSeason: boolean;
  episodeTitle: string;
  commissionPercent: number;
  contractId: string;
  unlockCount: number;
  netVnd: number;
  commissionVnd: number;
}

/** "Mùa 2 · Tập 1" for a multi-season film, "Tập 3" otherwise: the episode counted within its season. */
export const episodeLabel = (e: Pick<EpisodeCommission, 'seasonNumber' | 'seasonEpisodeNumber' | 'multiSeason'>) =>
  e.multiSeason ? `Mùa ${e.seasonNumber} · Tập ${e.seasonEpisodeNumber}` : `Tập ${e.seasonEpisodeNumber}`;

/** What the studio earned on one film from episode unlocks. */
export interface FilmCommission {
  movieId: string;
  movieTitle: string;
  studioId: string;
  studioName: string;
  /** The commissions of the contracts that delivered its episodes, usually one. */
  commissionPercents: number[];
  unlockCount: number;
  netVnd: number;
  commissionVnd: number;
  episodes: EpisodeCommission[];
}

/** The value of one signed contract, as the studio earns it (BE ContractValueService.values). */
export interface ContractValue {
  id: string;
  round: number;
  createdAt: string;
  commissionPercent: number | null;
  costVnd: number;
  /** What the studio earns from it: the value, or only the part spent on it when its studio was replaced. */
  valueVnd: number;
  replaced: boolean;
  approvedEpisodes: number;
  totalEpisodes: number;
  /** True once the Content Manager approved every episode of the film (a replaced studio at once). */
  earned: boolean;
  studio: { id: string; name: string };
  project: { id: string; movie: { title: string } };
}
