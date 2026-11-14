import type { AppRole } from '@/features/auth/dto/AuthSessionResponse'

export interface ProfileResponse {
  id: string
  username: string
  displayName: string
  bio: string | null
  avatarUrl: string | null
  email: string
  dateOfBirth: string | null
  gender: 'MALE' | 'FEMALE' | 'OTHER' | 'UNDISCLOSED' | null
  roles: AppRole[]
  providers: string[]
  passkeyCount: number
  registeredAt: string
}
