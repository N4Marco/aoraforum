import type { TaxonomyStatus } from '@/types/taxonomy'

export interface CategoryResponse {
  id: string
  parentId: string | null
  name: string
  slug: string
  description: string | null
  status: TaxonomyStatus
  sortOrder: number
  interactive: boolean
}
