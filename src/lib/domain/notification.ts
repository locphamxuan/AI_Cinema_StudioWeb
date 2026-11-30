import type { PortalNotification } from '@/lib/api/types';
import type { Tone } from '@/components/ui';

/**
 * The Studio Web page a notification points to (`/contracts`, `/projects/{id}`, `/projects/{id}/episodes/{id}`),
 * or null for anything that is not a path of this site: a notification never sends the studio elsewhere.
 */
export function portalPath(link: string | null | undefined): string | null {
  if (!link || !link.startsWith('/') || link.startsWith('//') || link.includes('\\')) return null;
  return link;
}

/**
 * The kinds the API sends to studio accounts (BE `notifications.studioAccountIds` callers): a short tag and its
 * colour. Any other kind is shown without a tag.
 */
const KIND: Record<string, { tag: string; tone: Tone }> = {
  CONTRACT_UPDATED: { tag: 'Hợp đồng', tone: 'waiting' },
  CONTENT_CHANGES_REQUESTED: { tag: 'Cần sửa phim', tone: 'action' },
  CONTENT_APPROVED: { tag: 'Phim đã duyệt', tone: 'done' },
  MEDIA_FAILED: { tag: 'Lỗi xử lý phim', tone: 'action' },
  HLS_LINK_DEAD: { tag: 'Link phim lỗi', tone: 'action' },
  EPISODE_OVERDUE: { tag: 'Trễ hạn', tone: 'action' },
  PROJECT_CANCELLED: { tag: 'Dự án đã dừng', tone: 'danger' },
};

/** The tag of a notification; the API sends a stopped and a cancelled project under the same kind. */
export function notificationKind(item: Pick<PortalNotification, 'type' | 'title'>): { tag: string; tone: Tone } | null {
  if (item.type === 'PROJECT_CANCELLED' && /huỷ|hủy/.test(item.title)) return { tag: 'Dự án đã huỷ', tone: 'danger' };
  return KIND[item.type] ?? null;
}

/** "2026-11-20" in a sentence of the API → "20/11/2026". */
const isoDays = (text: string) => text.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3/$2/$1');

/** The platform staff are "AI Cinema" on every studio screen, whoever of them acted. */
const asAiCinema = (text: string) => text.replace(/\b(?:Reviewer|Content Manager|Admin)(?: AI Cinema)?\b/g, 'AI Cinema');

/**
 * Title and body as the studio reads them: the staff named "AI Cinema", dates as dd/mm/yyyy, the reason of a stopped
 * or cancelled project marked as such, and the dead-link note (written for the Content Manager) said to the studio.
 */
export function studioWording(item: Pick<PortalNotification, 'type' | 'title' | 'body'>): { title: string; body: string | null } {
  const title = asAiCinema(item.title);
  if (!item.body) return { title, body: null };
  if (item.type === 'PROJECT_CANCELLED') return { title, body: `Lý do: ${item.body}` };
  if (item.type === 'HLS_LINK_DEAD') return { title, body: 'Link phim của tập này không mở được nữa. Hãy sửa link hoặc nộp lại tập.' };
  return { title, body: isoDays(asAiCinema(item.body)) };
}
