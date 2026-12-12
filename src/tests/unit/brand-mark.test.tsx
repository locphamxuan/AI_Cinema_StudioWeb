// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandMark } from '@/components/BrandMark';

describe('brand mark', () => {
  it('gives every copy on a page its own gradient, and points at it', () => {
    const { container } = render(
      <>
        <BrandMark />
        <BrandMark title="AI Cinema" />
      </>,
    );
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id);
    expect(new Set(ids).size).toBe(2);
    const fills = [...container.querySelectorAll('path')].map((p) => p.getAttribute('fill')).filter((f) => f?.startsWith('url('));
    expect(fills).toEqual(ids.map((id) => `url(#${id})`));
    expect(screen.getByRole('img', { name: 'AI Cinema' })).toBeInTheDocument();
  });
});
