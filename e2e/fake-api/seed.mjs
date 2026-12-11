// Seed of the fake AI Cinema API: one studio account and the three situations the tests walk through.
export const STUDIO_ACCOUNT = {
  id: '0b6f0c1e-1111-4a6b-9c55-000000000001',
  email: 'studio@aicinema.com',
  password: 'Aicinema@123',
  fullName: 'Lumen Studio',
  role: 'STUDIO',
};

export const IDS = {
  studio: '0b6f0c1e-2222-4a6b-9c55-000000000001',
  negotiating: '0b6f0c1e-3333-4a6b-9c55-000000000001',
  fresh: '0b6f0c1e-3333-4a6b-9c55-000000000002',
  producing: '0b6f0c1e-3333-4a6b-9c55-000000000003',
  awaitingEpisode: '0b6f0c1e-4444-4a6b-9c55-000000000001',
  failedEpisode: '0b6f0c1e-4444-4a6b-9c55-000000000002',
  failedDelivery: '0b6f0c1e-5555-4a6b-9c55-000000000001',
  statement: '0b6f0c1e-9999-4a6b-9c55-000000000001',
};

const ADMIN = { id: '0b6f0c1e-6666-4a6b-9c55-000000000001', fullName: 'Admin AI Cinema' };
const TERMS = 'Hãng phim sản xuất đúng Kịch bản Final và tiến độ đã thống nhất; Hãng phim không chia sẻ phim cho bên thứ ba.';
const AT = '2026-11-07T03:00:00.000Z';

function contract(id, projectId, round, fields) {
  return {
    id,
    projectId,
    studioId: IDS.studio,
    round,
    previousId: null,
    costVnd: null,
    budgetVnd: 200_000_000,
    proposedBy: null,
    status: 'SENT',
    terms: TERMS,
    adminSignedAt: null,
    adminSignedBy: null,
    studioSignedAt: null,
    createdAt: AT,
    updatedAt: AT,
    ...fields,
  };
}

/** A signed copy the API rendered, named after the contract number as the API names it. */
function signedCopy(side, fileName) {
  return { id: `0b6f0c1e-9999-4a6b-9c55-${side === 'ADMIN' ? '000000000001' : '000000000002'}`, side, fileName, sizeBytes: 36, checksum: 'fake', uploadedAt: AT };
}

function episode(id, episodeNumber, title, fields = {}) {
  return {
    id,
    seasonNumber: 1,
    episodeNumber,
    title,
    script: null,
    scriptFiles: [],
    synopsis: null,
    status: 'AWAITING_MEDIA',
    targetDurationSeconds: 600,
    deliveryDeadline: '2099-01-01T00:00:00.000Z',
    dueDate: null,
    latestDelivery: null,
    ...fields,
  };
}

function project(id, title, status, episodes, fields = {}) {
  return {
    id,
    status,
    ideaDescription: `Ý tưởng của ${title}`,
    handedOffAt: null,
    title,
    projectType: 'EPISODIC_SERIES',
    seasonCount: 1,
    synopsis: null,
    ageRating: 'T13',
    ideaFiles: [
      {
        id: '0b6f0c1e-5555-4a6b-9c55-000000000001',
        fileName: 'y-tuong.pdf',
        purpose: 'IDEA',
        version: 1,
        sizeBytes: 2048,
        createdAt: '2026-11-01T02:00:00.000Z',
      },
    ],
    episodes,
    ...fields,
  };
}

/** A fresh copy of the data: every test starts from it. */
export function seed() {
  return {
    /** The signature image kept in the studio account's profile; signing draws it in. */
    signature: { hasSignature: true, updatedAt: AT },
    studio: {
      id: IDS.studio,
      name: 'Lumen Studio',
      email: 'studio@aicinema.com',
      contactName: 'Chị Lan',
      phone: '0900000000',
      // The legal profile the studio filled in on Studio Web: complete, so it may sign.
      address: '12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
      taxCode: '0312345678',
      bankAccount: '0123456789',
      bankName: 'Ngân hàng TMCP Á Châu',
      representativeTitle: 'Giám đốc',
    },
    projects: [
      project(IDS.negotiating, 'Hành trình ánh sáng', 'DRAFT', [episode('0b6f0c1e-4444-4a6b-9c55-000000000003', 1, 'Khởi đầu')]),
      // The studio was just picked for this project, e.g. after the Admin changed the studio: a SENT template waits.
      project(IDS.fresh, 'Mùa hạ cuối', 'DRAFT', []),
      project(IDS.producing, 'Phố đêm', 'IN_PRODUCTION', [
          episode(IDS.awaitingEpisode, 1, 'Đèn đường', { script: 'Kịch bản tập 1 của Phố đêm' }),
        episode(IDS.failedEpisode, 2, 'Mưa phố', {
          latestDelivery: {
            id: IDS.failedDelivery,
            version: 1,
            ingestStatus: 'FAILED',
            failureReason: 'Không tải được tệp từ đường dẫn',
            createdAt: AT,
            changeRequest: null,
          },
        }),
      ], { handedOffAt: AT }),
    ],
    contracts: [
      contract('0b6f0c1e-7777-4a6b-9c55-000000000001', IDS.negotiating, 1, {
        status: 'SUPERSEDED',
        costVnd: 200_000_000,
        proposedBy: 'STUDIO',
        studioSignedAt: AT,
      }),
      contract('0b6f0c1e-7777-4a6b-9c55-000000000002', IDS.negotiating, 2, {
        previousId: '0b6f0c1e-7777-4a6b-9c55-000000000001',
        status: 'ADMIN_COUNTERED',
        costVnd: 150_000_000,
        svodSharePercent: 20,
        tvodSharePercent: 20,
        proposedBy: 'ADMIN',
        adminSignedAt: AT,
        adminSignedBy: ADMIN,
        updatedAt: '2026-11-08T03:00:00.000Z',
        documents: [signedCopy('ADMIN', 'hop-dong-ai-cinema-da-ky-AIC-2026-0B6F0C1E-R2.pdf')],
      }),
      contract('0b6f0c1e-7777-4a6b-9c55-000000000003', IDS.fresh, 1, { updatedAt: '2026-11-09T03:00:00.000Z' }),
      contract('0b6f0c1e-7777-4a6b-9c55-000000000004', IDS.producing, 1, {
        status: 'SIGNED',
        costVnd: 170_000_000,
        svodSharePercent: 20,
        tvodSharePercent: 25,
        proposedBy: 'STUDIO',
        studioSignedAt: AT,
        adminSignedAt: AT,
        adminSignedBy: ADMIN,
      }),
    ],
    /** A November statement of "Phố đêm" AI Cinema finalized, waiting for the studio's answer, and three earlier months already acknowledged and paid. */
    statements: [
      {
        id: IDS.statement,
        number: 'SK-202611-0B6F0C1E',
        period: '2026-11',
        status: 'FINALIZED',
        svodShareVnd: 1_000_000,
        tvodShareVnd: 500_000,
        adjustmentVnd: 0,
        totalDueVnd: 1_500_000,
        paidVnd: 0,
        finalizedAt: AT,
        acknowledgeBy: '2099-01-01T00:00:00.000Z',
        acknowledgedAt: null,
        lines: [
          {
            id: 'l1', source: 'TVOD', netVnd: 2_000_000, refundVnd: 0, sharePercent: 25, studioShareVnd: 500_000, unlockCount: 40, watchSeconds: null, totalWatchSeconds: null,
            movie: { id: IDS.producing, title: 'Phố đêm' }, episode: { id: IDS.awaitingEpisode, episodeNumber: 1, title: 'Đèn đường' }, contract: { id: '0b6f0c1e-7777-4a6b-9c55-000000000004', contractNo: 'AIC-2026-0B6F0C1E-R1' },
          },
        ],
        adjustments: [],
        payments: [],
        disputes: [],
      },
      ...[
        ['2026-10', 900_000, 300_000],
        ['2026-09', 800_000, 420_000],
        ['2026-08', 600_000, 350_000],
      ].map(([period, svodShareVnd, tvodShareVnd], i) => ({
        id: `0b6f0c1e-6666-4a6b-9c55-00000000000${i + 1}`,
        number: `SK-${period.replace('-', '')}-0B6F0C1E`,
        period,
        status: 'ACKNOWLEDGED',
        svodShareVnd,
        tvodShareVnd,
        adjustmentVnd: 0,
        totalDueVnd: svodShareVnd + tvodShareVnd,
        paidVnd: svodShareVnd + tvodShareVnd,
        finalizedAt: AT,
        acknowledgeBy: AT,
        acknowledgedAt: AT,
        lines: [],
        adjustments: [],
        payments: [],
        disputes: [],
      })),
    ],
    notifications: [
      { id: '0b6f0c1e-8888-4a6b-9c55-000000000001', type: 'CONTRACT_UPDATED', title: 'Hợp đồng phim "Hành trình ánh sáng" có cập nhật', body: 'Quản trị viên đề xuất giá mới', link: '/contracts', readAt: null, createdAt: AT },
    ],
  };
}
