export interface ApiErrorResponse {
  status: number
  errorCode: string
  message: string
  timestamp: string
  violations: ApiErrorResponseFieldViolation[] | null
}

export interface ApiErrorResponseFieldViolation {
  field: string
  message: string
}
