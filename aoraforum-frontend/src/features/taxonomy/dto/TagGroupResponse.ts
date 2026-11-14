import type { TaxonomyStatus } from '@/features/taxonomy/enums/TaxonomyStatus'

export interface TagGroupResponse {
  id: string
  name: string
  status: TaxonomyStatus
  sortOrder: number
  interactive: boolean
}
