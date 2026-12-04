import type { Delivery, EpisodeStatus, IngestStatus, ProjectDetail, ProjectStatus } from '@/lib/api/types';
import { formatDate } from '@/lib/format';
import type { Tone } from '@/components/ui';

export const EPISODE_STATUS_LABEL: Record<EpisodeStatus, string> = {
  DRAFT: 'Chưa giao việc',
  AWAITING_MEDIA: 'Chờ Hãng phim nộp phim',
  PROCESSING: 'Đang xử lý video',
  IN_REVIEW: 'AI Cinema đang duyệt',
  CHANGES_REQUESTED: 'AI Cinema yêu cầu sửa',
  APPROVED: 'Đã duyệt',
  LABELED: 'Đã gắn nhãn AI',
  COMPLIANCE_PASSED: 'Đạt kiểm tra pháp lý',
  SCHEDULED: 'Đã hẹn giờ phát hành',
  PUBLISHED: 'Đã phát hành',
  UNPUBLISHED: 'Đã gỡ',
};

export const INGEST_STATUS_LABEL: Record<IngestStatus, string> = {
  PENDING: 'Đang chờ xử lý',
  DOWNLOADING: 'Đang tải về',
  TRANSCODING: 'Đang xử lý video',
  VALIDATING: 'Đang kiểm tra',
  READY: 'Sẵn sàng',
  FAILED: 'Lỗi xử lý',
  SUPERSEDED: 'Đã có bản mới hơn',
};

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  DRAFT: 'Chờ ký hợp đồng',
  IN_PRODUCTION: 'Đang sản xuất',
  COMPLETED: 'Hoàn tất',
  UNDER_REVISION: 'Đang sửa tập',
  STOPPED: 'Đã dừng',
  CANCELLED: 'Đã huỷ',
  REMOVED: 'Đã gỡ',
};

export const PROJECT_STATUS_TONE: Record<ProjectStatus, Tone> = {
  DRAFT: 'action',
  IN_PRODUCTION: 'waiting',
  COMPLETED: 'done',
  UNDER_REVISION: 'action',
  STOPPED: 'danger',
  CANCELLED: 'danger',
  REMOVED: 'danger',
};

/** Same as the API (`DELIVERY_PROJECT_STATUSES`): films are delivered, and failed ones processed again, only then. */
const DELIVERY_PROJECT_STATUSES: readonly ProjectStatus[] = ['IN_PRODUCTION', 'UNDER_REVISION'];

/** A project AI Cinema stopped (after signing) or cancelled: nothing more is delivered for it. */
export const isClosedProject = (status: ProjectStatus) => status === 'STOPPED' || status === 'CANCELLED';

/** The API takes the studio's poster only while films are delivered (same rule as submitting a film). */
export const acceptsPoster = (status: ProjectStatus) => DELIVERY_PROJECT_STATUSES.includes(status);

/** What the project page says once the project is closed. */
const CLOSED_PROJECT_NOTE: Partial<Record<ProjectStatus, string>> = {
  STOPPED: 'AI Cinema đã dừng dự án này. Hãng phim không nộp phim hay poster cho dự án này nữa.',
  CANCELLED: 'AI Cinema đã huỷ dự án này. Hãng phim không nộp phim hay poster cho dự án này nữa.',
};

/**
 * The note of a stopped or cancelled project, with its reason and date when the API sends them
 * ("… Lý do: Hết ngân sách (30/11/2026)."), or null for an open project.
 */
export function closedProjectNote(
  project: Pick<ProjectDetail, 'status' | 'stopReason' | 'stoppedAt' | 'cancelReason' | 'cancelledAt'>,
): string | null {
  const note = CLOSED_PROJECT_NOTE[project.status];
  if (!note) return null;
  const stopped = project.status === 'STOPPED';
  const reason = (stopped ? project.stopReason : project.cancelReason)?.trim();
  if (!reason) return note;
  const at = stopped ? project.stoppedAt : project.cancelledAt;
  return `${note} Lý do: ${reason}${at ? ` (${formatDate(at)})` : ''}.`;
}

const PROJECT_BLOCK: Partial<Record<ProjectStatus, string>> = {
  STOPPED: 'Dự án đã dừng, không nộp phim được nữa.',
  CANCELLED: 'Dự án đã huỷ, không nộp phim được nữa.',
  COMPLETED: 'Dự án đã hoàn tất, không cần nộp thêm phim.',
  REMOVED: 'Phim đã được gỡ khỏi nền tảng, không nộp phim được nữa.',
  DRAFT: 'Dự án chưa bắt đầu sản xuất.',
};

/** Episode states in which the API accepts a (new) film from the studio. */
const SUBMITTABLE_STATUSES: readonly EpisodeStatus[] = ['AWAITING_MEDIA', 'IN_REVIEW', 'CHANGES_REQUESTED'];

export type SubmitCheck = { allowed: true } | { allowed: false; reason: string };

/**
 * The studio delivers only while the project is in production (never once stopped or cancelled), after both
 * signatures, and only while the episode waits for a film or a fix.
 */
export function canSubmit(projectStatus: ProjectStatus, contractSigned: boolean, status: EpisodeStatus): SubmitCheck {
  if (isClosedProject(projectStatus)) return { allowed: false, reason: PROJECT_BLOCK[projectStatus] ?? '' };
  if (!contractSigned) return { allowed: false, reason: 'Hợp đồng chưa được ký đủ hai bên.' };
  if (!DELIVERY_PROJECT_STATUSES.includes(projectStatus)) {
    return { allowed: false, reason: PROJECT_BLOCK[projectStatus] ?? 'Dự án chưa nhận phim lúc này.' };
  }
  if (!SUBMITTABLE_STATUSES.includes(status)) {
    // 04/12/2026: the episode status badge already says why; no extra sentence under the card.
    return { allowed: false, reason: '' };
  }
  return { allowed: true };
}

/**
 * Only the latest delivery of an episode, once its processing failed, can be processed again (e.g. after fixing the
 * link), and only while the project is in production.
 */
export const canRetry = (projectStatus: ProjectStatus, delivery: Pick<Delivery, 'ingestStatus'> | null | undefined) =>
  DELIVERY_PROJECT_STATUSES.includes(projectStatus) && delivery?.ingestStatus === 'FAILED';

type Placed = { id: string; seasonNumber: number; episodeNumber: number };

/** Episodes are numbered across the film in the API; the studio counts them within their season. */
function episodeOrdinal(episodes: readonly Placed[], episode: Placed): number {
  const inSeason = episodes.filter((other) => other.seasonNumber === episode.seasonNumber);
  return inSeason.filter((other) => other.episodeNumber <= episode.episodeNumber).length;
}

/** "Mùa 2 · Tập 1" for a multi-season film, "Tập 3" otherwise. */
export function episodePlace(
  episodes: readonly Placed[],
  episode: Placed,
  projectType: ProjectDetail['projectType'],
): string {
  const number = `Tập ${episodeOrdinal(episodes, episode)}`;
  return projectType === 'MULTI_SEASON' ? `Mùa ${episode.seasonNumber} · ${number}` : number;
}

/** The title after the place, unless it only repeats "Tập N". */
export function episodeHeading(place: string, title: string): string {
  return place.endsWith(title) ? place : `${place}: ${title}`;
}
