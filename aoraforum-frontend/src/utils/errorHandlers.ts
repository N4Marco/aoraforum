import axios, { AxiosError } from 'axios'
import Toast from 'react-native-toast-message'

export interface ApiErrorResponse {
  timestamp?: string // Debug log - Mặc định
  status?: number // Phản ánh lại HTTP status - trong trường hợp nuốt http code ví dụ như qua Load Balancer, Proxy, Webhook cũ, hoặc chuẩn GraphQL (luôn trả 200)
  error?: string // HTTP Reason Phrase (vd: "Bad Request") - Mặc định, dùng cho tool monitor
  message?: string // Dòng mô tả lỗi - Dùng làm Fallback
  errorCode?: string // MÃ NGHIỆP VỤ (vd: "ERR_TICKET_SOLD_OUT") - FE dùng cái này để map i18n
}

export const handleGlobalError = (error: unknown) => {
  if (!axios.isAxiosError(error)) {
    // Có thể là lỗi Native JavaScript (Error, TypeError...)
    const nativeError = error as Error
    Toast.show({
      type: 'error',
      text1: 'Lỗi ứng dụng',
      text2: nativeError.message || 'Đã có lỗi không xác định xảy ra.'
    })
    return
  }

  // Nếu không phải lỗi code thì chắc chắn là AxiosError
  const axiosError = error as AxiosError<ApiErrorResponse>
  // 1. Lỗi mạng (timeout, mất kết nối hoặc server down) - không có response
  if (!axiosError.response) {
    Toast.show({
      type: 'error',
      text1: 'Lỗi kết nối',
      text2: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.'
    })
    return
  }

  const status = axiosError.response.status
  const data = axiosError.response.data

  // 2. Lỗi xác thực - status 401 (Đã xử lý ở axios trường hợp refresh, nhưng vẫn còn hết hạn, force logout,...)
  if (status === 401) {
    Toast.show({
      type: 'info',
      text1: 'Phiên đăng nhập hết hạn',
      text2:
        data?.message || 'Vui lòng đăng nhập lại để tiếp tục sử dụng dịch vụ.'
    })
    return
  }

  // 3. Lỗi nghiệp vụ - status 400 -> 500
  if (status >= 400 && status < 500) {
    const businessMessage =
      data?.message || data?.error || 'Dữ liệu không hợp lệ'
    Toast.show({
      type: 'error',
      text1: 'Thông báo',
      text2: businessMessage
    })
    return
  }

  // 4. Lỗi hệ thống hoặc không xác định - >= 500
  Toast.show({
    type: 'error',
    text1: 'Lỗi hệ thống',
    text2: 'Đã có lỗi xảy ra. Vui lòng thử lại sau.'
  })
}
