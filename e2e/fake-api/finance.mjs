// What the studio earns (BE CommissionService and ContractValueService, owner 12/12/2026): the commission on the
// unlocks of the episodes it delivered, film by film, and the value of each signed contract, earned once AI Cinema
// approved every episode of the film. Payments are reconciled outside the system, so no route here records one.

/** The commission on episode unlocks a new contract prints; the studio may propose any other from 0 to 100%. */
export const DEFAULT_COMMISSION = { defaultCommissionPercent: 20 };

const sum = (rows, pick) => rows.reduce((total, row) => total + pick(row), 0);

/** One film's commission, worked out from its episodes. */
function ledger(film) {
  return {
    ...film,
    unlockCount: sum(film.episodes, (e) => e.unlockCount),
    netVnd: sum(film.episodes, (e) => e.netVnd),
    commissionVnd: sum(film.episodes, (e) => e.commissionVnd),
  };
}

/** Episode states from the Content Manager's approval on. */
const APPROVED = new Set(['APPROVED', 'LABELED', 'COMPLIANCE_PASSED', 'SCHEDULED', 'PUBLISHED', 'UNPUBLISHED']);

/** Every signed contract of the studio, newest first: those of the projects on screen and the finished films. */
function contractValues(db) {
  const signed = db.contracts
    .filter((c) => c.status === 'SIGNED')
    .map((c) => {
      const project = db.projects.find((p) => p.id === c.projectId);
      const episodes = project?.episodes ?? [];
      const approvedEpisodes = episodes.filter((e) => APPROVED.has(e.status)).length;
      return {
        id: c.id,
        round: c.round,
        createdAt: c.createdAt,
        commissionPercent: c.commissionPercent ?? null,
        costVnd: c.costVnd,
        valueVnd: c.costVnd,
        replaced: false,
        approvedEpisodes,
        totalEpisodes: episodes.length,
        earned: episodes.length > 0 && approvedEpisodes === episodes.length,
        studio: { id: db.studio.id, name: db.studio.name },
        project: { id: c.projectId, movie: { title: project?.title } },
      };
    });
  return [...signed, ...db.finishedContracts];
}

/** Answers a finance route, or returns false when the path is not one. */
export function financeRoute(db, method, path, _body, { send, res }) {
  if (method !== 'GET') return false;
  if (path === '/studio-portal/finance/commissions') return send(res, 200, db.commissions.map(ledger));
  if (path === '/studio-portal/finance/contracts') return send(res, 200, contractValues(db));
  if (path === '/studio-portal/finance/months') {
    // Twelve months, the current one last: the seeded commission falls in the last two.
    const now = new Date();
    const months = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1));
      return { period: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`, unlockCount: 0, netVnd: 0, commissionVnd: 0 };
    });
    Object.assign(months[10], { unlockCount: 20, netVnd: 1_000_000, commissionVnd: 200_000 });
    Object.assign(months[11], { unlockCount: 30, netVnd: 1_400_000, commissionVnd: 380_000 });
    return send(res, 200, months);
  }
  if (path === '/studio-portal/finance/summary') {
    const films = db.commissions.map(ledger);
    const contracts = contractValues(db);
    const value = (earned) => sum(contracts.filter((c) => c.earned === earned), (c) => c.valueVnd);
    return send(res, 200, {
      commission: { netVnd: sum(films, (f) => f.netVnd), commissionVnd: sum(films, (f) => f.commissionVnd) },
      contractValue: { earnedVnd: value(true), pendingVnd: value(false), contracts: contracts.length },
    });
  }
  return false;
}
