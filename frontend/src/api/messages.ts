import { ApiError } from './client'

// Vietnamese UI copy for API error codes (docs/SPEC.md §5).
const MESSAGES: Record<string, string> = {
  NETWORK_ERROR: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại nhé.',
  ROOM_NOT_FOUND: 'Không tìm thấy phiên quẹt này.',
  ROOM_EXPIRED: 'Phiên quẹt đã hết hạn.',
  ROOM_CLOSED: 'Phiên quẹt đã kết thúc.',
  NO_DISHES: 'Không có món nào hợp với lựa chọn của bạn.',
  NOT_A_MEMBER: 'Bạn không thuộc phiên quẹt này.',
  UNKNOWN_DISH: 'Món này không còn trong danh sách nữa. Chọn món khác nhé.',
  RATE_LIMITED: 'Bạn thao tác nhanh quá. Đợi một chút rồi thử lại nhé.',
}

const FALLBACK = 'Có lỗi xảy ra. Thử lại sau nhé.'

/** Worth trying again: no response, rate limited, or a server-side failure. Other client errors fail the same way. */
export function isRetryable(error: unknown): boolean {
  return !(error instanceof ApiError) || error.code === 'NETWORK_ERROR' || error.status === 429 || error.status >= 500
}

const SESSION_OVER = new Set(['ROOM_NOT_FOUND', 'ROOM_CLOSED', 'ROOM_EXPIRED', 'NOT_A_MEMBER'])

/** Nothing more can be decided in this session: the only way on is a new one. */
export function isSessionOver(error: unknown): boolean {
  return error instanceof ApiError && SESSION_OVER.has(error.code)
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? (MESSAGES[error.code] ?? FALLBACK) : FALLBACK
}
