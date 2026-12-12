import Link from 'next/link';

import { Badge, BUTTON, type Tone } from './ui';
import { RetryDeliveryButton } from './RetryDeliveryButton';
import { EpisodeUploadProgress } from './UploadProgress';
import { canRetry, canSubmit, EPISODE_STATUS_LABEL, episodeHeading, INGEST_STATUS_LABEL } from '@/lib/domain/episode';
import { daysUntil, formatBytes, formatDate, formatDateTime, formatDuration, UNKNOWN_STATUS } from '@/lib/format';
import type { EpisodeStatus, PortalEpisode, ProjectStatus } from '@/lib/api/types';
import { inVietnamese } from '@/lib/api/apiMessages';

const TONE: Partial<Record<EpisodeStatus, Tone>> = {
  AWAITING_MEDIA: 'action',
  CHANGES_REQUESTED: 'action',
  PROCESSING: 'waiting',
  IN_REVIEW: 'waiting',
  APPROVED: 'done',
  LABELED: 'done',
  COMPLIANCE_PASSED: 'done',
  SCHEDULED: 'done',
  PUBLISHED: 'done',
};

function Deadline({ iso, open }: { iso: string | null; open: boolean }) {
  if (!iso) return <span className="text-muted">Chưa đặt hạn</span>;
  const days = daysUntil(iso);
  let note = '';
  if (open && days !== null) note = days < 0 ? ` (quá hạn ${-days} ngày)` : days === 0 ? ' (hôm nay)' : ` (còn ${days} ngày)`;
  return <span className={open && days !== null && days < 0 ? 'text-red-600 dark:text-red-300' : ''}>{formatDate(iso)}{note}</span>;
}

/** An episode the studio owes: deadline, state, its latest delivery and what AI Cinema asked to change. */
export function EpisodeCard({
  projectId,
  projectStatus,
  episode,
  place,
  contractSigned,
}: {
  projectId: string;
  projectStatus: ProjectStatus;
  episode: PortalEpisode;
  /** "Tập N", counted within the season (the season heading sits above the card). */
  place?: string;
  contractSigned: boolean;
}) {
  const check = canSubmit(projectStatus, contractSigned, episode.status);
  const delivery = episode.latestDelivery;
  const deadline = episode.deliveryDeadline ?? episode.dueDate;
  return (
    <article className="space-y-3.5 p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold">{episodeHeading(place ?? `Tập ${episode.episodeNumber}`, episode.title)}</h3>
          <p className="mt-0.5 text-sm text-muted">
            Hạn phải giao: <Deadline iso={deadline} open={check.allowed} /> · Thời lượng mục tiêu {formatDuration(episode.targetDurationSeconds)}
          </p>
        </div>
        <Badge tone={TONE[episode.status] ?? 'muted'}>{EPISODE_STATUS_LABEL[episode.status] ?? UNKNOWN_STATUS}</Badge>
      </div>
      {episode.script?.trim() && (
        <details className="rounded-2xl border border-border bg-background p-4">
          <summary className="cursor-pointer text-sm font-semibold">Kịch bản tập</summary>
          <pre className="mt-3 max-h-[32rem] overflow-auto whitespace-pre-wrap font-sans text-sm leading-relaxed">{episode.script}</pre>
        </details>
      )}
      {!!episode.scriptFiles?.length && (
        <ul aria-label="Tệp kịch bản tập" className="space-y-2 text-sm">
          {episode.scriptFiles.map((file) => (
            <li key={file.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>{file.fileName} · bản {file.version} · {formatBytes(file.sizeBytes)}</span>
              <a href={`/api/projects/${projectId}/idea-files/${file.id}`} className="font-semibold underline" download>
                Tải tệp kịch bản
              </a>
            </li>
          ))}
        </ul>
      )}
      <EpisodeUploadProgress episodeId={episode.id} />
      {delivery ? (
        <div className="rounded-2xl border border-border bg-background p-4 text-sm">
          <p>
            Mới nhất: <strong>bản {delivery.version}</strong> · {INGEST_STATUS_LABEL[delivery.ingestStatus] ?? UNKNOWN_STATUS} ·{' '}
            {formatDateTime(delivery.createdAt)}
          </p>
          {delivery.failureReason && <p className="mt-1 text-red-600 dark:text-red-300">Lỗi xử lý: {inVietnamese(delivery.failureReason, 'Xử lý video không thành công. Hãy xử lý lại hoặc nộp bản khác.')}</p>}
          {canRetry(projectStatus, delivery) && <RetryDeliveryButton mediaAssetId={delivery.id} version={delivery.version} />}
        </div>
      ) : (
        <p className="text-sm text-muted">Chưa có bản nộp nào.</p>
      )}
      {delivery?.changeRequest && (
        <div className="space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm dark:border-amber-500/30 dark:bg-amber-500/10">
          <p className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-200">
            AI Cinema yêu cầu sửa ({formatDateTime(delivery.changeRequest.createdAt)})
          </p>
          <p className="whitespace-pre-line">{delivery.changeRequest.comments || 'Không có ghi chú.'}</p>
        </div>
      )}
      {check.allowed ? (
        <Link href={`/projects/${projectId}/episodes/${episode.id}`} className={BUTTON}>
          {delivery ? 'Nộp lại phim' : 'Nộp phim'}
        </Link>
      ) : (
        check.reason && <p className="text-xs text-muted">{check.reason}</p>
      )}
    </article>
  );
}
