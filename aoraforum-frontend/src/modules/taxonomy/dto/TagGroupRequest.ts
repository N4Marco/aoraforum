import type { TaxonomyStatus } from '@/types/taxonomy'

export interface TagGroupRequest {
  name: string
  status: TaxonomyStatus
  sortOrder: number
}
