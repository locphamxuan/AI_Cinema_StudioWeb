'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { Send } from 'lucide-react';
import { EXPIRED_LOGIN_PATH } from '@/lib/session/paths';
import { LABEL_TYPES, validateSubmission, type SubmissionInput } from '@/lib/domain/submission';
import { formatBytes } from '@/lib/format';
import { clearUpload, startUpload, useUpload } from '@/lib/upload/uploads';
import type { AiDisclosure, LabelType } from '@/lib/api/types';
import { AiDisclosureFields } from './AiDisclosureFields';
import { ConfirmDialog } from './ConfirmDialog';
import { UploadBar } from './UploadProgress';
import { BUTTON, ErrorCard, INPUT, SuccessCard } from './ui';

const EMPTY_DISCLOSURE: AiDisclosure = { aiGeneratedParts: [], noRealPersonLikeness: false, noCopyrightedMaterial: false };

/**
 * Delivers the film of one episode to the Content Manager as a file, with the AI Disclosure. The upload runs in a
 * store outside this page, so the studio may open other pages meanwhile; coming back shows its progress.
 */
export function SubmitFilmForm({ projectId, episodeId }: { projectId: string; episodeId: string }) {
  const router = useRouter();
  const upload = useUpload(episodeId);
  const [file, setFile] = useState<File | null>(null);
  const [disclosure, setDisclosure] = useState<AiDisclosure>(EMPTY_DISCLOSURE);
  const [labelType, setLabelType] = useState<LabelType | ''>('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const closeConfirm = useCallback(() => setConfirming(false), []);
  const input: SubmissionInput = { file, disclosure, proposedLabelType: labelType, note };

  /** Checks everything in the browser, then asks for confirmation before anything is sent. */
  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const problems = validateSubmission(input);
    setErrors(problems);
    if (!problems.length) setConfirming(true);
  }

  async function send() {
    setConfirming(false);
    // Checked again: nothing may have changed since the confirmation opened, but the film is only sent if valid.
    const problems = validateSubmission(input);
    setErrors(problems);
    if (problems.length) return;
    const result = await startUpload(projectId, episodeId, input);
    if (!result.ok && result.status === 401) router.push(EXPIRED_LOGIN_PATH);
  }

  if (upload?.phase === 'uploading') {
    return (
      <div className="space-y-3">
        <UploadBar upload={upload} />
        <p className="text-xs text-muted">Có thể mở trang khác trong Cổng hãng phim; phim vẫn tiếp tục tải lên. Đừng đóng hoặc tải lại trang này.</p>
      </div>
    );
  }

  // No router.refresh(): the episode is no longer open for delivery, so a refreshed page would replace this
  // confirmation with "cannot deliver". The project page loads fresh data when the studio goes back to it.
  if (upload?.phase === 'done') {
    return (
      <div className="space-y-3">
        <SuccessCard message="Đã nộp phim cho AI Cinema. AI Cinema đang xử lý video." />
        <Link href={`/projects/${projectId}`} className={BUTTON} onClick={() => clearUpload(episodeId)}>
          Về trang dự án
        </Link>
      </div>
    );
  }

  const failure = upload?.phase === 'failed' ? upload.error : null;
  const shown = failure ? [...errors, failure] : errors;

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <fieldset className="space-y-2">
        <legend className="font-semibold">Tệp phim</legend>
        <input
          type="file"
          aria-label="Tệp phim"
          accept="video/mp4,video/quicktime,video/x-m4v,.mp4,.m4v,.mov"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            clearUpload(episodeId);
          }}
          className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-accent/10 file:px-4 file:py-2 file:font-semibold file:text-accent"
        />
        <p className="text-xs text-muted">
          {file
            ? `Đã chọn ${file.name} (${formatBytes(file.size)}).`
            : 'MP4, M4V hoặc MOV, tối đa 2 GB, có sẵn phụ đề tiếng Anh bật/tắt được trong tệp (không in cứng lên hình).'}
        </p>
      </fieldset>
      <AiDisclosureFields disclosure={disclosure} onDisclosure={setDisclosure} labelType={labelType} onLabelType={setLabelType} />
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Ghi chú cho AI Cinema (không bắt buộc)</span>
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={2000} className={INPUT} placeholder="Ví dụ: Bản sửa theo góp ý, đã thay nhạc nền ở phút 3." />
      </label>
      {shown.length > 0 && (
        <div className="space-y-2">
          {shown.map((message) => (
            <ErrorCard key={message} message={message} />
          ))}
        </div>
      )}
      <button type="submit" className={BUTTON}>
        <Send className="h-4 w-4" aria-hidden="true" /> Nộp phim cho AI Cinema
      </button>
      <ConfirmDialog open={confirming} title="Nộp phim cho AI Cinema?" confirmLabel="Nộp phim" onConfirm={send} onCancel={closeConfirm}>
        <p className="break-words">
          Tệp: <strong>{file?.name}</strong> ({formatBytes(file?.size ?? 0)})
        </p>
        <p>
          Nhãn AI đề xuất: <strong>{LABEL_TYPES.find((item) => item.value === labelType)?.label ?? '-'}</strong>
        </p>
        <p className="text-muted">Đây là một bản mới để AI Cinema duyệt; bản cũ vẫn được lưu.</p>
      </ConfirmDialog>
    </form>
  );
}
