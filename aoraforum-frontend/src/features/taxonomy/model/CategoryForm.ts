import type { CategoryRequest } from '@/features/taxonomy/dto/CategoryRequest'

export type CategoryForm = Omit<CategoryRequest, 'description' | 'parentId'> & {
  description: string
  parentId: string | null
}
