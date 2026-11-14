import type { TaxonomyStatus } from '@/features/taxonomy/enums/TaxonomyStatus'

export interface CategoryRequest {
  name: string
  slug: string
  description?: string | null
  parentId?: string | null
  status: TaxonomyStatus
  sortOrder: number
}
