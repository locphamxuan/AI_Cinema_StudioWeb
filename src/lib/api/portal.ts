import { apiRequest, type FetchLike } from './http';
import type {
  AuthSession,
  Contract,
  ContractOffer,
  Delivery,
  LegalProfileInput,
  MySignature,
  Paginated,
  PortalNotification,
  ProjectDetail,
  ProjectSummary,
  ShareLimits,
  StudioLegalProfile,
  StudioProfile,
} from './types';
import type { FinanceSummary, Statement, StatementDetail, StudioPayments } from './finance-types';

const id = (value: string) => encodeURIComponent(value);

/** The calls a logged-in studio makes; every one carries the access token of its session. */
export function portalApi(baseUrl: string, token: string, fetchImpl?: FetchLike) {
  const get = <T>(path: string) => apiRequest<T>(baseUrl, path, { token, fetchImpl });
  const post = <T>(path: string, json?: unknown) =>
    apiRequest<T>(baseUrl, path, { method: 'POST', token, json, fetchImpl });
  /** A signing move: the API draws the signature image of the studio account's profile, plus the offer it names. */
  const signed = <T>(path: string, offer?: Partial<ContractOffer>) => post<T>(path, offer ?? {});
  return {
    me: () => get<StudioProfile>('/studio-portal/me'),
    profile: () => get<StudioLegalProfile>('/studio-portal/profile'),
    updateProfile: (body: LegalProfileInput) =>
      apiRequest<StudioLegalProfile>(baseUrl, '/studio-portal/profile', { method: 'PUT', token, json: body, fetchImpl }),
    contracts: () => get<Contract[]>('/studio-portal/contracts'),
    /** Without an offer the studio signs the contract as printed: the budget ceiling and the default shares. */
    proposeOffer: (contractId: string, offer: ContractOffer | undefined) =>
      signed<Contract>(`/studio-portal/contracts/${id(contractId)}/propose`, offer),
    signContract: (contractId: string) => signed<Contract>(`/studio-portal/contracts/${id(contractId)}/sign`),
    counterOffer: (contractId: string, offer: ContractOffer) =>
      signed<Contract>(`/studio-portal/contracts/${id(contractId)}/counter`, offer),
    /** The shares a new contract prints and the most the studio may propose. */
    shareLimits: () => get<ShareLimits>('/studio-portal/contracts/share-limits'),
    financeSummary: () => get<FinanceSummary>('/studio-portal/finance/summary'),
    statements: () => get<Statement[]>('/studio-portal/finance/statements'),
    statement: (statementId: string) => get<StatementDetail>(`/studio-portal/finance/statements/${id(statementId)}`),
    acknowledgeStatement: (statementId: string) =>
      post<Statement>(`/studio-portal/finance/statements/${id(statementId)}/acknowledge`),
    disputeStatement: (statementId: string, reason: string) =>
      post<unknown>(`/studio-portal/finance/statements/${id(statementId)}/disputes`, { reason }),
    payments: () => get<StudioPayments>('/studio-portal/finance/payments'),
    /** The signature image kept in the account's profile, drawn into every contract it signs. */
    signature: () => get<MySignature>('/me/signature'),
    uploadSignature: (file: Blob) => {
      const form = new FormData();
      form.append('file', file, file instanceof File && file.name ? file.name : 'chu-ky.png');
      return apiRequest<MySignature>(baseUrl, '/me/signature', { method: 'POST', token, form, fetchImpl });
    },
    removeSignature: () => apiRequest<void>(baseUrl, '/me/signature', { method: 'DELETE', token, fetchImpl }),
    projects: () => get<ProjectSummary[]>('/studio-portal/projects'),
    project: (projectId: string) => get<ProjectDetail>(`/studio-portal/projects/${id(projectId)}`),
    retryDelivery: (mediaAssetId: string) => post<Delivery>(`/studio-portal/media-assets/${id(mediaAssetId)}/retry`),
    notifications: (limit = 20, page = 1) => get<Paginated<PortalNotification>>(`/notifications?limit=${limit}&page=${page}`),
    unreadCount: () => get<{ unread: number }>('/notifications/unread-count'),
    markRead: (notificationId: string) =>
      apiRequest<void>(baseUrl, `/notifications/${id(notificationId)}/read`, { method: 'PATCH', token, fetchImpl }),
    markAllRead: () => apiRequest<{ updated: number }>(baseUrl, '/notifications/read-all', { method: 'PATCH', token, fetchImpl }),
  };
}

export type PortalApi = ReturnType<typeof portalApi>;

/** Account calls, made before (login) or around (refresh, logout) a session. */
export const authApi = (baseUrl: string, fetchImpl?: FetchLike) => ({
  login: (email: string, password: string) =>
    apiRequest<AuthSession>(baseUrl, '/auth/login', { method: 'POST', json: { email, password }, fetchImpl }),
  refresh: (refreshToken: string) =>
    apiRequest<AuthSession>(baseUrl, '/auth/refresh', { method: 'POST', json: { refreshToken }, fetchImpl }),
  logout: (refreshToken: string) =>
    apiRequest<void>(baseUrl, '/auth/logout', { method: 'POST', json: { refreshToken }, fetchImpl }),
});
