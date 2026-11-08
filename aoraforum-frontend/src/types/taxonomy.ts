export type TaxonomyStatus = 'ACTIVE' | 'ARCHIVED'
export type SortDirection = 'UP' | 'DOWN'

export interface Category {
  id: string
  parentId: string | null
  name: string
  slug: string
  description: string | null
  status: TaxonomyStatus
  sortOrder: number
  interactive: boolean
}

export interface Tag {
  id: string
  name: string
  slug: string
  status: TaxonomyStatus
  sortOrder: number
  interactive: boolean
}

export type CategoryRequest = Omit<Category, 'id' | 'interactive'>
export type TagRequest = Omit<Tag, 'id' | 'interactive'>

export interface TransferCategoryRequest {
  movePosts: boolean
  targetCategoryId: string | null
  moveChildren: boolean
  childrenParentId: string | null
}

export interface TransferCategoryResponse {
  postsMoved: number
  categoriesMoved: number
}
