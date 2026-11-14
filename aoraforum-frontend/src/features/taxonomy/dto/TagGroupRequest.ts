import type { TaxonomyStatus } from '@/features/taxonomy/enums/TaxonomyStatus'

export interface TagGroupRequest {
  name: string
  status: TaxonomyStatus
  sortOrder: number
}
