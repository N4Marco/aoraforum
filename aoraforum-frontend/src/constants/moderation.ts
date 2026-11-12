export const reportReasons: Record<string, string> = {
  UNMARKED_SPOILER: 'Spoiler chưa được đánh dấu',
  OFF_TOPIC: 'Sai chuyên mục',
  SPAM: 'Spam',
  SELF_PROMOTION: 'Quảng cáo',
  MISINFORMATION: 'Thông tin sai lệch',
  HARASSMENT: 'Quấy rối',
  HATE: 'Thù ghét',
  NSFW: 'Nội dung nhạy cảm',
  GRAPHIC_VIOLENCE: 'Bạo lực',
  SCAM: 'Lừa đảo',
  PHISHING: 'Đánh cắp thông tin',
  IMPERSONATION: 'Mạo danh',
  CREDIBLE_THREAT: 'Đe dọa',
  COPYRIGHT: 'Bản quyền',
  OTHER: 'Khác'
}
export const moderationActions: Record<string, string> = {
  RESTORE_PUBLISHED: 'Bác bỏ báo cáo',
  FORCE_SPOILER: 'Bật spoiler',
  WARN: 'Cảnh cáo',
  SOFT_DELETE_CONTENT: 'Gỡ nội dung',
  MUTE_3_DAYS: 'Mute 3 ngày và gỡ bài',
  MUTE_7_DAYS: 'Mute 7 ngày và gỡ bài',
  MUTE_30_DAYS: 'Mute 30 ngày và gỡ bài',
  TEMPORARY_BAN: 'Khóa tài khoản 30 ngày và gỡ bài',
  PERMANENT_BAN: 'Khóa vĩnh viễn và gỡ bài',
  UNLOCK_ACCOUNT: 'Mở khóa tài khoản',
  COMPENSATE_APPEAL: 'Hoàn tác sau khiếu nại'
}
export const severityLabels: Record<string, string> = {
  LOW: 'Thấp',
  MEDIUM: 'Trung bình',
  HIGH: 'Cao',
  CRITICAL: 'Nghiêm trọng',
  MANUAL_REVIEW: 'Xem xét thủ công'
}
export const moderationStatuses: Record<string, string> = {
  OPEN: 'Chưa nhận',
  UNDER_REVIEW: 'Đang xử lý',
  RESOLVED: 'Đã xử lý',
  PENDING: 'Chờ xử lý',
  ACCEPTED: 'Chấp nhận',
  REJECTED: 'Bác bỏ',
  GROUPED: 'Đã ghi nhận',
  UPHELD: 'Vi phạm',
  INTENTIONAL_ABUSE: 'Báo cáo giả'
}
