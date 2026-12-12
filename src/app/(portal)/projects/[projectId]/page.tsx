import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { EpisodeCard } from '@/components/EpisodeCard';
import { IdeaFileButtons } from '@/components/IdeaFileButtons';
import { PosterUpload } from '@/components/PosterUpload';
import { Badge, CARD, EmptyNote, Facts, Guarded, InfoCard, PageTitle } from '@/components/ui';
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_TONE, hasSignedContract } from '@/lib/domain/contract';
import { acceptsPoster, closedProjectNote, episodePlace, isClosedProject, PROJECT_STATUS_LABEL } from '@/lib/domain/episode';
import { formatDateTime, formatVnd, UNKNOWN_STATUS } from '@/lib/format';
import { MOVIE_PROJECT_TYPE_LABEL } from '@/lib/api/types';
import { pagePortal } from '@/lib/session/server';

export const metadata = { title: 'Chi tiết dự án - Cổng hãng phim' };

async function Project({ projectId }: { projectId: string }) {
  const project = await (await pagePortal()).project(projectId);
  const signed = hasSignedContract(project.contracts);
  const latest = [...project.contracts].sort((a, b) => b.round - a.round)[0];
  const closed = isClosedProject(project.status);
  const closedNote = closedProjectNote(project);
  const projectType = project.projectType ? MOVIE_PROJECT_TYPE_LABEL[project.projectType] : 'Chưa phân loại';
  const episodesBySeason = new Map<number, typeof project.episodes>();
  for (const episode of project.episodes) {
    const episodes = episodesBySeason.get(episode.seasonNumber) ?? [];
    episodes.push(episode);
    episodesBySeason.set(episode.seasonNumber, episodes);
  }
  return (
    <>
      <PageTitle title={project.title} description={PROJECT_STATUS_LABEL[project.status] ?? UNKNOWN_STATUS} />
      {closedNote && <InfoCard message={closedNote} />}
      {!closed && !signed && <InfoCard message="Chỉ nộp phim được khi hợp đồng đủ hai chữ ký." />}
      <div className="space-y-5">
        <section className={`${CARD} space-y-3.5 p-6`}>
          <h2 className="text-base font-bold">Thông tin dự án</h2>
          <Facts
            items={[
              [
                'Ý tưởng',
                <div key="idea" className="font-normal">
                  <span className="whitespace-pre-line">{project.ideaDescription}</span>
                  <IdeaFileButtons projectId={project.id} files={project.ideaFiles ?? []} purpose="IDEA" />
                </div>,
              ],
              [
                'Tóm tắt',
                <div key="synopsis" className="font-normal">
                  <span className="whitespace-pre-line">{project.synopsis ?? '-'}</span>
                  <IdeaFileButtons projectId={project.id} files={project.ideaFiles ?? []} purpose="SYNOPSIS" />
                </div>,
              ],
              ['Độ tuổi', project.ageRating ?? '-'],
              ['Loại phim', projectType],
              ['Ngày nhận việc', project.handedOffAt ? formatDateTime(project.handedOffAt) : 'Chưa giao việc'],
            ]}
          />
        </section>
        <section className={`${CARD} space-y-3.5 p-6`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">Hợp đồng</h2>
            <Link href="/contracts" className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-foreground hover:bg-foreground/5">
              Xem hợp đồng
            </Link>
          </div>
          {latest ? (
            <Facts
              items={[
                ['Trạng thái', <Badge key="s" tone={CONTRACT_STATUS_TONE[latest.status]}>{CONTRACT_STATUS_LABEL[latest.status]}</Badge>],
                ['Vòng', String(latest.round)],
                ['Giá trị hợp đồng', <span key="cost" className="font-mono font-bold">{formatVnd(latest.costVnd)}</span>],
              ]}
            />
          ) : (
            <p className="text-sm text-muted">Chưa có hợp đồng.</p>
          )}
        </section>
      </div>
      <PosterUpload
        projectId={project.id}
        poster={project.studioPoster ?? null}
        closed={closed}
        waitingNote={acceptsPoster(project.status) ? undefined : 'Gửi poster được khi hợp đồng đã ký đủ và dự án đang sản xuất.'}
      />
      <section className={`${CARD} overflow-hidden`}>
        <h2 className="border-b border-border px-6 py-4 text-base font-bold">Danh sách tập ({project.episodes.length})</h2>
        {project.episodes.length ? (
          [...episodesBySeason.entries()].map(([seasonNumber, episodes]) => (
            <div key={seasonNumber}>
              {(project.projectType === 'MULTI_SEASON' || project.seasonCount > 1) && <h3 className="border-y border-border bg-background px-6 py-3 text-sm font-semibold">Mùa {seasonNumber}</h3>}
              <div className="divide-y divide-border">
                {episodes.map((episode) => (
                  <EpisodeCard
                    key={episode.id}
                    projectId={project.id}
                    projectStatus={project.status}
                    episode={episode}
                    place={episodePlace(episodes, episode, null)}
                    contractSigned={signed}
                  />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="p-4">
            <EmptyNote>Dự án chưa có tập nào.</EmptyNote>
          </div>
        )}
      </section>
    </>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return (
    <>
      <Link href="/projects" className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Tất cả dự án
      </Link>
      <Guarded load={() => Project({ projectId })} />
    </>
  );
}
