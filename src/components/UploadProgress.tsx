'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useUpload, type FilmUpload } from '@/lib/upload/uploads';
import { formatBytes } from '@/lib/format';

/** The bar and the line under it: percent while sending, then sent or failed. */
export function UploadBar({ upload }: { upload: FilmUpload }) {
  const failed = upload.phase === 'failed';
  const done = upload.phase === 'done';
  return (
    <div className="space-y-1" aria-live="polite">
      <div
        role="progressbar"
        aria-label={`Tải phim ${upload.fileName}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={upload.percent}
        className="h-2 overflow-hidden rounded-full bg-foreground/10"
      >
        <div
          className={`h-full transition-all ${failed ? 'bg-red-500 dark:bg-red-400' : done ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-accent'}`}
          style={{ width: `${upload.percent}%` }}
        />
      </div>
      <p className={`text-xs ${failed ? 'text-red-600 dark:text-red-300' : 'text-muted'}`}>
        {failed
          ? `Tải ${upload.fileName} không thành công: ${upload.error ?? 'lỗi không rõ'}`
          : done
            ? `Đã tải xong ${upload.fileName}; AI Cinema đang xử lý video.`
            : `Đang tải lên ${upload.percent}% · ${upload.fileName} (${formatBytes(upload.sizeBytes)})`}
      </p>
    </div>
  );
}

/**
 * Progress of the film this tab is sending for an episode, next to the episode on the project page. Once the film
 * is in, the page reloads its data so the new delivery shows.
 */
export function EpisodeUploadProgress({ episodeId }: { episodeId: string }) {
  const upload = useUpload(episodeId);
  return upload ? <TrackedUpload upload={upload} /> : null;
}

function TrackedUpload({ upload }: { upload: FilmUpload }) {
  const router = useRouter();
  const refreshed = useRef(false);
  useEffect(() => {
    if (upload.phase === 'done' && !refreshed.current) {
      refreshed.current = true;
      router.refresh();
    }
  }, [upload.phase, router]);
  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <UploadBar upload={upload} />
    </div>
  );
}
