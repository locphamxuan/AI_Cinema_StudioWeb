'use client';

import { useActionState, useCallback, useRef, useState } from 'react';
import { answerStatement, type StatementAnswerState } from '@/app/actions/finance';
import { checkDisputeReason } from '@/lib/domain/finance';
import { formatDateTime } from '@/lib/format';
import { ConfirmDialog } from './ConfirmDialog';
import { BUTTON, BUTTON_GHOST, ErrorCard, INPUT } from './ui';

type Answer = 'acknowledge' | 'dispute';

/** Acknowledge the statement or dispute it with a reason, before its deadline; past it, it counts as acknowledged. */
export function StatementAnswer({ statementId, acknowledgeBy }: { statementId: string; acknowledgeBy: string | null }) {
  const [state, formAction, pending] = useActionState<StatementAnswerState, FormData>(answerStatement, {});
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [reason, setReason] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmedRef = useRef(false);
  const close = useCallback(() => setAnswer(null), []);

  const ask = (next: Answer) => {
    const why = next === 'dispute' ? checkDisputeReason(reason) : null;
    setProblem(why);
    if (!why) setAnswer(next);
  };

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={(event) => {
        if (!confirmedRef.current || pending) event.preventDefault();
        confirmedRef.current = false;
      }}
      className="space-y-3 rounded-lg border border-border bg-background p-4"
    >
      <input type="hidden" name="statementId" value={statementId} />
      <input type="hidden" name="answer" value={answer ?? ''} />
      <p className="text-sm">
        Vui lòng kiểm tra và xác nhận bảng kê trước <strong>{formatDateTime(acknowledgeBy)}</strong>. Quá hạn, bảng kê được tự động
        xác nhận.
      </p>
      <label className="block space-y-1.5 text-sm">
        <span className="block text-xs font-semibold text-muted">Lý do khiếu nại (nếu không đồng ý)</span>
        <textarea name="reason" rows={3} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} className={INPUT} />
      </label>
      {(problem ?? state.error) && <ErrorCard message={problem ?? state.error ?? ''} />}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => ask('acknowledge')} disabled={pending} className={BUTTON}>
          Xác nhận bảng kê
        </button>
        <button type="button" onClick={() => ask('dispute')} disabled={pending} className={BUTTON_GHOST}>
          Gửi khiếu nại
        </button>
      </div>
      <ConfirmDialog
        open={answer !== null}
        title={answer === 'dispute' ? 'Gửi khiếu nại bảng kê?' : 'Xác nhận bảng kê?'}
        confirmLabel={answer === 'dispute' ? 'Gửi khiếu nại' : 'Xác nhận'}
        onCancel={close}
        onConfirm={() => {
          confirmedRef.current = true;
          formRef.current?.requestSubmit();
          setAnswer(null);
        }}
      >
        <p>
          {answer === 'dispute'
            ? 'Thanh toán của bảng kê được tạm giữ cho tới khi AI Cinema trả lời khiếu nại.'
            : 'Hãng phim đồng ý với số liệu của bảng kê; AI Cinema sẽ thanh toán theo hợp đồng.'}
        </p>
      </ConfirmDialog>
    </form>
  );
}
