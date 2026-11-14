import type { CategoryResponse } from '@/features/taxonomy/dto/CategoryResponse'
import type { TagGroupResponse } from '@/features/taxonomy/dto/TagGroupResponse'

export function toSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120)
    .replace(/-$/, '')
}

export function sortTaxonomy<T extends CategoryResponse | TagGroupResponse>(
  items: T[]
): T[] {
  return [...items].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
  )
}

export function nextCategoryOrder(
  categories: CategoryResponse[],
  parentId: string | null
): number {
  return (
    Math.max(
      -1,
      ...categories
        .filter((item) => item.parentId === parentId)
        .map((item) => item.sortOrder)
    ) + 1
  )
}

export function categoryOptions(
  categories: CategoryResponse[],
  excludedId?: string
): CategoryResponse[] {
  const byId = new Map(categories.map((item) => [item.id, item]))
  return sortTaxonomy(categories).filter((item) => {
    const visited = new Set<string>()
    let current: CategoryResponse | undefined = item
    while (current) {
      if (current.id === excludedId || visited.has(current.id)) return false
      visited.add(current.id)
      current = current.parentId ? byId.get(current.parentId) : undefined
    }
    return true
  })
}

export interface CategoryRow {
  category: CategoryResponse
  depth: number
  branches: boolean[]
  isLast: boolean
}

export function categoryRows(categories: CategoryResponse[]): CategoryRow[] {
  const rows: CategoryRow[] = []
  const visited = new Set<string>()
  const children = new Map<string | null, CategoryResponse[]>()
  for (const category of sortTaxonomy(categories)) {
    const siblings = children.get(category.parentId) ?? []
    siblings.push(category)
    children.set(category.parentId, siblings)
  }
  const visit = (
    category: CategoryResponse,
    depth: number,
    branches: boolean[],
    isLast: boolean
  ) => {
    if (visited.has(category.id)) return
    visited.add(category.id)
    rows.push({ category, depth, branches, isLast })
    const descendants = children.get(category.id) ?? []
    descendants.forEach((child, index) =>
      visit(
        child,
        depth + 1,
        depth === 0 ? [] : [...branches, !isLast],
        index === descendants.length - 1
      )
    )
  }
  const roots = children.get(null) ?? []
  roots.forEach((category, index) =>
    visit(category, 0, [], index === roots.length - 1)
  )
  sortTaxonomy(categories).forEach((category) => visit(category, 0, [], true))
  return rows
}
