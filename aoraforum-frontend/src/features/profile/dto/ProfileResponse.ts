export interface ProfileResponse {
  id: string
  username: string
  displayName: string
  bio: string | null
  avatarUrl: string | null
  email: string
  dateOfBirth: string | null
  gender: string
  roles: string[]
  registeredAt: string
}
