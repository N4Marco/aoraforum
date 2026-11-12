export type AppRole = 'USER' | 'MODERATOR' | 'ADMIN'

export type OAuthProvider = 'google'

export type AuthStatus =
  | 'idle'
  | 'initializing'
  | 'anonymous'
  | 'signing-in'
  | 'authenticated'
  | 'signing-out'
