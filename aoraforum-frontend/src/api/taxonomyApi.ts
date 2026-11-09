import { isAxiosError } from 'axios'

import type {
  Category,
  CategoryRequest,
  Tag,
  TagRequest,
  TagGroup,
  TagGroupRequest,
  SortDirection,
  TransferCategoryRequest,
  TransferCategoryResponse
} from '@/types/taxonomy'

import { apiClient } from './axios'
import { getAuthErrorMessage } from './authApi'

export const taxonomyApi = {
  async categories(): Promise<Category[]> {
    return (await apiClient.get<Category[]>('/categories')).data
  },
  async tags(): Promise<Tag[]> {
    return (await apiClient.get<Tag[]>('/tags')).data
  },
  async adminCategories(): Promise<Category[]> {
    return (await apiClient.get<Category[]>('/admin/categories')).data
  },
  async adminTags(): Promise<Tag[]> {
    return (await apiClient.get<Tag[]>('/admin/tags')).data
  },
  async tagGroups(): Promise<TagGroup[]> {
    return (await apiClient.get<TagGroup[]>('/tag-groups')).data
  },
  async adminTagGroups(): Promise<TagGroup[]> {
    return (await apiClient.get<TagGroup[]>('/admin/tag-groups')).data
  },
  async saveTagGroup(
    id: string | null,
    request: TagGroupRequest
  ): Promise<TagGroup> {
    return id
      ? (await apiClient.put<TagGroup>(`/admin/tag-groups/${id}`, request)).data
      : (await apiClient.post<TagGroup>('/admin/tag-groups', request)).data
  },
  async deleteTagGroup(id: string): Promise<void> {
    await apiClient.delete(`/admin/tag-groups/${id}`)
  },
  async reorderTagGroup(
    id: string,
    direction: SortDirection
  ): Promise<TagGroup[]> {
    return (
      await apiClient.post<TagGroup[]>(`/admin/tag-groups/${id}/order`, {
        direction
      })
    ).data
  },
  async saveCategory(
    id: string | null,
    request: CategoryRequest
  ): Promise<Category> {
    return id
      ? (await apiClient.put<Category>(`/admin/categories/${id}`, request)).data
      : (await apiClient.post<Category>('/admin/categories', request)).data
  },
  async transferCategory(
    id: string,
    request: TransferCategoryRequest
  ): Promise<TransferCategoryResponse> {
    return (
      await apiClient.post<TransferCategoryResponse>(
        `/admin/categories/${id}/transfer`,
        request
      )
    ).data
  },
  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(`/admin/categories/${id}`)
  },
  async reorderCategory(
    id: string,
    direction: SortDirection
  ): Promise<Category[]> {
    return (
      await apiClient.post<Category[]>(`/admin/categories/${id}/order`, {
        direction
      })
    ).data
  },
  async saveTag(id: string | null, request: TagRequest): Promise<Tag> {
    return id
      ? (await apiClient.put<Tag>(`/admin/tags/${id}`, request)).data
      : (await apiClient.post<Tag>('/admin/tags', request)).data
  },
  async deleteTag(id: string): Promise<void> {
    await apiClient.delete(`/admin/tags/${id}`)
  }
}

const errors: Record<string, string> = {
  ERR_TAG_GROUP_NOT_EMPTY:
    'Nhóm còn thẻ. Hãy chuyển hoặc xóa các thẻ trước khi xóa nhóm.',
  ERR_TAXONOMY_ORDER_CONFLICT:
    'Danh sách đã thay đổi. Hãy tải lại để cập nhật thứ tự rồi lưu lại.',
  ERR_CATEGORY_NOT_EMPTY:
    'Chuyên mục còn bài viết hoặc chuyên mục con. Hãy dùng Chuyển trước khi xóa.',
  ERR_CATEGORY_TRANSFER_TARGET_REQUIRED:
    'Chọn chuyên mục đích để chuyển bài viết.',
  ERR_CATEGORY_ARCHIVED:
    'Chuyên mục hoặc chuyên mục cha đang lưu trữ, không thể tương tác.',
  ERR_TAG_ARCHIVED:
    'Thẻ hoặc nhóm thẻ đang lưu trữ, không thể gắn vào nội dung mới.',
  ERR_DUPLICATE_RESOURCE:
    'Tên hoặc slug đã được sử dụng. Vui lòng chọn giá trị khác.'
}

export function getTaxonomyErrorMessage(error: unknown): string {
  if (isAxiosError<{ errorCode?: string }>(error)) {
    const code = error.response?.data.errorCode
    if (code && errors[code]) return errors[code]
    if (error.response?.status === 403)
      return 'Bạn không có quyền quản lý chuyên mục và thẻ.'
    if (error.response?.status === 404)
      return 'Mục này không còn tồn tại. Hãy tải lại danh sách.'
    if (error.response?.status === 409)
      return 'Dữ liệu đang được sử dụng hoặc đã thay đổi. Hãy tải lại; mục còn phạm vi quyền hoặc hình phạt cần được lưu trữ thay vì xóa.'
    if (error.response?.status === 400)
      return 'Thông tin chưa hợp lệ. Kiểm tra tên, slug và chuyên mục cha hoặc đích.'
  }
  return getAuthErrorMessage(error)
}
