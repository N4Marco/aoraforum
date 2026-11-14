import type { TaxonomyStatus } from '@/features/taxonomy/enums/TaxonomyStatus'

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
