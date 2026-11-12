import { useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import PostList from '@/components/content/PostList'
import HomeHeader from '@/components/home/HomeHeader'
import HomeFilters from '@/components/home/HomeFilters'
import type { HomeFilterValue } from '@/components/home/HomeFilters'
import HomeEmptyState from '@/components/home/HomeEmptyState'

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
