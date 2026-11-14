export interface PublicProfileResponse {
  id: string
  username: string
  displayName: string
  bio: string | null
  avatarUrl: string | null
  roles: string[]
  registeredAt: string
}
