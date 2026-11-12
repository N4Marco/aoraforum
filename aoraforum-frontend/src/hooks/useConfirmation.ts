import { useRef, useState } from 'react'

import type { ConfirmationModalProps } from '@/components/ConfirmationModal'

interface ConfirmationOptions {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  hideCancel?: boolean
  onCancel?: () => void
  onConfirm: () => void | Promise<void>
}

export default function useConfirmation() {
  const [options, setOptions] = useState<ConfirmationOptions | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const confirming = useRef(false)

  const requestConfirmation = (next: ConfirmationOptions) => {
    if (confirming.current) return
    setError(null)
    setOptions(next)
  }
  const onCancel = () => {
    if (!confirming.current) {
      setOptions(null)
      options?.onCancel?.()
    }
  }
  const onConfirm = async () => {
    if (!options || confirming.current) return
    confirming.current = true
    setBusy(true)
    setError(null)
    try {
      await options.onConfirm()
      setOptions(null)
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Không thể hoàn tất yêu cầu, vui lòng thử lại.'
      )
    } finally {
      confirming.current = false
      setBusy(false)
    }
  }
  const confirmationProps: ConfirmationModalProps = {
    visible: options !== null,
    title: options?.title ?? '',
    message: options?.message ?? '',
    confirmLabel: options?.confirmLabel ?? 'Xác nhận',
    cancelLabel: options?.cancelLabel ?? 'Hủy',
    destructive: options?.destructive ?? false,
    hideCancel: options?.hideCancel ?? false,
    busy,
    error,
    onCancel,
    onConfirm: () => void onConfirm()
  }
  return { requestConfirmation, confirmationProps }
}
