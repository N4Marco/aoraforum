export interface OAuthCompleteRequest {
  idToken: string
  state: string
  installationId?: string | null
  deviceName?: string | null
}
