import { useCallback, useRef, useState } from 'react'
import { useFocusEffect, useRouter } from 'expo-router'
import Toast from 'react-native-toast-message'

import {
  getTaxonomyErrorMessage,
  taxonomyApi
} from '@/features/taxonomy/api/taxonomyApi'
import useConfirmation from '@/shared/hooks/useConfirmation'
import { useAuthStore } from '@/features/auth/model/authStore'
import type { CategoryResponse } from '@/features/taxonomy/dto/CategoryResponse'
import type { SortDirection } from '@/features/taxonomy/enums/SortDirection'
import type { TransferCategoryResponse } from '@/features/taxonomy/dto/TransferCategoryResponse'
import { categoryRows, sortTaxonomy } from '@/features/taxonomy/lib/taxonomy'

export default function useTaxonomy() {
  const router = useRouter()
  const isAdmin = useAuthStore(
    (state) =>
      state.status === 'authenticated' && !!state.user?.roles.includes('ADMIN')
  )
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [tab, setTab] = useState<'categories' | 'tags'>('categories')
  const [search, setSearch] = useState('')
  const [includeArchived, setIncludeArchived] = useState(true)
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [categoryEditor, setCategoryEditor] = useState<{
    category: CategoryResponse | null
  } | null>(null)
  const [transferCategory, setTransferCategory] =
    useState<CategoryResponse | null>(null)
  const [mutatingId, setMutatingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const mutation = useRef(false)
  const requestVersion = useRef(0)
  const { requestConfirmation, confirmationProps } = useConfirmation()

  const load = useCallback(async () => {
    if (!isAdmin) return
    const version = ++requestVersion.current
    setLoading(true)
    setError(null)
    try {
      const next = await taxonomyApi.adminCategories()
      if (version !== requestVersion.current) return
      setCategories(sortTaxonomy(next))
      setLoaded(true)
    } catch (failure) {
      if (version === requestVersion.current)
        setError(getTaxonomyErrorMessage(failure))
    } finally {
      if (version === requestVersion.current) setLoading(false)
    }
  }, [isAdmin])
  useFocusEffect(
    useCallback(() => {
      void load()
      return () => {
        requestVersion.current++
      }
    }, [load])
  )

  const removeCategory = async (category: CategoryResponse) => {
    if (mutation.current) return
    mutation.current = true
    setMutatingId(category.id)
    setDeletingId(category.id)
    try {
      await taxonomyApi.deleteCategory(category.id)
      await load()
      Toast.show({ type: 'success', text1: 'Đã xóa chuyên mục' })
    } catch (failure) {
      throw new Error(getTaxonomyErrorMessage(failure))
    } finally {
      mutation.current = false
      setMutatingId(null)
      setDeletingId(null)
    }
  }
  const reorder = async (
    category: CategoryResponse,
    direction: SortDirection
  ) => {
    if (mutation.current) return
    mutation.current = true
    setMutatingId(category.id)
    try {
      setCategories(
        sortTaxonomy(await taxonomyApi.reorderCategory(category.id, direction))
      )
    } catch (failure) {
      throw new Error(getTaxonomyErrorMessage(failure))
    } finally {
      mutation.current = false
      setMutatingId(null)
    }
  }
  const orderActions = (category: CategoryResponse) => {
    const siblings = sortTaxonomy(
      categories.filter((item) => item.parentId === category.parentId)
    )
    const index = siblings.findIndex((item) => item.id === category.id)
    return {
      showOrder: siblings.length > 1,
      canMoveUp: index > 0,
      canMoveDown: index >= 0 && index < siblings.length - 1
    }
  }
  const query = search.trim().toLocaleLowerCase('vi')
  const rows = categoryRows(categories).filter(
    ({ category }) =>
      (includeArchived || category.interactive) &&
      (!query ||
        category.name.toLocaleLowerCase('vi').includes(query) ||
        category.slug.includes(query) ||
        category.description?.toLocaleLowerCase('vi').includes(query))
  )
  const categorySaved = () => {
    setCategoryEditor(null)
    Toast.show({ type: 'success', text1: 'Đã lưu chuyên mục' })
    void load()
  }
  const categoryTransferred = (result: TransferCategoryResponse) => {
    setTransferCategory(null)
    Toast.show({
      type: 'success',
      text1: `Đã chuyển ${result.postsMoved} bài viết và ${result.categoriesMoved} chuyên mục con`
    })
    void load()
  }
  const deleteItem = (category: CategoryResponse) => {
    requestConfirmation({
      title: 'Xóa chuyên mục?',
      message: `Xóa “${category.name}”. Nếu còn bài viết hoặc chuyên mục con, hãy dùng Chuyển trước.`,
      confirmLabel: 'Xóa',
      destructive: true,
      onConfirm: () => removeCategory(category)
    })
  }
  const confirmReorder = (
    category: CategoryResponse,
    direction: SortDirection
  ) => {
    requestConfirmation({
      title: 'Đổi thứ tự hiển thị?',
      message: `Chuyển “${category.name}” ${direction === 'UP' ? 'lên trên' : 'xuống dưới'} một vị trí?`,
      confirmLabel: direction === 'UP' ? 'Chuyển lên' : 'Chuyển xuống',
      onConfirm: () => reorder(category, direction)
    })
  }
  return {
    router,
    isAdmin,
    categories,
    tab,
    setTab,
    search,
    setSearch,
    includeArchived,
    setIncludeArchived,
    loading,
    loaded,
    error,
    categoryEditor,
    setCategoryEditor,
    transferCategory,
    setTransferCategory,
    deletingId,
    load,
    rows,
    modalOpen:
      !!categoryEditor || !!transferCategory || confirmationProps.visible,
    disabled: loading || mutatingId !== null,
    categorySaved,
    categoryTransferred,
    deleteItem,
    reorder: confirmReorder,
    confirmationProps,
    orderActions
  }
}
