import { useRef, useState } from 'react'

import {
  getTaxonomyErrorMessage,
  taxonomyApi
} from '@/features/taxonomy/api/taxonomyApi'
import useConfirmation from '@/shared/hooks/useConfirmation'
import type { TagGroupResponse } from '@/features/taxonomy/dto/TagGroupResponse'
import type { TagGroupRequest } from '@/features/taxonomy/dto/TagGroupRequest'

export default function useTagGroupEditor({
  group,
  groups,
  onClose,
  onSaved,
  onDeleted
}: {
  group: TagGroupResponse | null
  groups: TagGroupResponse[]
  onClose: () => void
  onSaved: () => void
  onDeleted: () => void
}) {
  const [form, setForm] = useState<TagGroupRequest>({
    name: group?.name ?? '',
    status: group?.status ?? 'ACTIVE',
    sortOrder:
      group?.sortOrder ??
      Math.max(-1, ...groups.map((item) => item.sortOrder)) + 1
  })
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const saving = useRef(false)
  const { requestConfirmation, confirmationProps } = useConfirmation()

  const change = (patch: Partial<TagGroupRequest>) => {
    setForm((current) => ({ ...current, ...patch }))
    setDirty(true)
    setError(null)
  }
  const close = () => {
    if (saving.current) return
    if (!dirty) return onClose()
    requestConfirmation({
      title: 'Bỏ thay đổi?',
      message: 'Thông tin nhóm thẻ chưa lưu sẽ bị bỏ.',
      confirmLabel: 'Bỏ thay đổi',
      cancelLabel: 'Tiếp tục sửa',
      destructive: true,
      onConfirm: onClose
    })
  }
  const save = async () => {
    if (saving.current) return
    if (!form.name.trim()) return setError('Nhập tên nhóm thẻ.')
    const sortOrder =
      group?.sortOrder ??
      Math.max(-1, ...groups.map((item) => item.sortOrder)) + 1
    if (sortOrder > 2147483647) {
      setError('Nhóm thẻ đã đạt giới hạn thứ tự.')
      return
    }
    saving.current = true
    setBusy(true)
    setError(null)
    try {
      await taxonomyApi.saveTagGroup(group?.id ?? null, {
        ...form,
        name: form.name.trim(),
        sortOrder
      })
      onSaved()
    } catch (failure) {
      setError(getTaxonomyErrorMessage(failure))
    } finally {
      saving.current = false
      setBusy(false)
    }
  }
  const remove = () => {
    if (!group || saving.current) return
    requestConfirmation({
      title: 'Xóa nhóm thẻ?',
      message: `Xóa nhóm “${group.name}”? Nhóm phải không còn thẻ.`,
      confirmLabel: 'Xóa nhóm',
      destructive: true,
      onConfirm: async () => {
        saving.current = true
        setBusy(true)
        try {
          await taxonomyApi.deleteTagGroup(group.id)
          onDeleted()
        } catch (failure) {
          throw new Error(getTaxonomyErrorMessage(failure))
        } finally {
          saving.current = false
          setBusy(false)
        }
      }
    })
  }
  return { form, busy, error, change, close, save, remove, confirmationProps }
}
