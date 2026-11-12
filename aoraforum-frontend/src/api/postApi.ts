import { isAxiosError } from 'axios'
import { File, UploadTask, UploadType } from 'expo-file-system'

import type {
  PostAction,
  PostDetail,
  PostLimits,
  PostListMode,
  PostMedia,
  PostPage,
  PostRevision,
  PostSummary,
  PostSort,
  PostUploadResponse,
  PostWriteRequest
} from '@/types/post'
import { apiClient } from './axios'
import { getAuthErrorMessage } from './authApi'

const listPaths: Record<PostListMode, string> = {
  public: '/posts',
  mine: '/posts/mine',
  review: '/posts/review-queue'
}

export const postApi = {
  async get(id: string): Promise<PostDetail> {
    return (await apiClient.get<PostDetail>(`/posts/${id}`)).data
  },

  async hold(
    post: PostDetail,
    id: string,
    reason: string
  ): Promise<PostDetail> {
    return (
      await apiClient.post<PostDetail>(`/posts/${post.id}/holds`, {
        id,
        baseVersion: post.version,
        reason
      })
    ).data
  },

  async releaseHold(post: string, hold: string): Promise<PostDetail> {
    return (
      await apiClient.post<PostDetail>(`/posts/${post}/holds/${hold}/release`)
    ).data
  },

  async revision(id: string, revision: string): Promise<PostRevision> {
    return (
      await apiClient.get<PostRevision>(`/posts/${id}/revisions/${revision}`)
    ).data
  },

  async history(id: string, approvedOnly = false): Promise<PostRevision[]> {
    return (
      await apiClient.get<PostRevision[]>(`/posts/${id}/revisions`, {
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
    publishedOnly = false
  ): Promise<PostPage> {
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
    return (await apiClient.get<PostPage>(listPaths[mode], { params })).data
  },

  async write(
    id: string,
    request: PostWriteRequest,
    submit: boolean
  ): Promise<PostDetail> {
    if (submit) {
      return (await apiClient.post<PostDetail>(`/posts/${id}/submit`, request))
        .data
    }

    return (await apiClient.put<PostDetail>(`/posts/${id}/draft`, request)).data
  },

  async mutate(
    id: string,
    action: PostAction,
    requestId: string,
    baseVersion: number
  ): Promise<PostDetail> {
    return (
      await apiClient.post<PostDetail>(`/posts/${id}/${action}`, {
        requestId,
        baseVersion
      })
    ).data
  },

  async review(
    post: PostDetail,
    requestId: string,
    approve: boolean,
    reason: string
  ): Promise<PostDetail> {
    return (
      await apiClient.post<PostDetail>(`/posts/${post.id}/review`, {
        requestId,
        baseVersion: post.version,
        revisionId: post.pendingRevision?.id,
        approve,
        reason
      })
    ).data
  },

  async limits(): Promise<PostLimits> {
    return (await apiClient.get<PostLimits>('/posts/media/limits')).data
  },

  async featured(categoryId?: string): Promise<PostSummary[]> {
    return (
      await apiClient.get<PostSummary[]>('/posts/featured', {
        params: { categoryId }
      })
    ).data
  },

  async feature(
    post: PostDetail,
    requestId: string,
    route: 'home' | 'category',
    featured: boolean
  ): Promise<PostDetail> {
    return (
      await apiClient.post<PostDetail>(`/posts/${post.id}/feature`, {
        requestId,
        baseVersion: post.version,
        route,
        featured
      })
    ).data
  },

  async upload(attachment: PostMedia, categoryId: string): Promise<PostMedia> {
    if (!attachment.localUri) {
      throw new Error('Không đọc được file đã chọn.')
    }

    const file = new File(attachment.localUri)
    if (!file.exists || file.size === 0) {
      throw new Error('File đã chọn không còn trên thiết bị.')
    }

    const { data: intent } = await apiClient.post<PostUploadResponse>(
      '/posts/media/start',
      {
        mimeType: attachment.mimeType,
        categoryId,
        requestId: attachment.id
      }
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
      await apiClient.post<PostMedia>(
        `/posts/media/${intent.id}/finalize`,
        {},
        { timeout: 180_000 }
      )
    ).data
  }
}

export function postError(failure: unknown) {
  if (isAxiosError<{ errorCode?: string; message?: string }>(failure)) {
    if (failure.response?.data.message) {
      return failure.response.data.message
    }

    if (failure.response?.status === 409) {
      return 'Nội dung đã thay đổi. Hãy tải bản server để đối chiếu.'
    }
  }

  return failure instanceof Error && !isAxiosError(failure)
    ? failure.message
    : getAuthErrorMessage(failure)
}
