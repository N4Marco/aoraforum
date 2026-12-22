import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import BlankPage from '@/shared/ui/BlankPage'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import CategoryEditor from '@/features/taxonomy/components/CategoryEditor'
import TransferCategoryDialog from '@/features/taxonomy/components/TransferCategoryDialog'
import TagEditor from '@/features/taxonomy/components/TagEditor'
import TagGroupCard from '@/features/taxonomy/components/TagGroupCard'
import TagGroupEditor from '@/features/taxonomy/components/TagGroupEditor'
import TaxonomyListItem from '@/features/taxonomy/components/TaxonomyListItem'
import TaxonomyToolbar from '@/features/taxonomy/components/TaxonomyToolbar'
import useTagGroups from '@/features/taxonomy/hooks/useTagGroups'
import useTaxonomy from '@/features/taxonomy/hooks/useTaxonomy'

export default function TaxonomyScreen() {
  const taxonomy = useTaxonomy()
  const groups = useTagGroups(
    taxonomy.isAdmin,
    taxonomy.search,
    taxonomy.includeArchived
  )
  const tagTab = taxonomy.tab === 'tags'
  const loading = tagTab ? groups.loading : taxonomy.loading
  const loaded = tagTab ? groups.loaded : taxonomy.loaded
  const error = tagTab ? groups.error : taxonomy.error
  const load = tagTab ? groups.load : taxonomy.load
  const selecting = groups.selection !== null
  const busy = taxonomy.disabled || groups.loading || groups.busy
  const modalOpen = taxonomy.modalOpen || groups.modalOpen

  if (!taxonomy.isAdmin) {
    return (
      <BlankPage
        title='Quản lý chuyên mục và thẻ'
        description='Chỉ Admin được sử dụng chức năng này.'
      />
    )
  }
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View className='flex-row items-center px-4 py-3'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={selecting ? 'Về Chuyên mục và thẻ' : 'Quay lại'}
          disabled={groups.busy || taxonomy.confirmationProps.busy}
          onPress={() =>
            selecting ? groups.cancelSelection() : taxonomy.router.back()
          }
          className='h-12 w-12 items-center justify-center'
        >
          <Ionicons name='arrow-back' size={25} color='white' />
        </Pressable>
        <Text
          accessibilityRole='header'
          className='ml-2 flex-1 font-psemibold text-lg text-white'
        >
          Chuyên mục và thẻ
        </Text>
      </View>
      <TaxonomyToolbar
        tab={taxonomy.tab}
        search={taxonomy.search}
        includeArchived={taxonomy.includeArchived}
        categoryCount={taxonomy.categories.length}
        tagCount={groups.tags.length}
        disabled={busy || selecting || modalOpen}
        loaded={loaded}
        onTabChange={(tab) => {
          taxonomy.setTab(tab)
          taxonomy.setSearch('')
        }}
        onSearchChange={taxonomy.setSearch}
        onArchivedChange={taxonomy.setIncludeArchived}
        onCreate={() =>
          tagTab
            ? groups.setGroupEditor({ group: null })
            : taxonomy.setCategoryEditor({ category: null })
        }
      />
      <RefreshScrollView
        onRefresh={load}
        refreshDisabled={busy || selecting || modalOpen}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32 }}
      >
        {loading ? (
          <ActivityIndicator className='my-4' color='#FF9C01' />
        ) : null}
        {error ? (
          <View className='mb-4 rounded-2xl border border-red-400/30 p-4'>
            <Text accessibilityRole='alert' className='leading-6 text-red-300'>
              {error}
            </Text>
            <Pressable
              accessibilityRole='button'
              disabled={busy || selecting}
              onPress={() => void load()}
              className='mt-2 py-2'
            >
              <Text className='font-pmedium text-secondary'>Thử lại</Text>
            </Pressable>
          </View>
        ) : null}
        {!loading &&
        loaded &&
        !(tagTab ? groups.visibleGroups.length : taxonomy.rows.length) ? (
          <Text className='py-10 text-center leading-6 text-gray-100'>
            {taxonomy.search.trim() || !taxonomy.includeArchived
              ? 'Không có kết quả phù hợp.'
              : 'Chưa có dữ liệu. Bấm nút tạo ở trên để bắt đầu.'}
          </Text>
        ) : null}
        {tagTab
          ? groups.visibleGroups.map(({ group, tags }) => {
              const index = groups.groups.findIndex(
                (item) => item.id === group.id
              )
              return (
                <TagGroupCard
                  key={group.id}
                  group={group}
                  tags={tags}
                  selection={groups.selection}
                  disabled={busy}
                  showOrder={groups.groups.length > 1}
                  canMoveUp={index > 0}
                  canMoveDown={index < groups.groups.length - 1}
                  onEditGroup={() => groups.setGroupEditor({ group })}
                  onCreateTag={() =>
                    groups.setTagEditor({ tag: null, groupId: group.id })
                  }
                  onToggleSelection={(action) => {
                    if (!groups.selection) {
                      taxonomy.setSearch('')
                      taxonomy.setIncludeArchived(true)
                    }
                    groups.toggleSelection(group, action)
                  }}
                  onSelectTag={groups.selectTag}
                  onReorder={(direction) => groups.reorder(group, direction)}
                />
              )
            })
          : taxonomy.rows.map(({ category, depth, branches, isLast }) => (
              <TaxonomyListItem
                key={category.id}
                item={category}
                depth={depth}
                branches={branches}
                isLast={isLast}
                disabled={busy || selecting}
                deleting={taxonomy.deletingId === category.id}
                {...taxonomy.orderActions(category)}
                onEdit={() => taxonomy.setCategoryEditor({ category })}
                onDelete={() => taxonomy.deleteItem(category)}
                onTransfer={() => taxonomy.setTransferCategory(category)}
                onReorder={(direction) => taxonomy.reorder(category, direction)}
              />
            ))}
      </RefreshScrollView>
      {taxonomy.categoryEditor ? (
        <CategoryEditor
          category={taxonomy.categoryEditor.category}
          categories={taxonomy.categories}
          onClose={() => taxonomy.setCategoryEditor(null)}
          onSaved={taxonomy.categorySaved}
        />
      ) : null}
      {taxonomy.transferCategory ? (
        <TransferCategoryDialog
          category={taxonomy.transferCategory}
          categories={taxonomy.categories}
          onClose={() => taxonomy.setTransferCategory(null)}
          onTransferred={taxonomy.categoryTransferred}
        />
      ) : null}
      {groups.groupEditor ? (
        <TagGroupEditor
          group={groups.groupEditor.group}
          groups={groups.groups}
          onClose={() => groups.setGroupEditor(null)}
          onSaved={groups.groupSaved}
          onDeleted={groups.groupDeleted}
        />
      ) : null}
      {groups.tagEditor ? (
        <TagEditor
          tag={groups.tagEditor.tag}
          groupId={groups.tagEditor.groupId}
          groups={groups.groups}
          onClose={() => groups.setTagEditor(null)}
          onSaved={groups.tagSaved}
        />
      ) : null}
      <ConfirmationModal {...taxonomy.confirmationProps} />
      <ConfirmationModal {...groups.confirmationProps} />
    </SafeAreaView>
  )
}
