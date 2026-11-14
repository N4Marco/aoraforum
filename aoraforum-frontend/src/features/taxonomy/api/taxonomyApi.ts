import type { ApiErrorResponse } from '@/shared/dto/ApiErrorResponse'
import type { ReorderTaxonomyRequest } from '@/features/taxonomy/dto/ReorderTaxonomyRequest'
import { isAxiosError } from 'axios'

import type { CategoryResponse } from '@/features/taxonomy/dto/CategoryResponse'
import type { CategoryRequest } from '@/features/taxonomy/dto/CategoryRequest'
import type { TagResponse } from '@/features/taxonomy/dto/TagResponse'
import type { TagRequest } from '@/features/taxonomy/dto/TagRequest'
import type { TagGroupResponse } from '@/features/taxonomy/dto/TagGroupResponse'
import type { TagGroupRequest } from '@/features/taxonomy/dto/TagGroupRequest'
import type { SortDirection } from '@/features/taxonomy/enums/SortDirection'
import type { TransferCategoryRequest } from '@/features/taxonomy/dto/TransferCategoryRequest'
import type { TransferCategoryResponse } from '@/features/taxonomy/dto/TransferCategoryResponse'

import { apiClient } from '@/shared/api/client'
import { getApiErrorMessage } from '@/shared/api/errorMessage'

export const taxonomyApi = {
  async categories(): Promise<CategoryResponse[]> {
    return (await apiClient.get<CategoryResponse[]>('/categories')).data
  },
  async tags(): Promise<TagResponse[]> {
    return (await apiClient.get<TagResponse[]>('/tags')).data
  },
  async adminCategories(): Promise<CategoryResponse[]> {
    return (await apiClient.get<CategoryResponse[]>('/admin/categories')).data
  },
  async adminTags(): Promise<TagResponse[]> {
    return (await apiClient.get<TagResponse[]>('/admin/tags')).data
  },
  async tagGroups(): Promise<TagGroupResponse[]> {
    return (await apiClient.get<TagGroupResponse[]>('/tag-groups')).data
  },
  async adminTagGroups(): Promise<TagGroupResponse[]> {
    return (await apiClient.get<TagGroupResponse[]>('/admin/tag-groups')).data
  },
  async saveTagGroup(
    id: string | null,
    request: TagGroupRequest
  ): Promise<TagGroupResponse> {
    return id
      ? (
          await apiClient.put<TagGroupResponse>(
            `/admin/tag-groups/${id}`,
            request
          )
        ).data
      : (await apiClient.post<TagGroupResponse>('/admin/tag-groups', request))
          .data
  },
  async deleteTagGroup(id: string): Promise<void> {
    await apiClient.delete(`/admin/tag-groups/${id}`)
  },
  async reorderTagGroup(
    id: string,
    direction: SortDirection
  ): Promise<TagGroupResponse[]> {
    return (
      await apiClient.post<TagGroupResponse[]>(
        `/admin/tag-groups/${id}/order`,
        {
          direction
        } satisfies ReorderTaxonomyRequest
      )
    ).data
  },
  async saveCategory(
    id: string | null,
    request: CategoryRequest
  ): Promise<CategoryResponse> {
    return id
      ? (
          await apiClient.put<CategoryResponse>(
            `/admin/categories/${id}`,
            request
          )
        ).data
      : (await apiClient.post<CategoryResponse>('/admin/categories', request))
          .data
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
  ): Promise<CategoryResponse[]> {
    return (
      await apiClient.post<CategoryResponse[]>(
        `/admin/categories/${id}/order`,
        {
          direction
        } satisfies ReorderTaxonomyRequest
      )
    ).data
  },
  async saveTag(id: string | null, request: TagRequest): Promise<TagResponse> {
    return id
      ? (await apiClient.put<TagResponse>(`/admin/tags/${id}`, request)).data
      : (await apiClient.post<TagResponse>('/admin/tags', request)).data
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
  if (isAxiosError<ApiErrorResponse>(error)) {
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
  return getApiErrorMessage(error)
}
