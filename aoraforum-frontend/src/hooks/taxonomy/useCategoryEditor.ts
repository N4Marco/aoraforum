import { useRef, useState } from 'react'

import { getTaxonomyErrorMessage, taxonomyApi } from '@/api/taxonomyApi'
import type { CategoryResponse } from '@/modules/taxonomy/dto/CategoryResponse'
import type { CategoryRequest } from '@/modules/taxonomy/dto/CategoryRequest'
import { nextCategoryOrder, toSlug } from '@/utils/taxonomy'
import useConfirmation from '@/hooks/useConfirmation'

export default function useCategoryEditor({
  category,
  categories,
  onClose,
  onSaved
}: {
  category: CategoryResponse | null
  categories: CategoryResponse[]
  onClose: () => void
  onSaved: (category: CategoryResponse) => void
}) {
  const [form, setForm] = useState<CategoryRequest>({
    name: category?.name ?? '',
    slug: category?.slug ?? '',
    description: category?.description ?? '',
    parentId: category?.parentId ?? null,
    status: category?.status ?? 'ACTIVE',
    sortOrder: category?.sortOrder ?? nextCategoryOrder(categories, null)
  })
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const { requestConfirmation, confirmationProps } = useConfirmation()

  const change = (patch: Partial<CategoryRequest>) => {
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
      category && category.parentId === form.parentId
        ? category.sortOrder
        : nextCategoryOrder(categories, form.parentId)
    if (!form.name.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
      setError(
        'Nhập tên và slug gồm chữ thường không dấu, số và dấu gạch nối giữa các từ.'
      )
      return
    }
    if (sortOrder > 2147483647) {
      setError('Chuyên mục đã đạt giới hạn thứ tự hiển thị.')
      return
    }
    saving.current = true
    setBusy(true)
    setError(null)
    try {
      onSaved(
        await taxonomyApi.saveCategory(category?.id ?? null, {
          ...form,
          name: form.name.trim(),
          description: form.description?.trim() || null,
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
