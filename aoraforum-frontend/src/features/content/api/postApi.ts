import type { ApiErrorResponse } from '@/shared/dto/ApiErrorResponse'
import type { PostMediaResponse } from '@/features/content/dto/PostMediaResponse'
import type { PostReviewRequest } from '@/features/content/dto/PostReviewRequest'
import type { PostReviewClaimRequest } from '@/features/content/dto/PostReviewClaimRequest'
import type {
  PostDraftMedia,
  PostListMode,
  PostSort
} from '@/features/content/model/types'
import type { PostResponse } from '@/features/content/dto/PostResponse'
import type { PostLimitsResponse } from '@/features/content/dto/PostLimitsResponse'
import type { PostPageResponse } from '@/features/content/dto/PostPageResponse'
import type { PostRevisionResponse } from '@/features/content/dto/PostRevisionResponse'
import type { PostWriteRequest } from '@/features/content/dto/PostWriteRequest'
import { apiClient } from '@/shared/api/client'
import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { isAxiosError } from 'axios'

const listPaths: Record<PostListMode, string> = {
  public: '/posts',
  mine: '/posts/mine',
  review: '/posts/review-queue'
}

export const postApi = {
  async get(id: string) {
    return (await apiClient.get<PostResponse>(`/posts/${id}`)).data
  },

  async history(id: string) {
    return (
      await apiClient.get<PostRevisionResponse[]>(`/posts/${id}/revisions`)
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
  ) {
    const params =
      mode === 'review'
        ? { page: cursor ?? 0 }
        : {
            cursor,
            categoryId,
            query,
            sort,
            from,
            publishedOnly,
            tagIds: tagIds?.join(',')
          }
    const path =
      mode === 'public' && authorId
        ? `/profiles/public/${encodeURIComponent(authorId)}/posts`
        : listPaths[mode]
    return (
      await apiClient.get<PostPageResponse>(path, {
        params: mode === 'public' && authorId ? { cursor } : params
      })
    ).data
  },

  async write(id: string, request: PostWriteRequest, submit: boolean) {
    if (submit)
      return (
        await apiClient.post<PostResponse>(`/posts/${id}/submit`, request)
      ).data
    return (await apiClient.put<PostResponse>(`/posts/${id}/draft`, request))
      .data
  },

  async claim(post: PostResponse, release: boolean) {
    if (!post.pendingRevision) throw new Error('Không có bản đang chờ duyệt.')
    const request: PostReviewClaimRequest = {
      baseVersion: post.version,
      revisionId: post.pendingRevision.id
    }
    const action = release ? 'release-claim' : 'claim'
    return (
      await apiClient.post<PostResponse>(`/posts/${post.id}/${action}`, request)
    ).data
  },

  async review(post: PostResponse, approve: boolean, reason: string) {
    if (!post.pendingRevision) throw new Error('Không có bản đang chờ duyệt.')
    const request: PostReviewRequest = {
      baseVersion: post.version,
      revisionId: post.pendingRevision.id,
      approve,
      reason
    }
    return (
      await apiClient.post<PostResponse>(`/posts/${post.id}/review`, request)
    ).data
  },

  async limits() {
    return (await apiClient.get<PostLimitsResponse>('/posts/media/limits')).data
  },

  async upload(attachment: PostDraftMedia, categoryId: string) {
    if (!attachment.localUri) throw new Error('Không đọc được file đã chọn.')
    const body = new FormData()
    body.append('categoryId', categoryId)
    body.append('file', {
      uri: attachment.localUri,
      type: attachment.mimeType,
      name: attachment.id
    } as unknown as Blob)
    return (
      await apiClient.post<PostMediaResponse>('/posts/media', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180_000
      })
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
