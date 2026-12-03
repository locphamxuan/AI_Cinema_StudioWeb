import { describe, expect, it } from 'vitest';
import { buildMetadata, buildUploadForm, FILM_MAX_BYTES, validateSubmission, type SubmissionInput } from '@/lib/domain/submission';

const valid = (over: Partial<SubmissionInput> = {}): SubmissionInput => ({
  file: new File(['x'], 'tap-1.mp4', { type: 'video/mp4' }),
  disclosure: { aiGeneratedParts: ['video', 'voice'], noRealPersonLikeness: true, noCopyrightedMaterial: true },
  proposedLabelType: 'AI_GENERATED',
  note: ' Bản sửa ',
  ...over,
});

describe('validateSubmission', () => {
  it('accepts a complete file submission', () => {
    expect(validateSubmission(valid())).toEqual([]);
  });

  it('asks for an MP4/MOV file', () => {
    expect(validateSubmission(valid({ file: null }))).toEqual(['Vui lòng chọn tệp phim.']);
    expect(validateSubmission(valid({ file: new File(['x'], 'tap.avi') }))).toEqual(['Tệp phim phải là MP4, M4V hoặc MOV.']);
    expect(validateSubmission(valid({ file: new File(['x'], 'TAP.MOV') }))).toEqual([]);
  });

  it('decides the kind by extension like the API, whatever video type the browser reports', () => {
    for (const [name, type] of [
      ['tap.m4v', 'video/x-m4v'],
      ['tap.mp4', 'application/mp4'],
      ['tap.mov', 'video/quicktime'],
      ['tap.mp4', ''],
    ]) {
      expect(validateSubmission(valid({ file: new File(['x'], name, { type }) }))).toEqual([]);
    }
    expect(validateSubmission(valid({ file: new File(['x'], 'tap.mp4', { type: 'image/png' }) }))).toEqual([
      'Tệp phim phải là MP4, M4V hoặc MOV.',
    ]);
  });

  it('refuses an empty file, a file over 2 GB and a non-MP4/MOV extension', () => {
    expect(validateSubmission(valid({ file: new File([], 'tap.mp4', { type: 'video/mp4' }) }))).toEqual(['Tệp phim đang rỗng.']);
    const huge = new File(['x'], 'tap.mp4', { type: 'video/mp4' });
    Object.defineProperty(huge, 'size', { value: FILM_MAX_BYTES + 1 });
    expect(validateSubmission(valid({ file: huge }))).toEqual(['Tệp phim tối đa 2 GB.']);
    expect(validateSubmission(valid({ file: new File(['x'], 'tap.webm', { type: 'video/webm' }) }))).toEqual([
      'Tệp phim phải là MP4, M4V hoặc MOV.',
    ]);
  });

  it('refuses a file name longer than the 255 characters the API takes', () => {
    const name = `${'a'.repeat(252)}.mp4`;
    expect(validateSubmission(valid({ file: new File(['x'], name, { type: 'video/mp4' }) }))).toEqual([
      'Tên tệp phim tối đa 255 ký tự; hãy đổi tên tệp rồi chọn lại.',
    ]);
    expect(validateSubmission(valid({ file: new File(['x'], `${'a'.repeat(251)}.mp4`, { type: 'video/mp4' }) }))).toEqual([]);
  });

  it('requires the whole AI Disclosure and a proposed label', () => {
    const errors = validateSubmission(
      valid({
        disclosure: { aiGeneratedParts: [], noRealPersonLikeness: false, noCopyrightedMaterial: false },
        proposedLabelType: '',
      }),
    );
    expect(errors).toHaveLength(4);
  });
});

describe('request bodies', () => {
  it('sends the disclosure as JSON next to the file', () => {
    const form = buildUploadForm(valid());
    expect((form.get('file') as File).name).toBe('tap-1.mp4');
    expect(JSON.parse(String(form.get('aiDisclosure')))).toEqual({
      aiGeneratedParts: ['video', 'voice'],
      noRealPersonLikeness: true,
      noCopyrightedMaterial: true,
    });
    expect(form.get('proposedLabelType')).toBe('AI_GENERATED');
    expect(form.get('submissionNote')).toBe('Bản sửa');
  });

  it('builds the metadata sent with a film uploaded straight to storage', () => {
    expect(buildMetadata(valid({ note: '' }))).toEqual({
      aiDisclosure: { aiGeneratedParts: ['video', 'voice'], noRealPersonLikeness: true, noCopyrightedMaterial: true },
      proposedLabelType: 'AI_GENERATED',
    });
    expect(buildMetadata(valid())).toMatchObject({ submissionNote: 'Bản sửa' });
  });
});
