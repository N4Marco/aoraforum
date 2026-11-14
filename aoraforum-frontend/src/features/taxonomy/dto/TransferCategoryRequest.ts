export interface TransferCategoryRequest {
  movePosts: boolean
  targetCategoryId?: string | null
  moveChildren: boolean
  childrenParentId?: string | null
}
