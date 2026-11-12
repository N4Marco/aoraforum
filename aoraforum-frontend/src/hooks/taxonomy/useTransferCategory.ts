import { useRef, useState } from 'react'

import { getTaxonomyErrorMessage, taxonomyApi } from '@/api/taxonomyApi'
import type { CategoryResponse } from '@/modules/taxonomy/dto/CategoryResponse'
import type { TransferCategoryRequest } from '@/modules/taxonomy/dto/TransferCategoryRequest'
import type { TransferCategoryResponse } from '@/modules/taxonomy/dto/TransferCategoryResponse'

export default function useTransferCategory(
  category: CategoryResponse,
  onTransferred: (result: TransferCategoryResponse) => void
) {
  const [form, setForm] = useState<TransferCategoryRequest>({
    movePosts: true,
    targetCategoryId: null,
    moveChildren: true,
    childrenParentId: null
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const transferring = useRef(false)
  const change = (patch: Partial<TransferCategoryRequest>) => {
    setForm((current) => ({ ...current, ...patch }))
    setError(null)
  }
  const transfer = async () => {
    if (transferring.current) return
    if (!form.movePosts && !form.moveChildren) {
      setError('Chọn bài viết hoặc chuyên mục con cần chuyển.')
      return
    }
    transferring.current = true
    setBusy(true)
    setError(null)
    try {
      onTransferred(await taxonomyApi.transferCategory(category.id, form))
    } catch (failure) {
      setError(getTaxonomyErrorMessage(failure))
    } finally {
      transferring.current = false
      setBusy(false)
    }
  }
  return { form, change, busy, error, transfer }
}
