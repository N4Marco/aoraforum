export interface AuthSessionResponse {
  accessToken: string
  refreshToken: string
  refreshTokenExpiresAt: string
  installationId: string
  user: AuthSessionResponseUser
}

export interface AuthSessionResponseUser {
  id: string
  username: string
  roles: AppRole[]
}
export type AppRole = 'USER' | 'MODERATOR' | 'ADMIN'
