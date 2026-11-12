import type { TaxonomyStatus } from '@/types/taxonomy'

export interface TagResponse {
  id: string
  name: string
  slug: string
  status: TaxonomyStatus
  groupId: string
  interactive: boolean
}
