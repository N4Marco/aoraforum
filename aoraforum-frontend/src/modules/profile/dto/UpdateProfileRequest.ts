export interface UpdateProfileRequest {
  username: string
  displayName: string
  bio?: string | null
  dateOfBirth?: string | null
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'UNDISCLOSED' | null
}
