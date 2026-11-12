export interface PasskeyCompleteRequest {
  transactionToken: string
  credential: string
  installationId?: string | null
  deviceName?: string | null
}
