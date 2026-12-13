import { describe, expect, it } from 'vitest';
import { notificationKind, portalPath, studioWording } from '@/lib/domain/notification';

describe('notifications for the studio', () => {
  it('tags every kind the API sends to studio accounts', () => {
    for (const type of [
      'CONTRACT_UPDATED',
      'CONTENT_CHANGES_REQUESTED',
      'CONTENT_APPROVED',
      'MEDIA_FAILED',
      'HLS_LINK_DEAD',
      'EPISODE_OVERDUE',
      // 13/12/2026: a due date coming, a released episode and a contract value earned.
      'EPISODE_DUE_SOON',
      'EPISODE_PUBLISHED',
      'CONTRACT_VALUE_EARNED',
    ]) {
      expect(notificationKind({ type, title: 't' })).not.toBeNull();
    }
    expect(notificationKind({ type: 'SOMETHING_NEW', title: 't' })).toBeNull();
    expect(notificationKind({ type: 'CONTRACT_VALUE_EARNED', title: 't' })).toEqual({ tag: 'Được hưởng giá trị HĐ', tone: 'done' });
  });

  it('opens the finance page and the episode page the API links to', () => {
    expect(portalPath('/finance')).toBe('/finance');
    expect(portalPath('/projects/p1/episodes/e1')).toBe('/projects/p1/episodes/e1');
  });

  it('tags a stopped project; there is no cancelled kind any more (05/12/2026)', () => {
    expect(notificationKind({ type: 'PROJECT_STOPPED', title: 'Dự án phim "A" đã bị dừng' })?.tag).toBe('Dự án đã dừng');
    expect(notificationKind({ type: 'PROJECT_CANCELLED', title: 'Dự án phim "A" đã bị huỷ' })).toBeNull();
  });

  it('names the staff AI Cinema and writes dates the Vietnamese way', () => {
    expect(
      studioWording({ type: 'CONTENT_CHANGES_REQUESTED', title: 'Reviewer yêu cầu sửa tập 1 của phim "A"', body: 'Sửa theo góp ý' }),
    ).toEqual({ title: 'AI Cinema yêu cầu sửa tập 1 của phim "A"', body: 'Sửa theo góp ý' });
    expect(studioWording({ type: 'EPISODE_OVERDUE', title: 'Trễ', body: 'Hãng phim phải giao tập này trước ngày 2026-11-20.' }).body).toBe(
      'Hãng phim phải giao tập này trước ngày 20/11/2026.',
    );
    expect(studioWording({ type: 'CONTRACT_UPDATED', title: 'Quản trị viên AI Cinema đã ký', body: null })).toEqual({ title: 'AI Cinema đã ký', body: null });
    expect(studioWording({ type: 'CONTRACT_UPDATED', title: 'Admin AI Cinema đã ký', body: null })).toEqual({ title: 'AI Cinema đã ký', body: null });
    expect(studioWording({ type: 'SCRIPT_UPDATED', title: 'Quản lý nội dung đã gửi hợp đồng', body: null }).title).toBe('AI Cinema đã gửi hợp đồng');
  });

  it('gives the reason of a stopped project and speaks to the studio about a dead link', () => {
    expect(studioWording({ type: 'PROJECT_STOPPED', title: 'x', body: 'Hết ngân sách' }).body).toBe('Lý do: Hết ngân sách');
    expect(studioWording({ type: 'PROJECT_STOPPED', title: 'x', body: 'Lý do: Hết ngân sách' }).body).toBe('Lý do: Hết ngân sách');
    expect(studioWording({ type: 'HLS_LINK_DEAD', title: 'x', body: 'HTTP 404. Hãy nhờ hãng phim sửa link hoặc giao lại tập.' }).body).toBe(
      'Liên kết phim của tập này không mở được nữa. Hãy sửa tệp ở liên kết đó hoặc nộp lại phim.',
    );
  });

  it('opens only a page of this site', () => {
    expect(portalPath('/projects/p1')).toBe('/projects/p1');
    expect(portalPath('https://evil.example')).toBeNull();
    expect(portalPath('//evil.example')).toBeNull();
    expect(portalPath(null)).toBeNull();
  });
});
