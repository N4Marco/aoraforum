export type AppRole = 'USER' | 'MODERATOR' | 'ADMIN'

export interface AuthUser {
  id: string
  email: string
  username: string
  roles: AppRole[]
}

export interface LoginRequest {
  email: string
  password: string
  installationId?: string
  deviceName?: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export type LogoutRequest = RefreshTokenRequest

export interface RegistrationStartRequest {
  username: string
  email: string
  password: string
}

export interface RegistrationCompleteRequest {
  transactionToken: string
  otp: string
  installationId?: string
  deviceName?: string
}

export interface OtpChallengeResponse {
  transactionToken: string
  expiresInSeconds: number
  expiresAt: string
  message: string
}

export interface PasswordResetStartRequest {
  email: string
}

export interface PasswordResetCompleteRequest {
  transactionToken: string
  otp: string
  newPassword: string
}

export interface ChangePasswordRequest {
  currentPassword?: string
  newPassword: string
}

export type OAuthProvider = 'google'

export interface OAuthStartResponse {
  state: string
  nonce: string
  serverClientId: string
}

export interface OAuthCompleteRequest {
  idToken: string
  state: string
  installationId?: string
  deviceName?: string
}

export interface OAuthLinkRequest {
  linkTicket: string
  password: string
  installationId?: string
  deviceName?: string
}

export interface OAuthCompleteResponse {
  linkRequired: boolean
  linkTicket: string | null
  linkExpiresAt: string | null
  email: string | null
  session: AuthSessionResponse | null
}

export interface PasskeyOptionsResponse {
  transactionToken: string
  publicKey: string
}

export interface PasskeyRegistrationStartRequest {
  email: string
  username: string
}

export interface PasskeyCompleteRequest {
  transactionToken: string
  credential: string
  installationId?: string
  deviceName?: string
}

export interface AuthSessionResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  accessTokenExpiresInSeconds: number
  refreshTokenExpiresAt: string
  installationId: string
  user: AuthUser
}

export interface ApiFieldViolation {
  field: string
  message: string
}

export interface ApiErrorResponse {
  status?: number
  errorCode?: string
  message?: string
  timestamp?: string
  violations?: ApiFieldViolation[] | null
}

export type AuthStatus =
  | 'idle'
  | 'initializing'
  | 'anonymous'
  | 'signing-in'
  | 'authenticated'
  | 'signing-out'

export const hasAppRole = (
  user: AuthUser | null,
  acceptedRoles: readonly AppRole[]
) => acceptedRoles.some((role) => user?.roles.includes(role))
