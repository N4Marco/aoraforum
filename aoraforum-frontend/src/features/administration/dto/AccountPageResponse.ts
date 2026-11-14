import type { AccountResponse } from '@/features/administration/dto/AccountResponse'

export interface AccountPageResponse {
  items: AccountResponse[]
  hasMore: boolean
}
