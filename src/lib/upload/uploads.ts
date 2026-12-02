'use client';

import { useSyncExternalStore } from 'react';
import { submitFilm, type SubmitResult } from '@/lib/api/submit-film';
import type { SubmissionInput } from '@/lib/domain/submission';

export type UploadPhase = 'uploading' | 'done' | 'failed';

export interface FilmUpload {
  episodeId: string;
  projectId: string;
  fileName: string;
  sizeBytes: number;
  percent: number;
  phase: UploadPhase;
  error: string | null;
  /** HTTP status of a failure (401 sends the studio back to the login page). */
  status: number | null;
}

/**
 * Films being sent, by episode. The store lives in the browser tab, outside any page, so an upload keeps running and
 * keeps its progress while the studio moves to another page of the portal; only closing or reloading the tab stops it.
 */
const uploads = new Map<string, FilmUpload>();
const listeners = new Set<() => void>();
let snapshot: FilmUpload[] = [];

function publish() {
  snapshot = [...uploads.values()];
  for (const listener of listeners) listener();
  syncUnloadGuard();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const EMPTY: FilmUpload[] = [];
const getSnapshot = () => snapshot;
const getServerSnapshot = () => EMPTY;

function patch(episodeId: string, change: Partial<FilmUpload>) {
  const current = uploads.get(episodeId);
  if (!current) return;
  uploads.set(episodeId, { ...current, ...change });
  publish();
}

// Leaving the tab while a film uploads would drop the upload: the browser warns first.
const warnOnUnload = (event: BeforeUnloadEvent) => event.preventDefault();
let guarded = false;
function syncUnloadGuard() {
  if (typeof window === 'undefined') return;
  const sending = snapshot.some((upload) => upload.phase === 'uploading');
  if (sending && !guarded) window.addEventListener('beforeunload', warnOnUnload);
  if (!sending && guarded) window.removeEventListener('beforeunload', warnOnUnload);
  guarded = sending;
}

/** Starts sending the film of an episode; a second start while one runs answers the running one's outcome. */
export function startUpload(projectId: string, episodeId: string, input: SubmissionInput): Promise<SubmitResult> {
  const running = uploads.get(episodeId);
  if (running?.phase === 'uploading') return Promise.resolve({ ok: false, status: 409, error: 'Tập này đang tải phim lên.' });
  uploads.set(episodeId, {
    episodeId,
    projectId,
    fileName: input.file?.name ?? '',
    sizeBytes: input.file?.size ?? 0,
    percent: 0,
    phase: 'uploading',
    error: null,
    status: null,
  });
  publish();
  return submitFilm(episodeId, input, (percent) => patch(episodeId, { percent })).then((result) => {
    patch(episodeId, result.ok ? { phase: 'done', percent: 100 } : { phase: 'failed', error: result.error, status: result.status });
    return result;
  });
}

/** Forgets a finished or failed upload, so the episode shows its form or its new delivery again. */
export function clearUpload(episodeId: string) {
  const current = uploads.get(episodeId);
  if (!current || current.phase === 'uploading') return;
  uploads.delete(episodeId);
  publish();
}

/** Every upload of this tab (running, done or failed). */
export function useUploads(): FilmUpload[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** The upload of one episode, if any. */
export function useUpload(episodeId: string): FilmUpload | undefined {
  return useUploads().find((upload) => upload.episodeId === episodeId);
}

/** Tests only: starts from an empty store. */
export function resetUploads() {
  uploads.clear();
  publish();
}
