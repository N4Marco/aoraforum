import type { TaxonomyStatus } from '@/types/taxonomy'

export interface TagRequest {
  name: string
  slug: string
  status: TaxonomyStatus
  groupId: string
}
