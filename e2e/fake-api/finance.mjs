// What AI Cinema owes the studio (BE CommissionService, 11/12/2026): the commission on the unlocks of the episodes it
// delivered, film by film, the fixed fees of its signed contracts and every payment recorded, read-only.

/** The commission on episode unlocks a new contract prints; the studio may propose any other from 0 to 100%. */
export const DEFAULT_COMMISSION = { defaultCommissionPercent: 20 };

const sum = (rows, pick) => rows.reduce((total, row) => total + pick(row), 0);

/** One film's payable, worked out from its episodes and the payments recorded for it. */
function ledger(film) {
  const commissionVnd = sum(film.episodes, (e) => e.commissionVnd);
  const paidVnd = sum(film.payments, (p) => p.amountVnd);
  return {
    ...film,
    unlockCount: sum(film.episodes, (e) => e.unlockCount),
    netVnd: sum(film.episodes, (e) => e.netVnd),
    refundVnd: sum(film.episodes, (e) => e.refundVnd),
    commissionVnd,
    paidVnd,
    balanceVnd: commissionVnd - paidVnd,
    outstandingVnd: Math.max(0, commissionVnd - paidVnd),
  };
}

function fees(db) {
  return db.contracts
    .filter((c) => c.status === 'SIGNED')
    .map((c) => ({
      id: c.id,
      round: c.round,
      costVnd: c.costVnd,
      payableVnd: c.costVnd,
      replaced: false,
      paidVnd: 0,
      outstandingVnd: c.costVnd,
      commissionPercent: c.commissionPercent ?? null,
      project: { id: c.projectId, movie: { title: db.projects.find((p) => p.id === c.projectId)?.title } },
    }));
}

/** Answers a finance route, or returns false when the path is not one. */
export function financeRoute(db, method, path, _body, { send, res }) {
  if (method !== 'GET') return false;
  if (path === '/studio-portal/finance/commissions') return send(res, 200, db.commissions.map(ledger));
  if (path === '/studio-portal/finance/summary') {
    const films = db.commissions.map(ledger);
    const contracts = fees(db);
    return send(res, 200, {
      commission: {
        netVnd: sum(films, (f) => f.netVnd),
        commissionVnd: sum(films, (f) => f.commissionVnd),
        paidVnd: sum(films, (f) => f.paidVnd),
        outstandingVnd: sum(films, (f) => f.outstandingVnd),
      },
      fixedFees: {
        payableVnd: sum(contracts, (f) => f.payableVnd),
        paidVnd: 0,
        outstandingVnd: sum(contracts, (f) => f.outstandingVnd),
      },
    });
  }
  if (path === '/studio-portal/finance/payments') {
    const payments = db.commissions.flatMap((f) => f.payments.map((p) => ({ ...p, movie: { id: f.movieId, title: f.movieTitle }, contract: null })));
    return send(res, 200, { fees: fees(db), payments });
  }
  return false;
}
