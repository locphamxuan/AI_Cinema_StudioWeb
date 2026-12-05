'use client';

import Link from 'next/link';
import { useActionState, useCallback, useRef, useState } from 'react';
import { PenLine } from 'lucide-react';
import { actOnContract, type ContractActionState } from '@/app/actions/contracts';
import { checkNewCost, parseCostVnd, type ContractAction } from '@/lib/domain/contract';
import { formatVnd } from '@/lib/format';
import { ConfirmDialog } from './ConfirmDialog';
import { BUTTON, BUTTON_GHOST, ErrorCard, INPUT } from './ui';

const SUBMIT_LABEL: Record<ContractAction, string> = {
  propose: 'Ký hợp đồng',
  sign: 'Đồng ý giá và ký',
  counter: 'Gửi đề xuất giá khác',
};

const CONFIRM_TITLE: Record<ContractAction, string> = {
  propose: 'Ký hợp đồng?',
  sign: 'Đồng ý giá AI Cinema và ký hợp đồng?',
  counter: 'Gửi đề xuất giá khác?',
};

const CONFIRM_NOTE: Record<ContractAction, string> = {
  propose: 'Sau khi ký, Hãng phim không sửa được vòng này; AI Cinema sẽ ký phần Bên A hoặc đề xuất giá khác.',
  sign: 'Hợp đồng sẽ đủ hai chữ ký và không thể huỷ trên Cổng hãng phim.',
  counter: 'Giá này được gửi cho AI Cinema; AI Cinema sẽ ký đồng ý hoặc đề xuất lại.',
};

/** On the contract it was sent, the studio signs at the offered value or proposes another price, higher or lower. */
type PriceMode = 'budget' | 'other';

function CostField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const parsed = value ? parseCostVnd(value) : null;
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="block text-xs font-semibold text-muted">Giá sản xuất (VND, tròn nghìn đồng)</span>
      <input
        name="costVnd"
        inputMode="numeric"
        autoComplete="off"
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT}
        placeholder="Ví dụ: 170.000.000"
        aria-invalid={parsed ? !parsed.ok : undefined}
      />
      {parsed && (
        <span className={`block text-xs ${parsed.ok ? 'text-muted' : 'text-red-600 dark:text-red-300'}`}>
          {parsed.ok ? `= ${formatVnd(parsed.value)}` : parsed.message}
        </span>
      )}
    </label>
  );
}

/**
 * The studio's move on a round waiting for it: sign the contract it was sent, at the offered value or at another
 * cost (SENT), or agree with / counter AI Cinema (ADMIN_COUNTERED). The system draws the signature image of the
 * studio's profile into the same contract, so the signed copy looks exactly like the one downloaded.
 */
export function ContractActions({
  contractId,
  actions,
  adminCost,
  budgetVnd,
  hasSignature,
}: {
  contractId: string;
  actions: ContractAction[];
  adminCost: number | null;
  budgetVnd: number;
  /** Signing draws the profile's signature image: without one the studio is sent to its profile first. */
  hasSignature: boolean;
}) {
  const [state, formAction, pending] = useActionState<ContractActionState, FormData>(actOnContract, {});
  const [mode, setMode] = useState<ContractAction>(actions[0]);
  const [priceMode, setPriceMode] = useState<PriceMode>('budget');
  const [cost, setCost] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  /** Set only by the dialog's confirm button: any other submit (Enter in the cost field) goes through review(). */
  const confirmedRef = useRef(false);
  const closeConfirm = useCallback(() => setConfirming(false), []);

  // Signing at the ceiling needs one: an unfunded or fully committed budget leaves nothing to sign for (409 at the API).
  if (actions.includes('propose') && budgetVnd <= 0) {
    return <ErrorCard message="Dự án chưa còn ngân sách sản xuất để ký hợp đồng này. Vui lòng liên hệ AI Cinema để bổ sung ngân sách." />;
  }
  const needsCost = mode === 'counter' || (mode === 'propose' && priceMode === 'other');
  const parsedCost = parseCostVnd(cost);
  const signedCost = mode === 'sign' ? adminCost : mode === 'propose' && priceMode === 'budget' ? budgetVnd : null;

  /** Checks the form in the browser first, then asks for confirmation. */
  function review() {
    const form = formRef.current;
    if (!hasSignature) return setProblem('Vui lòng tải ảnh chữ ký trong Hồ sơ pháp lý trước khi ký.');
    if (!form?.reportValidity()) return;
    if (needsCost && !parsedCost.ok) return setProblem(parsedCost.message);
    const unchanged = mode === 'counter' && parsedCost.ok ? checkNewCost(parsedCost.value, adminCost) : null;
    if (unchanged) return setProblem(unchanged);
    setProblem(null);
    setConfirming(true);
  }

  function confirm() {
    setConfirming(false);
    confirmedRef.current = true;
    formRef.current?.requestSubmit();
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    const confirmed = confirmedRef.current;
    confirmedRef.current = false;
    if (confirmed && !pending) return;
    event.preventDefault();
    if (!pending) review();
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={onSubmit}
      className="space-y-4 rounded-lg border border-border bg-background p-4 sm:p-5"
    >
      <input type="hidden" name="contractId" value={contractId} />
      <input type="hidden" name="action" value={mode} />
      <input type="hidden" name="priceMode" value={priceMode} />
      {actions.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lựa chọn của Hãng phim">
          {actions.map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => setMode(action)}
              aria-pressed={mode === action}
              className={`${BUTTON_GHOST} text-xs aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white dark:aria-pressed:text-slate-900`}
            >
              {action === 'sign' ? 'Đồng ý giá AI Cinema' : 'Đề xuất giá khác'}
            </button>
          ))}
        </div>
      )}
      {mode === 'propose' && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Giá Hãng phim ký">
          {(['budget', 'other'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setPriceMode(option)}
              aria-pressed={priceMode === option}
              className={`${BUTTON_GHOST} text-xs aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white dark:aria-pressed:text-slate-900`}
            >
              {option === 'budget' ? `Ký đúng giá đề nghị ${formatVnd(budgetVnd)}` : 'Đề xuất giá khác'}
            </button>
          ))}
        </div>
      )}
      {mode === 'sign' && adminCost !== null && (
        <p className="text-sm">
          Ký đồng ý với giá AI Cinema đề xuất: <strong className="font-mono">{formatVnd(adminCost)}</strong>. Hợp đồng sẽ đủ hai chữ ký.
        </p>
      )}
      {needsCost && <CostField value={cost} onChange={setCost} />}
      {hasSignature ? (
        <p className="text-xs text-muted">Khi ký, hệ thống tự ghép ảnh chữ ký trong hồ sơ của Hãng phim vào ô Bên B rồi gửi cho AI Cinema.</p>
      ) : (
        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
          Hãng phim chưa có ảnh chữ ký.{' '}
          <Link href="/profile" className="underline underline-offset-2">
            Tải ảnh chữ ký trong Hồ sơ pháp lý
          </Link>{' '}
          trước khi ký.
        </p>
      )}
      <label className="flex items-start gap-2.5 text-sm cursor-pointer">
        <input type="checkbox" name="agree" required className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
        <span>Tôi đã đọc điều khoản và ký hợp đồng thay mặt Hãng phim.</span>
      </label>
      {(problem ?? state.error) && <ErrorCard message={problem ?? state.error ?? ''} />}
      <button type="button" onClick={review} disabled={pending || !hasSignature} className={BUTTON}>
        <PenLine className="h-4 w-4" aria-hidden="true" />
        {pending ? 'Đang gửi…' : SUBMIT_LABEL[mode]}
      </button>
      <ConfirmDialog open={confirming} title={CONFIRM_TITLE[mode]} confirmLabel={SUBMIT_LABEL[mode]} onConfirm={confirm} onCancel={closeConfirm}>
        <p>
          Giá sản xuất:{' '}
          <strong className="tabular-nums">{needsCost ? (parsedCost.ok ? formatVnd(parsedCost.value) : '-') : formatVnd(signedCost)}</strong>
        </p>
        <p>Ảnh chữ ký trong hồ sơ của Hãng phim sẽ được ghép vào hợp đồng.</p>
        <p className="text-muted">{CONFIRM_NOTE[mode]}</p>
      </ConfirmDialog>
    </form>
  );
}
