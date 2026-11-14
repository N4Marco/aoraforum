import { useCallback, useRef, useState } from 'react'
import { BackHandler } from 'react-native'
import { useFocusEffect } from 'expo-router'
import Toast from 'react-native-toast-message'

import {
  getTaxonomyErrorMessage,
  taxonomyApi
} from '@/features/taxonomy/api/taxonomyApi'
import useConfirmation from '@/shared/hooks/useConfirmation'
import type { TagSelection } from '@/features/taxonomy/model/types'
import type { SortDirection } from '@/features/taxonomy/enums/SortDirection'
import type { TagResponse } from '@/features/taxonomy/dto/TagResponse'
import type { TagGroupResponse } from '@/features/taxonomy/dto/TagGroupResponse'
import { sortTaxonomy } from '@/features/taxonomy/lib/taxonomy'

export default function useTagGroups(
  isAdmin: boolean,
  search: string,
  includeArchived: boolean
) {
  const [groups, setGroups] = useState<TagGroupResponse[]>([])
  const [tags, setTags] = useState<TagResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [selection, setSelection] = useState<TagSelection | null>(null)
  const [groupEditor, setGroupEditor] = useState<{
    group: TagGroupResponse | null
  } | null>(null)
  const [tagEditor, setTagEditor] = useState<{
    tag: TagResponse | null
    groupId: string
  } | null>(null)
  const requestVersion = useRef(0)
  const mutating = useRef(false)
  const { requestConfirmation, confirmationProps } = useConfirmation()

  const load = useCallback(async () => {
    if (!isAdmin) return
    const version = ++requestVersion.current
    setLoading(true)
    setError(null)
    try {
      const [nextGroups, nextTags] = await Promise.all([
        taxonomyApi.adminTagGroups(),
        taxonomyApi.adminTags()
      ])
      if (version !== requestVersion.current) return
      setGroups(sortTaxonomy(nextGroups))
      setTags(nextTags)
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
        setSelection(null)
      }
    }, [load])
  )

  useFocusEffect(
    useCallback(() => {
      if (!selection) return
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (!mutating.current) setSelection(null)
          return true
        }
      )
      return () => subscription.remove()
    }, [selection])
  )

  const toggleSelection = (
    group: TagGroupResponse,
    action: TagSelection['action']
  ) => {
    if (busy || loading) return
    if (selection) {
      if (selection.groupId === group.id && selection.action === action)
        setSelection(null)
      return
    }
    setSelection({ groupId: group.id, action })
  }
  const cancelSelection = () => {
    if (!mutating.current) setSelection(null)
  }
  const selectTag = (tag: TagResponse) => {
    if (!selection || selection.groupId !== tag.groupId || busy) return
    if (selection.action === 'edit') {
      setTagEditor({ tag, groupId: tag.groupId })
      return
    }
    requestConfirmation({
      title: 'Xóa thẻ?',
      message: `Gỡ thẻ “${tag.name}” khỏi mọi bài viết. Bài viết vẫn được giữ lại.`,
      confirmLabel: 'Xóa',
      destructive: true,
      onConfirm: async () => {
        if (mutating.current) return
        mutating.current = true
        setBusy(true)
        try {
          await taxonomyApi.deleteTag(tag.id)
          setTags((current) => current.filter((item) => item.id !== tag.id))
          Toast.show({ type: 'success', text1: 'Đã xóa thẻ' })
        } catch (failure) {
          throw new Error(getTaxonomyErrorMessage(failure))
        } finally {
          mutating.current = false
          setBusy(false)
        }
      }
    })
  }
  const reorder = (group: TagGroupResponse, direction: SortDirection) => {
    if (selection || busy || loading) return
    requestConfirmation({
      title: 'Đổi thứ tự nhóm thẻ?',
      message: `Chuyển “${group.name}” ${direction === 'UP' ? 'lên trên' : 'xuống dưới'} một vị trí?`,
      confirmLabel: direction === 'UP' ? 'Chuyển lên' : 'Chuyển xuống',
      onConfirm: async () => {
        if (mutating.current) return
        mutating.current = true
        setBusy(true)
        try {
          setGroups(
            sortTaxonomy(await taxonomyApi.reorderTagGroup(group.id, direction))
          )
        } catch (failure) {
          throw new Error(getTaxonomyErrorMessage(failure))
        } finally {
          mutating.current = false
          setBusy(false)
        }
      }
    })
  }
  const groupSaved = () => {
    setGroupEditor(null)
    Toast.show({ type: 'success', text1: 'Đã lưu nhóm thẻ' })
    void load()
  }
  const groupDeleted = () => {
    setGroupEditor(null)
    Toast.show({ type: 'success', text1: 'Đã xóa nhóm thẻ' })
    void load()
  }
  const tagSaved = () => {
    setTagEditor(null)
    Toast.show({ type: 'success', text1: 'Đã lưu thẻ' })
    void load()
  }
  const query = search.trim().toLocaleLowerCase('vi')
  const visibleGroups = groups
    .filter((group) => includeArchived || group.interactive)
    .map((group) => {
      const matchesGroup =
        !query || group.name.toLocaleLowerCase('vi').includes(query)
      const children = tags.filter(
        (tag) =>
          tag.groupId === group.id &&
          (includeArchived || tag.interactive) &&
          (matchesGroup ||
            tag.name.toLocaleLowerCase('vi').includes(query) ||
            tag.slug.includes(query))
      )
      return {
        group,
        tags: children,
        visible: matchesGroup || children.length > 0
      }
    })
    .filter((item) => item.visible)
  return {
    groups,
    tags,
    loading,
    loaded,
    error,
    busy,
    selection,
    groupEditor,
    setGroupEditor,
    tagEditor,
    setTagEditor,
    load,
    toggleSelection,
    cancelSelection,
    selectTag,
    reorder,
    groupSaved,
    groupDeleted,
    tagSaved,
    confirmationProps,
    modalOpen: !!groupEditor || !!tagEditor || confirmationProps.visible,
    visibleGroups
  }
}
