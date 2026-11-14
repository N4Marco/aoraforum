export interface LoginRequest {
  email: string
  password: string
  installationId?: string | null
  deviceName?: string | null
}
