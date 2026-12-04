'use client';

import { useActionState, useState } from 'react';
import { removeSignature, saveSignature, type SignatureState } from '@/app/actions/signature';
import type { MySignature } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';
import { SignatureField } from './SignatureField';
import { BUTTON, BUTTON_GHOST, ErrorCard, SuccessCard } from './ui';

/**
 * The studio's signature image, kept once in its profile: signing a contract draws it into the Bên B block, so no
 * image is chosen at signing time.
 */
export function SignatureForm({ signature }: { signature: MySignature }) {
  const [saved, save, saving] = useActionState<SignatureState, FormData>(saveSignature, {});
  const [removed, remove, removing] = useActionState<SignatureState>(removeSignature, {});
  const [problem, setProblem] = useState<string | null>(null);
  const [chosen, setChosen] = useState(false);
  const state = removing || removed.done || removed.error ? removed : saved;
  const busy = saving || removing;

  return (
    <div className="space-y-4">
      {state.done && <SuccessCard message={state.done} />}
      {(problem ?? state.error) && <ErrorCard message={problem ?? state.error ?? ''} />}
      {signature.hasSignature ? (
        <figure className="rounded-lg border border-border bg-white p-3 text-slate-900 dark:bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element -- a private image streamed through /api/signature */}
          <img
            src={`/api/signature?v=${encodeURIComponent(signature.updatedAt ?? '')}`}
            alt="Ảnh chữ ký hiện tại của Hãng phim"
            className="mx-auto h-20 max-w-full object-contain"
          />
          <figcaption className="mt-2 border-t border-slate-300 pt-1 text-center text-xs text-slate-600">
            Cập nhật lúc {signature.updatedAt ? formatDateTime(signature.updatedAt) : '-'}
          </figcaption>
        </figure>
      ) : (
        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">Chưa có ảnh chữ ký: cần tải lên trước khi ký hợp đồng.</p>
      )}
      <form action={save} className="space-y-3">
        <SignatureField
          onChange={(file, issue) => {
            setChosen(Boolean(file));
            setProblem(issue);
          }}
        />
        <div className="flex flex-wrap justify-end gap-2">
          {signature.hasSignature && (
            <button type="submit" formAction={remove} formNoValidate disabled={busy} className={BUTTON_GHOST}>
              Xoá ảnh chữ ký
            </button>
          )}
          <button type="submit" disabled={busy || !chosen} className={BUTTON}>
            {saving ? 'Đang lưu…' : 'Lưu ảnh chữ ký'}
          </button>
        </div>
      </form>
    </div>
  );
}
