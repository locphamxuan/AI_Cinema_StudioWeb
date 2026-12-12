import Link from 'next/link';

import { Pager } from '@/components/Pager';
import { Badge, BUTTON, CARD, EmptyNote, Guarded, PageTitle } from '@/components/ui';
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_TONE, paginate } from '@/lib/domain/contract';
import { PROJECT_STATUS_LABEL, PROJECT_STATUS_TONE } from '@/lib/domain/episode';
import { formatDateTime, formatVnd, UNKNOWN_STATUS } from '@/lib/format';
import { loadProjects } from '@/lib/session/portal-data';

export const metadata = { title: 'Dự án - Cổng hãng phim' };

/** Project cards per page; the API sends the whole list, newest first. */
const PAGE_SIZE = 10;

const pageHref = (page: number) => (page > 1 ? `/projects?page=${page}` : '/projects');

async function Projects({ page }: { page: number }) {
  const projects = await loadProjects();
  if (!projects.length) return <EmptyNote>Hãng phim chưa có dự án nào.</EmptyNote>;
  const shown = paginate(projects, page, PAGE_SIZE);
  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2">
        {shown.items.map((project) => (
          <li key={project.id}>
            <Link
              href={`/projects/${project.id}`}
              className={`${CARD} group flex h-full flex-col justify-between gap-4 p-6 transition-all hover:-translate-y-0.5 hover:shadow-md`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone={PROJECT_STATUS_TONE[project.status] ?? 'muted'}>
                    {PROJECT_STATUS_LABEL[project.status] ?? UNKNOWN_STATUS}
                  </Badge>
                  {project.contract && (
                    <Badge tone={CONTRACT_STATUS_TONE[project.contract.status]}>
                      Hợp đồng: {CONTRACT_STATUS_LABEL[project.contract.status]}
                    </Badge>
                  )}
                </div>
                <h2 className="text-lg font-bold tracking-tight text-foreground">{project.title}</h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                  <span className="font-medium text-foreground">{project.episodeCount} tập</span>
                  {project.contract?.costVnd != null && (
                    <span className="font-mono font-semibold text-foreground">{formatVnd(project.contract.costVnd)}</span>
                  )}
                  {project.handedOffAt && (
                    <span>Nhận việc {formatDateTime(project.handedOffAt)}</span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-end border-t border-border pt-3">
                <span className={`${BUTTON} h-8 px-3 text-xs`}>Mở dự án</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <Pager page={shown.page} pages={shown.pages} href={pageHref} label="Phân trang dự án" />
    </>
  );
}

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Number((await searchParams).page ?? 1);
  return (
    <>
      <PageTitle title="Dự án" />
      <Guarded load={() => Projects({ page })} />
    </>
  );
}
