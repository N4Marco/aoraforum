import { File, UploadTask, UploadType } from 'expo-file-system'
import { apiClient } from './axios'
import type {
  ContentAppeal,
  ContentReport,
  ModerationAction,
  ModerationCase,
  ModerationDecision,
  ViolationPolicy
} from '@/types/moderation'
import type { PostMedia, PostUploadResponse } from '@/types/post'

export const moderationApi = {
  async targetHistory(id: string, page = 0) {
    return (
      await apiClient.get<ModerationCase[]>(
        '/moderation/targets/' + id + '/history',
        { params: { page } }
      )
    ).data
  },
  async unlockAccount(id: string, reason: string) {
    await apiClient.post('/moderation/actions/' + id + '/unlock', { reason })
  },
  async start(targetId: string) {
    return (
      await apiClient.post<ModerationCase>(
        '/moderation/cases/start/' + targetId
      )
    ).data
  },
  async action(id: string) {
    return (await apiClient.get<ModerationAction>('/moderation/actions/' + id))
      .data
  },
  async policies() {
    return (await apiClient.get<ViolationPolicy[]>('/moderation/policies')).data
  },
  async report(targetId: string, reasons: string[], details: string) {
    return (
      await apiClient.post<ContentReport>('/moderation/reports', {
        targetId,
        reasons,
        details
      })
    ).data
  },
  async cases(page = 0) {
    return (
      await apiClient.get<ModerationCase[]>('/moderation/cases', {
        params: { page }
      })
    ).data
  },
  async case(id: string) {
    return (await apiClient.get<ModerationCase>('/moderation/cases/' + id)).data
  },
  async claim(id: string, version: number) {
    return (
      await apiClient.post<ModerationCase>(
        '/moderation/cases/' + id + '/claim',
        { version }
      )
    ).data
  },
  async resolve(id: string, request: ModerationDecision) {
    return (
      await apiClient.post<ModerationCase>(
        '/moderation/cases/' + id + '/resolve',
        request
      )
    ).data
  },
  async appeals(page = 0) {
    return (
      await apiClient.get<ContentAppeal[]>('/moderation/appeals', {
        params: { page }
      })
    ).data
  },
  async appeal(id: string) {
    return (await apiClient.get<ContentAppeal>('/moderation/appeals/' + id))
      .data
  },
  async myAppeals(page = 0, postId?: string) {
    return (
      await apiClient.get<ContentAppeal[]>('/moderation/appeals/mine', {
        params: { page, postId }
      })
    ).data
  },
  async sanctions(page = 0, postId?: string) {
    return (
      await apiClient.get<ModerationAction[]>('/moderation/sanctions', {
        params: { page, postId }
      })
    ).data
  },
  async myReports(page = 0) {
    return (
      await apiClient.get<ContentReport[]>('/moderation/reports/mine', {
        params: { page }
      })
    ).data
  },
  async sendAppeal(actionId: string, reason: string, mediaIds: string[]) {
    return (
      await apiClient.post<ContentAppeal>('/moderation/appeals', {
        actionId,
        reason,
        mediaIds
      })
    ).data
  },
  async resolveAppeal(
    id: string,
    version: number,
    accept: boolean,
    reason: string
  ) {
    return (
      await apiClient.post<ContentAppeal>(
        '/moderation/appeals/' + id + '/resolve',
        { version, accept, reason }
      )
    ).data
  },
  async upload(uri: string, mimeType: string) {
    const file = new File(uri)
    if (!file.exists || file.size === 0 || file.size > 5 * 1024 * 1024) {
      throw new Error('Ảnh không được vượt quá 5 MB.')
    }
    const intent = (
      await apiClient.post<PostUploadResponse>('/moderation/media/start', {
        mimeType
      })
    ).data
    if (!intent.uploadUrl) {
      throw new Error('Không nhận được đường dẫn tải ảnh.')
    }
    const upload = new UploadTask(file, intent.uploadUrl, {
      httpMethod: 'PUT',
      uploadType: UploadType.BINARY_CONTENT,
      mimeType,
      headers: { 'Content-Type': mimeType }
    })
    const result = await upload.uploadAsync()
    if (result.status < 200 || result.status >= 300) {
      throw new Error('Chưa tải được ảnh lên.')
    }
    return (
      await apiClient.post<PostMedia>(
        '/moderation/media/' + intent.id + '/finalize',
        {},
        { timeout: 180000 }
      )
    ).data
  }
}
