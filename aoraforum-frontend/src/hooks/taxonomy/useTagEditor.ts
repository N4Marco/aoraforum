import { useRef, useState } from 'react'

import { getTaxonomyErrorMessage, taxonomyApi } from '@/api/taxonomyApi'
import type { Tag, TagRequest } from '@/types/taxonomy'
import { toSlug } from '@/utils/taxonomy'
import useConfirmation from '@/hooks/useConfirmation'

export default function useTagEditor({
  tag,
  tags,
  onClose,
  onSaved
}: {
  tag: Tag | null
  tags: Tag[]
  onClose: () => void
  onSaved: (tag: Tag) => void
}) {
  const [form, setForm] = useState<TagRequest>({
    name: tag?.name ?? '',
    slug: tag?.slug ?? '',
    status: tag?.status ?? 'ACTIVE',
    sortOrder:
      tag?.sortOrder ?? Math.max(-1, ...tags.map((item) => item.sortOrder)) + 1
  })
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const change = (patch: Partial<TagRequest>) => {
    setForm((current) => ({
      ...current,
      ...patch,
      ...(patch.name !== undefined ? { slug: toSlug(patch.name) } : {})
    }))
    setDirty(true)
    setError(null)
  }
  const close = () => {
    if (saving.current) return
    if (!dirty) return onClose()
    requestConfirmation({
      title: 'Bỏ thay đổi?',
      message: 'Thông tin chưa lưu sẽ bị bỏ.',
      cancelLabel: 'Tiếp tục sửa',
      confirmLabel: 'Bỏ thay đổi',
      destructive: true,
      onConfirm: onClose
    })
  }
  const save = async () => {
    if (saving.current) return
    const sortOrder =
      tag?.sortOrder ?? Math.max(-1, ...tags.map((item) => item.sortOrder)) + 1
    if (!form.name.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
      setError(
        'Nhập tên và slug gồm chữ thường không dấu, số và dấu gạch nối giữa các từ.'
      )
      return
    }
    if (sortOrder > 2147483647) {
      setError('Thẻ đã đạt giới hạn thứ tự hiển thị.')
      return
    }
    saving.current = true
    setBusy(true)
    setError(null)
    try {
      onSaved(
        await taxonomyApi.saveTag(tag?.id ?? null, {
          ...form,
          name: form.name.trim(),
          sortOrder
        })
      )
    } catch (failure) {
      setError(getTaxonomyErrorMessage(failure))
    } finally {
      saving.current = false
      setBusy(false)
    }
  }
  return { form, busy, error, change, close, save, confirmationProps }
}
