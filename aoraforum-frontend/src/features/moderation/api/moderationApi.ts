import type { PostMediaResponse } from '@/features/content/dto/PostMediaResponse'
import type { AccountUnlockRequest } from '@/features/moderation/dto/AccountUnlockRequest'
import type { ReportRequest } from '@/features/moderation/dto/ReportRequest'
import type { CaseVersionRequest } from '@/features/moderation/dto/CaseVersionRequest'
import type { AppealRequest } from '@/features/moderation/dto/AppealRequest'
import type { AppealDecisionRequest } from '@/features/moderation/dto/AppealDecisionRequest'
import type { EvidenceUploadRequest } from '@/features/moderation/dto/EvidenceUploadRequest'
import { File, UploadTask, UploadType } from 'expo-file-system'
import { apiClient } from '@/shared/api/client'
import type { AppealResponse } from '@/features/moderation/dto/AppealResponse'
import type { ReportResponse } from '@/features/moderation/dto/ReportResponse'
import type { ModerationActionResponse } from '@/features/moderation/dto/ModerationActionResponse'
import type { ModerationCaseResponse } from '@/features/moderation/dto/ModerationCaseResponse'
import type { ModerationDecisionRequest } from '@/features/moderation/dto/ModerationDecisionRequest'
import type { ViolationPolicyResponse } from '@/features/moderation/dto/ViolationPolicyResponse'
import type { MediaUploadResponse } from '@/shared/media/dto/MediaUploadResponse'

export const moderationApi = {
  async targetHistory(id: string, page = 0) {
    return (
      await apiClient.get<ModerationCaseResponse[]>(
        '/moderation/targets/' + id + '/history',
        { params: { page } }
      )
    ).data
  },
  async unlockAccount(id: string, reason: string) {
    await apiClient.post('/moderation/actions/' + id + '/unlock', {
      reason
    } satisfies AccountUnlockRequest)
  },
  async action(id: string) {
    return (
      await apiClient.get<ModerationActionResponse>('/moderation/actions/' + id)
    ).data
  },
  async policies() {
    return (
      await apiClient.get<ViolationPolicyResponse[]>('/moderation/policies')
    ).data
  },
  async report(targetId: string, reasons: string[], details: string) {
    return (
      await apiClient.post<ReportResponse>('/moderation/reports', {
        targetId,
        reasons,
        details
      } satisfies ReportRequest)
    ).data
  },
  async cases(page = 0) {
    return (
      await apiClient.get<ModerationCaseResponse[]>('/moderation/cases', {
        params: { page }
      })
    ).data
  },
  async case(id: string) {
    return (
      await apiClient.get<ModerationCaseResponse>('/moderation/cases/' + id)
    ).data
  },
  async claim(id: string, version: number) {
    return (
      await apiClient.post<ModerationCaseResponse>(
        '/moderation/cases/' + id + '/claim',
        { version } satisfies CaseVersionRequest
      )
    ).data
  },
  async resolve(id: string, request: ModerationDecisionRequest) {
    return (
      await apiClient.post<ModerationCaseResponse>(
        '/moderation/cases/' + id + '/resolve',
        request
      )
    ).data
  },
  async appeals(page = 0) {
    return (
      await apiClient.get<AppealResponse[]>('/moderation/appeals', {
        params: { page }
      })
    ).data
  },
  async appeal(id: string) {
    return (await apiClient.get<AppealResponse>('/moderation/appeals/' + id))
      .data
  },
  async myAppeals(page = 0, postId?: string) {
    return (
      await apiClient.get<AppealResponse[]>('/moderation/appeals/mine', {
        params: { page, postId }
      })
    ).data
  },
  async sanctions(page = 0, postId?: string) {
    return (
      await apiClient.get<ModerationActionResponse[]>('/moderation/sanctions', {
        params: { page, postId }
      })
    ).data
  },
  async myReports(page = 0) {
    return (
      await apiClient.get<ReportResponse[]>('/moderation/reports/mine', {
        params: { page }
      })
    ).data
  },
  async sendAppeal(actionId: string, reason: string, mediaIds: string[]) {
    return (
      await apiClient.post<AppealResponse>('/moderation/appeals', {
        actionId,
        reason,
        mediaIds
      } satisfies AppealRequest)
    ).data
  },
  async resolveAppeal(
    id: string,
    version: number,
    accept: boolean,
    reason: string
  ) {
    return (
      await apiClient.post<AppealResponse>(
        '/moderation/appeals/' + id + '/resolve',
        { version, accept, reason } satisfies AppealDecisionRequest
      )
    ).data
  },
  async upload(uri: string, mimeType: string) {
    const file = new File(uri)
    if (!file.exists || file.size === 0 || file.size > 5 * 1024 * 1024) {
      throw new Error('Ảnh không được vượt quá 5 MB.')
    }
    const intent = (
      await apiClient.post<MediaUploadResponse>('/moderation/media/start', {
        mimeType
      } satisfies EvidenceUploadRequest)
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
      await apiClient.post<PostMediaResponse>(
        '/moderation/media/' + intent.id + '/finalize',
        {},
        { timeout: 180000 }
      )
    ).data
  }
}
