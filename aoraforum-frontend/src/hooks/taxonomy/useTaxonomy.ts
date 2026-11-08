import { useCallback, useRef, useState } from 'react'
import { useFocusEffect, useRouter } from 'expo-router'
import Toast from 'react-native-toast-message'

import { getTaxonomyErrorMessage, taxonomyApi } from '@/api/taxonomyApi'
import { useAuthStore } from '@/store/authStore'
import type {
  Category,
  Tag,
  SortDirection,
  TransferCategoryResponse
} from '@/types/taxonomy'
import { categoryRows, sortTaxonomy } from '@/utils/taxonomy'
import useConfirmation from '@/hooks/useConfirmation'

export default function useTaxonomy() {
  const router = useRouter()
  const isAdmin = useAuthStore(
    (state) =>
      state.status === 'authenticated' && !!state.user?.roles.includes('ADMIN')
  )
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [tab, setTab] = useState<'categories' | 'tags'>('categories')
  const [search, setSearch] = useState('')
  const [includeArchived, setIncludeArchived] = useState(true)
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [categoryEditor, setCategoryEditor] = useState<{
    category: Category | null
  } | null>(null)
  const [tagEditor, setTagEditor] = useState<{ tag: Tag | null } | null>(null)
  const [transferCategory, setTransferCategory] = useState<Category | null>(
    null
  )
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
      const [nextCategories, nextTags] = await Promise.all([
        taxonomyApi.adminCategories(),
        taxonomyApi.adminTags()
      ])
      if (version !== requestVersion.current) return
      setCategories(sortTaxonomy(nextCategories))
      setTags(sortTaxonomy(nextTags))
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

  const notify = (message: string) =>
    Toast.show({ type: 'success', text1: message })
  const removeCategory = async (category: Category) => {
    if (mutation.current) return
    mutation.current = true
    setMutatingId(category.id)
    setDeletingId(category.id)
    try {
      await taxonomyApi.deleteCategory(category.id)
      await load()
      notify('Đã xóa chuyên mục')
    } catch (failure) {
      throw new Error(getTaxonomyErrorMessage(failure))
    } finally {
      mutation.current = false
      setMutatingId(null)
      setDeletingId(null)
    }
  }
  const removeTag = async (tag: Tag) => {
    if (mutation.current) return
    mutation.current = true
    setMutatingId(tag.id)
    setDeletingId(tag.id)
    try {
      await taxonomyApi.deleteTag(tag.id)
      setTags((current) => current.filter((item) => item.id !== tag.id))
      notify('Đã xóa thẻ')
    } catch (failure) {
      throw new Error(getTaxonomyErrorMessage(failure))
    } finally {
      mutation.current = false
      setMutatingId(null)
      setDeletingId(null)
    }
  }
  const reorder = async (item: Category | Tag, direction: SortDirection) => {
    if (mutation.current) return
    mutation.current = true
    setMutatingId(item.id)
    try {
      if ('parentId' in item)
        setCategories(
          sortTaxonomy(await taxonomyApi.reorderCategory(item.id, direction))
        )
      else
        setTags(sortTaxonomy(await taxonomyApi.reorderTag(item.id, direction)))
    } catch (failure) {
      throw new Error(getTaxonomyErrorMessage(failure))
    } finally {
      mutation.current = false
      setMutatingId(null)
    }
  }
  const orderActions = (item: Category | Tag) => {
    const siblings =
      'parentId' in item
        ? sortTaxonomy(
            categories.filter((category) => category.parentId === item.parentId)
          )
        : sortTaxonomy(tags)
    const index = siblings.findIndex((sibling) => sibling.id === item.id)
    return {
      showOrder: siblings.length > 1,
      canMoveUp: index > 0,
      canMoveDown: index >= 0 && index < siblings.length - 1
    }
  }
  const query = search.trim().toLocaleLowerCase('vi')
  const matches = (item: Category | Tag) =>
    (includeArchived || item.interactive) &&
    (!query ||
      item.name.toLocaleLowerCase('vi').includes(query) ||
      item.slug.includes(query) ||
      ('parentId' in item &&
        item.description?.toLocaleLowerCase('vi').includes(query)))
  const rows = categoryRows(categories).filter(({ category }) =>
    matches(category)
  )
  const filteredTags = sortTaxonomy(tags).filter(matches)
  const modalOpen =
    !!categoryEditor || !!tagEditor || !!transferCategory || confirmationProps.visible
  const disabled = loading || mutatingId !== null

  const categorySaved = () => {
    setCategoryEditor(null)
    notify('Đã lưu chuyên mục')
    void load()
  }
  const tagSaved = () => {
    setTagEditor(null)
    notify('Đã lưu thẻ')
    void load()
  }
  const categoryTransferred = (result: TransferCategoryResponse) => {
    setTransferCategory(null)
    notify(
      `Đã chuyển ${result.postsMoved} bài viết và ${result.categoriesMoved} chuyên mục con`
    )
    void load()
  }
  const editItem = (item: Category | Tag) => {
    if ('parentId' in item) setCategoryEditor({ category: item })
    else setTagEditor({ tag: item })
  }
  const deleteItem = (item: Category | Tag) => {
    const category = 'parentId' in item
    requestConfirmation({
      title: category ? 'Xóa chuyên mục?' : 'Xóa thẻ?',
      message: category
        ? `Xóa “${item.name}”. Nếu còn bài viết hoặc chuyên mục con, hãy dùng Chuyển trước.`
        : `Gỡ thẻ “${item.name}” khỏi mọi bài viết. Bài viết vẫn được giữ lại.`,
      confirmLabel: 'Xóa',
      destructive: true,
      onConfirm: () =>
        'parentId' in item ? removeCategory(item) : removeTag(item)
    })
  }
  const confirmReorder = (item: Category | Tag, direction: SortDirection) => {
    requestConfirmation({
      title: 'Đổi thứ tự hiển thị?',
      message: `Chuyển “${item.name}” ${direction === 'UP' ? 'lên trên' : 'xuống dưới'} một vị trí?`,
      confirmLabel: direction === 'UP' ? 'Chuyển lên' : 'Chuyển xuống',
      onConfirm: () => reorder(item, direction)
    })
  }
  return {
    router,
    isAdmin,
    categories,
    tags,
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
    tagEditor,
    setTagEditor,
    transferCategory,
    setTransferCategory,
    deletingId,
    load,
    rows,
    filteredTags,
    modalOpen,
    disabled,
    categorySaved,
    tagSaved,
    categoryTransferred,
    editItem,
    deleteItem,
    reorder: confirmReorder,
    confirmationProps,
    orderActions
  }
}
