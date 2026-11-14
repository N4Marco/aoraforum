export interface PasswordResetCompleteRequest {
  transactionToken: string
  otp: string
  newPassword: string
}
