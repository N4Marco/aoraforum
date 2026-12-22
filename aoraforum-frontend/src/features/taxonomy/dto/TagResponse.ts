import type { TaxonomyStatus } from '@/features/taxonomy/enums/TaxonomyStatus'

export interface TagResponse {
  id: string
  name: string
  slug: string
  status: TaxonomyStatus
  groupId: string
  interactive: boolean
}
