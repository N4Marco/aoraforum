export interface AuthSessionResponse {
  accessToken: string
  refreshToken: string
  refreshTokenExpiresAt: string
  user: AuthSessionResponseUser
}

export interface AuthSessionResponseUser {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
  roles: AppRole[]
}
export type AppRole = 'USER' | 'MODERATOR' | 'ADMIN'
