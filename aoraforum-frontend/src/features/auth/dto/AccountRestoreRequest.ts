export interface AccountRestoreRequest {
  transactionToken: string
  otp: string
  installationId?: string | null
}
