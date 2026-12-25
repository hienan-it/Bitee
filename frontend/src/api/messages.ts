import { ApiError } from './client'

// Vietnamese UI copy for API error codes (docs/SPEC.md §5).
const MESSAGES: Record<string, string> = {
  NETWORK_ERROR: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại nhé.',
  ROOM_NOT_FOUND: 'Không tìm thấy phiên quẹt này.',
  ROOM_EXPIRED: 'Phiên quẹt đã hết hạn.',
  ROOM_CLOSED: 'Phiên quẹt đã kết thúc.',
  NO_DISHES: 'Không có món nào hợp với lựa chọn của bạn.',
  NOT_A_MEMBER: 'Bạn không thuộc phiên quẹt này.',
  RATE_LIMITED: 'Bạn thao tác nhanh quá. Đợi một chút rồi thử lại nhé.',
}

const FALLBACK = 'Có lỗi xảy ra. Thử lại sau nhé.'

/** Worth trying again: no response, rate limited, or a server-side failure. Other client errors fail the same way. */
export function isRetryable(error: unknown): boolean {
  return !(error instanceof ApiError) || error.code === 'NETWORK_ERROR' || error.status === 429 || error.status >= 500
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? (MESSAGES[error.code] ?? FALLBACK) : FALLBACK
}
