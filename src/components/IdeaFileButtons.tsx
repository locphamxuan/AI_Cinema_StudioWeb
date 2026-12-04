import { Download } from 'lucide-react';
import type { StudioIdeaFile } from '@/lib/api/types';
import { formatBytes } from '@/lib/format';

/**
 * 04/12/2026: the idea files of one purpose as download buttons right under the idea (IDEA) or the synopsis
 * (SYNOPSIS), each in its latest version, instead of a separate "Tài liệu ý tưởng" card.
 */
export function IdeaFileButtons({ projectId, files, purpose }: { projectId: string; files: StudioIdeaFile[]; purpose: StudioIdeaFile['purpose'] }) {
  const mine = files.filter((file) => file.purpose === purpose);
  if (!mine.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {mine.map((file) => (
        <a
          key={file.id}
          href={`/api/projects/${projectId}/idea-files/${file.id}`}
          aria-label={`Tải ${file.fileName}`}
          title={`Bản ${file.version} · ${formatBytes(file.sizeBytes)}`}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-semibold text-foreground hover:bg-foreground/5"
        >
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{file.fileName}</span>
        </a>
      ))}
    </div>
  );
}
