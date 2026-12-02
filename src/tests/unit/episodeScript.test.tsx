// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { PortalEpisode } from '@/lib/api/types';

vi.mock('@/app/actions/deliveries', () => ({ retryDelivery: vi.fn() }));

import { EpisodeCard } from '@/components/EpisodeCard';

describe('EpisodeCard script', () => {
  it('shows the episode script and links its attached source file', () => {
    const episode: PortalEpisode = {
      id: 'e1',
      seasonNumber: 1,
      episodeNumber: 1,
      title: 'Tập đầu',
      script: 'Cảnh mở đầu',
      scriptFiles: [{ id: 'sf1', fileName: 'tap-1.docx', version: 2, sizeBytes: 1024, createdAt: '2026-12-01T00:00:00Z' }],
      status: 'AWAITING_MEDIA',
      targetDurationSeconds: 120,
      deliveryDeadline: '2099-01-01T00:00:00Z',
      dueDate: null,
      latestDelivery: null,
    };

    render(<EpisodeCard projectId="p1" projectStatus="IN_PRODUCTION" episode={episode} contractSigned />);

    expect(screen.getByText('Cảnh mở đầu')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tải tệp kịch bản' })).toHaveAttribute('href', '/api/projects/p1/idea-files/sf1');
  });
});
