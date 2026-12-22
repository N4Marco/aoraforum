import type { AuthSessionResponse } from '@/features/auth/dto/AuthSessionResponse'

export interface OAuthCompleteResponse {
  linkRequired: boolean
  linkTicket: string | null
  email: string | null
  session: AuthSessionResponse | null
  linkExpiresAt: string | null
}
