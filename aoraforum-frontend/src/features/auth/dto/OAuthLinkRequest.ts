export interface OAuthLinkRequest {
  linkTicket: string
  password: string
  installationId?: string | null
  deviceName?: string | null
}
