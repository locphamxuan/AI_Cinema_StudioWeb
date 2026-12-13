// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FinanceTabs, financeTabOf } from '@/components/FinanceTabs';

describe('finance tabs', () => {
  it('opens the overview unless the address names another tab', () => {
    expect(financeTabOf(undefined)).toBe('overview');
    expect(financeTabOf('khac')).toBe('overview');
    expect(financeTabOf('commission')).toBe('commission');
    expect(financeTabOf('contract')).toBe('contract');
  });

  it('links each tab and marks the open one', () => {
    render(<FinanceTabs active="commission" />);
    expect(screen.getByRole('link', { name: 'Tổng quan' })).toHaveAttribute('href', '/finance?tab=overview');
    expect(screen.getByRole('link', { name: 'Giá trị hợp đồng' })).toHaveAttribute('href', '/finance?tab=contract');
    expect(screen.getByRole('link', { name: 'Hoa hồng theo từng phim' })).toHaveAttribute('aria-current', 'page');
  });
});
