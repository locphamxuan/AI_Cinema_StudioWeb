'use server';

import { revalidatePath } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { ApiError, describeError } from '@/lib/api/http';
import type { ContractOffer } from '@/lib/api/types';
import {
  isStaleRound,
  parseCostVnd,
  parseSharePercent,
  TAB_AFTER,
  type ContractAction,
  type ContractNotice,
  type ContractTab,
} from '@/lib/domain/contract';
import { withPortal } from '@/lib/session/server';

export interface ContractActionState {
  error?: string;
}

const ACTIONS: readonly ContractAction[] = ['propose', 'sign', 'counter'];

/** Reloads every page's data and shows the contracts tab with what happened (the project left the tab it was in). */
function showContracts(tab: ContractTab, notice: ContractNotice): never {
  revalidatePath('/', 'layout');
  redirect(`/contracts?tab=${tab}&notice=${notice}`);
}

/** The cost and revenue shares the studio typed, or why they cannot be sent (the API checks the ceilings again). */
function readOffer(form: FormData): { offer: ContractOffer } | { error: string } {
  const cost = parseCostVnd(String(form.get('costVnd') ?? ''));
  if (!cost.ok) return { error: cost.message };
  const svod = parseSharePercent(String(form.get('svodSharePercent') ?? ''));
  if (!svod.ok) return { error: svod.message };
  const tvod = parseSharePercent(String(form.get('tvodSharePercent') ?? ''));
  if (!tvod.ok) return { error: tvod.message };
  return { offer: { costVnd: cost.value, svodSharePercent: svod.value, tvodSharePercent: tvod.value } };
}

/**
 * One form for the three moves of the studio on a contract round; `action` says which. The API draws the signature
 * image of the studio's profile into the contract. Signing the contract it was sent (`propose`) carries an offer
 * (cost and revenue shares) only when the studio proposes other terms than those printed (`priceMode=other`).
 */
export async function actOnContract(_previous: ContractActionState, form: FormData): Promise<ContractActionState> {
  const contractId = String(form.get('contractId') ?? '');
  const action = String(form.get('action') ?? '') as ContractAction;
  if (!contractId || !ACTIONS.includes(action)) return { error: 'Yêu cầu không hợp lệ.' };
  if (form.get('agree') !== 'on') return { error: 'Vui lòng xác nhận đã đọc và đồng ý điều khoản trước khi ký.' };

  let offer: ContractOffer | undefined;
  const named = action === 'counter' || (action === 'propose' && form.get('priceMode') === 'other');
  if (named) {
    const read = readOffer(form);
    if ('error' in read) return { error: read.error };
    offer = read.offer;
  }
  try {
    await withPortal((api) => {
      if (action === 'propose') return api.proposeOffer(contractId, offer);
      // A counter always names its offer: it was read above.
      if (action === 'counter') return api.counterOffer(contractId, offer!);
      return api.signContract(contractId);
    });
  } catch (error) {
    unstable_rethrow(error);
    // AI Cinema moved the round on while the studio was on the page: show where it stands now.
    if (isStaleRound(error)) showContracts('todo', 'changed');
    // Any other conflict (profile incomplete, budget changed) is explained on a page reloaded with current data.
    if (error instanceof ApiError && error.status === 409) revalidatePath('/', 'layout');
    return { error: describeError(error) };
  }
  showContracts(TAB_AFTER[action], action);
}
