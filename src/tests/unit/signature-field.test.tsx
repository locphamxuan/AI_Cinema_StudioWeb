// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SignatureField } from '@/components/SignatureField';

/** jsdom decodes no image: the fake reports the size the test sets, as the browser would after loading it. */
let imageSize = { width: 600, height: 200 };
class FakeImage {
  naturalWidth = 0;
  naturalHeight = 0;
  onload: (() => void) | null = null;
  set src(_url: string) {
    this.naturalWidth = imageSize.width;
    this.naturalHeight = imageSize.height;
    setTimeout(() => this.onload?.());
  }
}
vi.stubGlobal('Image', FakeImage);
URL.createObjectURL = vi.fn(() => 'blob:chu-ky');
URL.revokeObjectURL = vi.fn();

const png = (name = 'chu-ky.png') => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], name, { type: 'image/png' });

describe('SignatureField', () => {
  beforeEach(() => {
    imageSize = { width: 600, height: 200 };
  });
  const pick = () => screen.getByLabelText(/Ảnh chữ ký của Hãng phim/);

  it('checks the signature image in the browser: type, weight, content and size in pixels', async () => {
    const onChange = vi.fn();
    render(<SignatureField onChange={onChange} />);
    await userEvent.upload(pick(), new File(['%PDF'], 'hop-dong.pdf', { type: 'application/pdf' }), { applyAccept: false });
    expect(onChange).toHaveBeenLastCalledWith(null, 'Ảnh chữ ký phải là file PNG hoặc JPG.');
    const heavy = png();
    Object.defineProperty(heavy, 'size', { value: 3 * 1024 * 1024 });
    await userEvent.upload(pick(), heavy);
    expect(onChange).toHaveBeenLastCalledWith(null, 'Ảnh chữ ký tối đa 2 MB.');
    await userEvent.upload(pick(), new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'chu-ky.png', { type: 'image/png' }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(null, expect.stringContaining('không khớp đuôi tệp')));
    imageSize = { width: 100, height: 40 };
    await userEvent.upload(pick(), png());
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(null, expect.stringMatching(/quá nhỏ \(100x40 px\)/)));
  });

  it('previews a valid signature image', async () => {
    const onChange = vi.fn();
    render(<SignatureField onChange={onChange} />);
    await userEvent.upload(pick(), png());
    expect(await screen.findByRole('img', { name: 'Xem trước chữ ký của Hãng phim' })).toHaveAttribute('src', 'blob:chu-ky');
    expect(onChange).toHaveBeenLastCalledWith(expect.any(File), null);
  });
});
