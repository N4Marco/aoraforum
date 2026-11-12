import type { AppRole } from '@/types/auth'

export interface Profile {
  registeredAt: string
  id: string
  username: string
  displayName: string
  bio: string | null
  avatarUrl: string | null
  email: string | null
  dateOfBirth: string | null
  gender: 'MALE' | 'FEMALE' | 'OTHER' | 'UNDISCLOSED' | null
  usernameChangedAt: string | null
  roles: AppRole[]
  providers: string[]
  passkeyCount: number
}

export type ProfileUpdate = Pick<
  Profile,
  'username' | 'displayName' | 'bio' | 'dateOfBirth' | 'gender'
>
