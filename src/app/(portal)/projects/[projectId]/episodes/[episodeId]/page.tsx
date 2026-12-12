import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { SubmitFilmForm } from '@/components/SubmitFilmForm';
import { CARD, ErrorCard, Guarded, InfoCard, PageTitle } from '@/components/ui';
import { hasSignedContract } from '@/lib/domain/contract';
import { canSubmit, EPISODE_STATUS_LABEL, episodeHeading, episodePlace } from '@/lib/domain/episode';
import { formatDate, formatDuration, UNKNOWN_STATUS } from '@/lib/format';
import { pagePortal } from '@/lib/session/server';

export const metadata = { title: 'Nộp phim - Cổng hãng phim' };

async function Submit({ projectId, episodeId }: { projectId: string; episodeId: string }) {
  const project = await (await pagePortal()).project(projectId);
  const episode = project.episodes.find((item) => item.id === episodeId);
  if (!episode) return <ErrorCard message="Không tìm thấy tập này trong dự án." />;
  const check = canSubmit(project.status, hasSignedContract(project.contracts), episode.status);
  const changeRequest = episode.latestDelivery?.changeRequest;
  return (
    <>
      <PageTitle
        title={`Nộp phim - ${episodeHeading(episodePlace(project.episodes, episode, project.projectType), episode.title)}`}
        description={`${project.title} · ${EPISODE_STATUS_LABEL[episode.status] ?? UNKNOWN_STATUS} · Hạn phải giao ${formatDate(
          episode.deliveryDeadline ?? episode.dueDate,
        )} · Thời lượng mục tiêu ${formatDuration(episode.targetDurationSeconds)}`}
      />
      {changeRequest && (
        <section className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm dark:border-amber-500/30 dark:bg-amber-500/10">
          <h2 className="font-bold text-amber-800 dark:text-amber-200">Yêu cầu sửa của AI Cinema</h2>
          <p className="whitespace-pre-line">{changeRequest.comments || 'Không có ghi chú.'}</p>
        </section>
      )}
      {check.allowed ? (
        <section className={`${CARD} p-6`}>
          <SubmitFilmForm projectId={project.id} episodeId={episode.id} />
        </section>
      ) : (
        <InfoCard message={check.reason || `Tập đang ở trạng thái "${EPISODE_STATUS_LABEL[episode.status] ?? UNKNOWN_STATUS}", chưa nhận phim lúc này.`} />
      )}
    </>
  );
}

export default async function SubmitPage({ params }: { params: Promise<{ projectId: string; episodeId: string }> }) {
  const { projectId, episodeId } = await params;
  return (
    <>
      <Link href={`/projects/${projectId}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Về dự án
      </Link>
      <Guarded load={() => Submit({ projectId, episodeId })} />
    </>
  );
}
