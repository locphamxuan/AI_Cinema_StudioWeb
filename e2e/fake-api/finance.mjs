// Studio revenue sharing (BE StatementStudioService): the studio's own finalized statements, fixed fees and payments,
// read-only, and its answer to a statement within its 7 days.
const now = () => new Date().toISOString();

const LIMITS = { defaults: { svodSharePercent: 20, tvodSharePercent: 20 }, max: { svodSharePercent: 50, tvodSharePercent: 50 } };

/** The shares a new contract prints and the ceilings an offer may not pass. */
export const SHARE_LIMITS = LIMITS;

const paymentStatus = (s) =>
  s.status === 'DISPUTED' ? 'ON_HOLD' : s.totalDueVnd <= 0 ? 'NOTHING_DUE' : s.paidVnd === 0 ? 'UNPAID' : s.paidVnd < s.totalDueVnd ? 'PARTIALLY_PAID' : 'PAID';
const view = (s) => ({ ...s, outstandingVnd: Math.max(0, s.totalDueVnd - s.paidVnd), paymentStatus: paymentStatus(s) });

/** Answers a finance route, or returns false when the path is not one. */
export function financeRoute(db, method, path, body, { send, fail, res }) {
  let match;
  if (method === 'GET' && path === '/studio-portal/finance/summary') {
    const sum = (key) => db.statements.reduce((total, s) => total + s[key], 0);
    const signed = db.contracts.filter((c) => c.status === 'SIGNED');
    const cost = signed.reduce((total, c) => total + (c.costVnd ?? 0), 0);
    return send(res, 200, {
      revenueShare: {
        svodShareVnd: sum('svodShareVnd'),
        tvodShareVnd: sum('tvodShareVnd'),
        adjustmentVnd: sum('adjustmentVnd'),
        totalDueVnd: sum('totalDueVnd'),
        paidVnd: sum('paidVnd'),
        outstandingVnd: Math.max(0, sum('totalDueVnd') - sum('paidVnd')),
      },
      fixedFees: { costVnd: cost, paidVnd: 0, outstandingVnd: cost },
      awaitingAcknowledgement: db.statements.filter((s) => s.status === 'FINALIZED').length,
      disputed: db.statements.filter((s) => s.status === 'DISPUTED').length,
    });
  }
  if (method === 'GET' && path === '/studio-portal/finance/statements') return send(res, 200, db.statements.map(view));
  if (method === 'GET' && path === '/studio-portal/finance/payments') {
    const fees = db.contracts
      .filter((c) => c.status === 'SIGNED')
      .map((c) => ({ id: c.id, round: c.round, costVnd: c.costVnd, paidVnd: 0, outstandingVnd: c.costVnd, project: { id: c.projectId, movie: { title: db.projects.find((p) => p.id === c.projectId)?.title } } }));
    return send(res, 200, { fees, payments: [] });
  }
  if ((match = path.match(/^\/studio-portal\/finance\/statements\/([^/]+)(\/acknowledge|\/disputes|\/pdf)?$/))) {
    const statement = db.statements.find((s) => s.id === match[1]);
    if (!statement) return fail(res, 404, 'NOT_FOUND', 'Statement not found');
    const action = match[2];
    if (method === 'GET' && !action) return send(res, 200, view(statement));
    if (method === 'GET' && action === '/pdf') {
      res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="bang-ke-${statement.number}.pdf"` });
      return res.end('%PDF-1.4\n%%EOF\n');
    }
    if (method === 'POST') {
      if (statement.status !== 'FINALIZED') {
        return send(res, 409, { error: { code: 'CONFLICT', message: 'This statement was already acknowledged or disputed', details: { reason: 'STATEMENT_ANSWERED' } } });
      }
      if (action === '/acknowledge') Object.assign(statement, { status: 'ACKNOWLEDGED', acknowledgedAt: now() });
      else {
        statement.status = 'DISPUTED';
        statement.disputes.push({ id: `d${statement.disputes.length + 1}`, reason: body.reason, status: 'OPEN', response: null, createdAt: now(), resolvedAt: null });
      }
      return send(res, 201, view(statement));
    }
  }
  return false;
}
