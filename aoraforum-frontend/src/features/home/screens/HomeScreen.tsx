import { useState } from 'react'
import { useAuthStore } from '@/features/auth/model/authStore'
import PostList from '@/features/content/components/PostList'
import HomeHeader from '@/features/home/components/HomeHeader'
import HomeFilters from '@/features/home/components/HomeFilters'
import type { HomeFilterValue } from '@/features/home/components/HomeFilters'
import HomeEmptyState from '@/features/home/components/HomeEmptyState'

export default function HomeScreen() {
  const actor = useAuthStore((state) => state.user?.id)
  return <HomeFeed key={actor ?? 'guest'} />
}

function HomeFeed() {
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<HomeFilterValue>({
    categoryId: null,
    tagIds: [],
    sort: 'latest',
    timeRange: 'all',
    from: null
  })
  return (
    <PostList
      mode='public'
      search={search}
      categoryId={filters.categoryId}
      tagIds={filters.tagIds}
      sort={filters.sort}
      from={filters.from}
      header={
        <HomeHeader
          onSearch={setSearch}
          filters={<HomeFilters value={filters} onChange={setFilters} />}
        />
      }
      empty={
        <HomeEmptyState
          searching={
            !!search ||
            !!filters.categoryId ||
            filters.tagIds.length > 0 ||
            !!filters.from ||
            filters.sort !== 'latest'
          }
        />
      }
    />
  )
}
