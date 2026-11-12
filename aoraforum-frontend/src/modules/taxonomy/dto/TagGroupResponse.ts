import type { TaxonomyStatus } from '@/types/taxonomy'

export interface TagGroupResponse {
  id: string
  name: string
  status: TaxonomyStatus
  sortOrder: number
  interactive: boolean
}
