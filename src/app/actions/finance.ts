'use server';

import { revalidatePath } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { describeError } from '@/lib/api/http';
import { checkDisputeReason } from '@/lib/domain/finance';
import { withPortal } from '@/lib/session/server';

export interface StatementAnswerState {
  error?: string;
}

/**
 * The studio's answer to a statement within its 7 days (contract clause 3.7): acknowledge it, or dispute it with a
 * reason, which holds the payment until AI Cinema answers.
 */
export async function answerStatement(_previous: StatementAnswerState, form: FormData): Promise<StatementAnswerState> {
  const statementId = String(form.get('statementId') ?? '');
  const answer = String(form.get('answer') ?? '');
  if (!statementId || !['acknowledge', 'dispute'].includes(answer)) return { error: 'Yêu cầu không hợp lệ.' };
  const reason = String(form.get('reason') ?? '').trim();
  if (answer === 'dispute') {
    const problem = checkDisputeReason(reason);
    if (problem) return { error: problem };
  }
  try {
    await withPortal((api) =>
      answer === 'acknowledge' ? api.acknowledgeStatement(statementId) : api.disputeStatement(statementId, reason),
    );
  } catch (error) {
    unstable_rethrow(error);
    revalidatePath('/finance', 'layout');
    return { error: describeError(error) };
  }
  revalidatePath('/finance', 'layout');
  // The statement no longer waits for the studio: its page says what happened instead of the form.
  redirect(`/finance/${encodeURIComponent(statementId)}?notice=${answer === 'acknowledge' ? 'acknowledged' : 'disputed'}`);
}
