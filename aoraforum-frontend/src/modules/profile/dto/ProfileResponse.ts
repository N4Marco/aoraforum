import type { AppRole } from '@/types/auth'

export interface ProfileResponse {
  id: string
  username: string
  displayName: string
  bio: string | null
  avatarUrl: string | null
  email: string | null
  dateOfBirth: string | null
  gender: 'MALE' | 'FEMALE' | 'OTHER' | 'UNDISCLOSED' | null
  roles: AppRole[]
  providers: string[]
  passkeyCount: number
  registeredAt: string
}
