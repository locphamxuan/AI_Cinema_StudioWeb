import { describe, expect, it } from 'vitest';
import { canSubmit, closedProjectNote, PROJECT_STATUS_LABEL } from '@/lib/domain/episode';

describe('closedProjectNote', () => {
  it('says nothing for an open project', () => {
    expect(closedProjectNote({ status: 'IN_PRODUCTION', stopReason: 'x' })).toBeNull();
  });

  it('gives the reason and the day of a stop', () => {
    expect(closedProjectNote({ status: 'STOPPED', stopReason: ' Hết ngân sách ', stoppedAt: '2026-11-30T03:00:00Z' })).toBe(
      'AI Cinema đã dừng dự án này. Hãng phim không nộp phim hay poster cho dự án này nữa. Lý do: Hết ngân sách (30/11/2026).',
    );
  });

  it('gives the reason of a cancel without a date when none is sent', () => {
    expect(closedProjectNote({ status: 'CANCELLED', cancelReason: 'Đổi kế hoạch' })).toBe(
      'AI Cinema đã huỷ dự án này. Hãng phim không nộp phim hay poster cho dự án này nữa. Lý do: Đổi kế hoạch.',
    );
  });

  it('keeps the plain note when the API sends no reason yet', () => {
    expect(closedProjectNote({ status: 'STOPPED' })).toBe(
      'AI Cinema đã dừng dự án này. Hãng phim không nộp phim hay poster cho dự án này nữa.',
    );
  });
});

describe('a film taken off the platform (REMOVED)', () => {
  it('is labelled Đã gỡ and takes no film any more', () => {
    expect(PROJECT_STATUS_LABEL.REMOVED).toBe('Đã gỡ');
    expect(canSubmit('REMOVED', true, 'AWAITING_MEDIA')).toEqual({
      allowed: false,
      reason: 'Phim đã được gỡ khỏi nền tảng, không nộp phim được nữa.',
    });
  });
});
