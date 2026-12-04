'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { describeError } from '@/lib/api/http';
import { checkSignatureImage } from '@/lib/domain/contract';
import { withPortal } from '@/lib/session/server';

export interface SignatureState {
  error?: string;
  done?: string;
}

/** Saves the studio's signature image in its profile; every contract it signs afterwards carries this image. */
export async function saveSignature(_previous: SignatureState, form: FormData): Promise<SignatureState> {
  const signature = checkSignatureImage(form.get('file'));
  if (!signature.ok) return { error: signature.message };
  try {
    await withPortal((api) => api.uploadSignature(signature.file));
  } catch (error) {
    unstable_rethrow(error);
    return { error: describeError(error) };
  }
  revalidatePath('/', 'layout');
  return { done: 'Đã lưu ảnh chữ ký. Khi bấm ký hợp đồng, hệ thống tự ghép ảnh này vào ô Bên B.' };
}

/** Removes the signature image from the profile. */
export async function removeSignature(): Promise<SignatureState> {
  try {
    await withPortal((api) => api.removeSignature());
  } catch (error) {
    unstable_rethrow(error);
    return { error: describeError(error) };
  }
  revalidatePath('/', 'layout');
  return { done: 'Đã xoá ảnh chữ ký.' };
}
