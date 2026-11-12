import type { TaxonomyStatus } from '@/types/taxonomy'

export interface CategoryRequest {
  name: string
  slug: string
  description: string | null
  parentId: string | null
  status: TaxonomyStatus
  sortOrder: number
}
