// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { IdeaFileButtons } from '@/components/IdeaFileButtons';
import type { StudioIdeaFile } from '@/lib/api/types';

const file = (id: string, purpose: StudioIdeaFile['purpose'], fileName: string): StudioIdeaFile => ({
  id, purpose, fileName, version: 1, sizeBytes: 2048, createdAt: '2026-12-04T00:00:00Z',
});

describe('IdeaFileButtons', () => {
  it('links only the files of its purpose, as download buttons', () => {
    const files = [file('f1', 'IDEA', 'y-tuong.pdf'), file('f2', 'SYNOPSIS', 'tom-tat.pdf')];
    render(<IdeaFileButtons projectId="p1" files={files} purpose="IDEA" />);
    expect(screen.getByRole('link', { name: 'Tải y-tuong.pdf' })).toHaveAttribute('href', '/api/projects/p1/idea-files/f1');
    expect(screen.queryByRole('link', { name: 'Tải tom-tat.pdf' })).toBeNull();
  });

  it('renders nothing without a file of its purpose', () => {
    const { container } = render(<IdeaFileButtons projectId="p1" files={[]} purpose="SYNOPSIS" />);
    expect(container).toBeEmptyDOMElement();
  });
});
