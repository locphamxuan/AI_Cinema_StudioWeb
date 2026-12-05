import { apiRequest, type FetchLike } from './http';
import type {
  AuthSession,
  Contract,
  Delivery,
  LegalProfileInput,
  MySignature,
  Paginated,
  PortalNotification,
  ProjectDetail,
  ProjectSummary,
  StudioLegalProfile,
  StudioProfile,
} from './types';

const id = (value: string) => encodeURIComponent(value);

/** The calls a logged-in studio makes; every one carries the access token of its session. */
export function portalApi(baseUrl: string, token: string, fetchImpl?: FetchLike) {
  const get = <T>(path: string) => apiRequest<T>(baseUrl, path, { token, fetchImpl });
  const post = <T>(path: string, json?: unknown) =>
    apiRequest<T>(baseUrl, path, { method: 'POST', token, json, fetchImpl });
  /** A signing move: the API draws the signature image of the studio account's profile, plus the cost it names. */
  const signed = <T>(path: string, costVnd?: number) => post<T>(path, costVnd === undefined ? {} : { costVnd });
  return {
    me: () => get<StudioProfile>('/studio-portal/me'),
    profile: () => get<StudioLegalProfile>('/studio-portal/profile'),
    updateProfile: (body: LegalProfileInput) =>
      apiRequest<StudioLegalProfile>(baseUrl, '/studio-portal/profile', { method: 'PUT', token, json: body, fetchImpl }),
    contracts: () => get<Contract[]>('/studio-portal/contracts'),
    /** Without a cost the studio signs at the budget ceiling printed on the contract. */
    proposeCost: (contractId: string, costVnd: number | undefined) =>
      signed<Contract>(`/studio-portal/contracts/${id(contractId)}/propose`, costVnd),
    signContract: (contractId: string) => signed<Contract>(`/studio-portal/contracts/${id(contractId)}/sign`),
    counterCost: (contractId: string, costVnd: number) =>
      signed<Contract>(`/studio-portal/contracts/${id(contractId)}/counter`, costVnd),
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
