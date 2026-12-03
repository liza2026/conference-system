import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ConfirmDialog from './ConfirmDialog'

describe('ConfirmDialog', () => {
  it('подтверждение и отмена вызывают свои обработчики', async () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <ConfirmDialog title="Отозвать?" message="Точно?" confirmLabel="Да, отозвать" onConfirm={onConfirm} onCancel={onCancel} />,
    )

    expect(screen.getByRole('dialog', { name: 'Отозвать?' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Отмена' }))
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onConfirm).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Да, отозвать' }))
    expect(onConfirm).toHaveBeenCalledOnce()
  })
})
