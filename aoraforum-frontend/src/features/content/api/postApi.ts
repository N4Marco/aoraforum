import type { ApiErrorResponse } from '@/shared/dto/ApiErrorResponse'
import type { PostMediaResponse } from '@/features/content/dto/PostMediaResponse'
import type { PostMutationRequest } from '@/features/content/dto/PostMutationRequest'
import type { PostReviewRequest } from '@/features/content/dto/PostReviewRequest'
import type { PostFeatureRequest } from '@/features/content/dto/PostFeatureRequest'
import type { PostUploadRequest } from '@/features/content/dto/PostUploadRequest'
import { isAxiosError } from 'axios'
import { File, UploadTask, UploadType } from 'expo-file-system'

import type {
  PostAction,
  PostListMode,
  PostDraftMedia,
  PostSort
} from '@/features/content/model/types'
import type { PostResponse } from '@/features/content/dto/PostResponse'
import type { PostLimitsResponse } from '@/features/content/dto/PostLimitsResponse'
import type { PostPageResponse } from '@/features/content/dto/PostPageResponse'
import type { PostRevisionResponse } from '@/features/content/dto/PostRevisionResponse'
import type { PostSummaryResponse } from '@/features/content/dto/PostSummaryResponse'
import type { MediaUploadResponse } from '@/shared/media/dto/MediaUploadResponse'
import type { PostWriteRequest } from '@/features/content/dto/PostWriteRequest'
import { apiClient } from '@/shared/api/client'
import { getApiErrorMessage } from '@/shared/api/errorMessage'

const listPaths: Record<PostListMode, string> = {
  public: '/posts',
  mine: '/posts/mine',
  review: '/posts/review-queue'
}

export const postApi = {
  async get(id: string): Promise<PostResponse> {
    return (await apiClient.get<PostResponse>(`/posts/${id}`)).data
  },

  async revision(id: string, revision: string): Promise<PostRevisionResponse> {
    return (
      await apiClient.get<PostRevisionResponse>(
        `/posts/${id}/revisions/${revision}`
      )
    ).data
  },

  async history(
    id: string,
    approvedOnly = false
  ): Promise<PostRevisionResponse[]> {
    return (
      await apiClient.get<PostRevisionResponse[]>(`/posts/${id}/revisions`, {
        params: { approvedOnly }
      })
    ).data
  },

  async list(
    mode: PostListMode,
    cursor: string | null,
    categoryId?: string | null,
    query?: string,
    tagIds?: string[],
    sort: PostSort = 'latest',
    from?: string | null,
    publishedOnly = false,
    authorId?: string
  ): Promise<PostPageResponse> {
    if (mode === 'public' && authorId) {
      return (
        await apiClient.get<PostPageResponse>(
          `/profiles/public/${authorId}/posts`,
          {
            params: { cursor }
          }
        )
      ).data
    }
    const params =
      mode === 'review'
        ? { page: cursor ?? 0 }
        : {
            cursor,
            categoryId,
            query,
            sort,
            from,
            publishedOnly: mode === 'mine' ? publishedOnly : undefined,
            tagIds: tagIds?.length ? tagIds.join(',') : undefined
          }
    return (await apiClient.get<PostPageResponse>(listPaths[mode], { params }))
      .data
  },

  async write(
    id: string,
    request: PostWriteRequest,
    submit: boolean
  ): Promise<PostResponse> {
    if (submit) {
      return (
        await apiClient.post<PostResponse>(`/posts/${id}/submit`, request)
      ).data
    }

    return (await apiClient.put<PostResponse>(`/posts/${id}/draft`, request))
      .data
  },

  async mutate(
    id: string,
    action: PostAction,
    requestId: string,
    baseVersion: number
  ): Promise<PostResponse> {
    return (
      await apiClient.post<PostResponse>(`/posts/${id}/${action}`, {
        requestId,
        baseVersion
      } satisfies PostMutationRequest)
    ).data
  },

  async review(
    post: PostResponse,
    requestId: string,
    approve: boolean,
    reason: string
  ): Promise<PostResponse> {
    if (!post.pendingRevision) {
      throw new Error('Không có bản đang chờ duyệt.')
    }
    return (
      await apiClient.post<PostResponse>(`/posts/${post.id}/review`, {
        requestId,
        baseVersion: post.version,
        revisionId: post.pendingRevision.id,
        approve,
        reason
      } satisfies PostReviewRequest)
    ).data
  },

  async limits(): Promise<PostLimitsResponse> {
    return (await apiClient.get<PostLimitsResponse>('/posts/media/limits')).data
  },

  async featured(categoryId?: string): Promise<PostSummaryResponse[]> {
    return (
      await apiClient.get<PostSummaryResponse[]>('/posts/featured', {
        params: { categoryId }
      })
    ).data
  },

  async feature(
    post: PostResponse,
    requestId: string,
    route: 'home' | 'category',
    featured: boolean
  ): Promise<PostResponse> {
    return (
      await apiClient.post<PostResponse>(`/posts/${post.id}/feature`, {
        requestId,
        baseVersion: post.version,
        route,
        featured
      } satisfies PostFeatureRequest)
    ).data
  },

  async upload(
    attachment: PostDraftMedia,
    categoryId: string
  ): Promise<PostMediaResponse> {
    if (!attachment.localUri) {
      throw new Error('Không đọc được file đã chọn.')
    }

    const file = new File(attachment.localUri)
    if (!file.exists || file.size === 0) {
      throw new Error('File đã chọn không còn trên thiết bị.')
    }

    const { data: intent } = await apiClient.post<MediaUploadResponse>(
      '/posts/media/start',
      {
        mimeType: attachment.mimeType,
        categoryId,
        requestId: attachment.id
      } satisfies PostUploadRequest
    )

    if (intent.uploadUrl) {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 180_000)

      try {
        const upload = new UploadTask(file, intent.uploadUrl, {
          httpMethod: 'PUT',
          uploadType: UploadType.BINARY_CONTENT,
          mimeType: attachment.mimeType,
          headers: { 'Content-Type': attachment.mimeType },
          signal: controller.signal
        })
        const response = await upload.uploadAsync()
        if (response.status < 200 || response.status >= 300) {
          throw new Error('Không tải được media. Vui lòng thử lại.')
        }
      } finally {
        clearTimeout(timeout)
      }
    }

    return (
      await apiClient.post<PostMediaResponse>(
        `/posts/media/${intent.id}/finalize`,
        {},
        { timeout: 180_000 }
      )
    ).data
  }
}

export function postError(failure: unknown) {
  if (isAxiosError<ApiErrorResponse>(failure)) {
    if (failure.response?.data.message) {
      return failure.response.data.message
    }

    if (failure.response?.status === 409) {
      return 'Nội dung đã thay đổi. Hãy tải bản server để đối chiếu.'
    }
  }

  return failure instanceof Error && !isAxiosError(failure)
    ? failure.message
    : getApiErrorMessage(failure)
}
