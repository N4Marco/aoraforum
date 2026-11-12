export type TaxonomyStatus = 'ACTIVE' | 'ARCHIVED'
export type SortDirection = 'UP' | 'DOWN'

export interface TagSelection {
  groupId: string
  action: 'edit' | 'delete'
}
