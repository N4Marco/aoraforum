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
  groupId: string
  createdAt: string
  interactive: boolean
}

export interface TagGroup {
  id: string
  name: string
  status: TaxonomyStatus
  sortOrder: number
  interactive: boolean
}

export interface TagSelection {
  groupId: string
  action: 'edit' | 'delete'
}

export type CategoryRequest = Omit<Category, 'id' | 'interactive'>
export type TagRequest = Omit<Tag, 'id' | 'interactive' | 'createdAt'>
export type TagGroupRequest = Omit<TagGroup, 'id' | 'interactive'>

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
