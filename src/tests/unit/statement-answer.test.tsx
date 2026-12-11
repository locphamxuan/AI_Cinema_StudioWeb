// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const answerStatement = vi.fn(async () => ({}));
vi.mock('@/app/actions/finance', () => ({ answerStatement: (...args: unknown[]) => answerStatement(...(args as [])) }));
import { StatementAnswer } from '@/components/StatementAnswer';

describe('StatementAnswer', () => {
  it('acknowledges only after a confirmation', async () => {
    render(<StatementAnswer statementId="s1" acknowledgeBy="2026-12-09T03:00:00Z" />);
    expect(screen.getByText(/Quá hạn, bảng kê được tự động/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận bảng kê' }));
    const dialog = screen.getByRole('dialog', { name: 'Xác nhận bảng kê?' });
    expect(answerStatement).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() => expect(answerStatement).toHaveBeenCalledTimes(1));
  });

  it('asks for a reason before a dispute, which holds the payment', async () => {
    answerStatement.mockClear();
    render(<StatementAnswer statementId="s1" acknowledgeBy="2026-12-09T03:00:00Z" />);
    await userEvent.click(screen.getByRole('button', { name: 'Gửi khiếu nại' }));
    expect(screen.getByRole('alert')).toHaveTextContent('ít nhất 10 ký tự');
    await userEvent.type(screen.getByRole('textbox'), 'Thiếu lượt mở khóa tập 3');
    await userEvent.click(screen.getByRole('button', { name: 'Gửi khiếu nại' }));
    const dialog = screen.getByRole('dialog', { name: 'Gửi khiếu nại bảng kê?' });
    expect(dialog).toHaveTextContent('tạm giữ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Gửi khiếu nại' }));
    await waitFor(() => expect(answerStatement).toHaveBeenCalledTimes(1));
  });
});
