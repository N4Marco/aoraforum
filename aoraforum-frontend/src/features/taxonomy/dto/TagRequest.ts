import type { TaxonomyStatus } from '@/features/taxonomy/enums/TaxonomyStatus'

export interface TagRequest {
  name: string
  slug: string
  status: TaxonomyStatus
  groupId: string
}
