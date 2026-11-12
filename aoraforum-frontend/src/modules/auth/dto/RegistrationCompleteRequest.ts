export interface RegistrationCompleteRequest {
  transactionToken: string
  otp: string
  installationId?: string | null
  deviceName?: string | null
}
