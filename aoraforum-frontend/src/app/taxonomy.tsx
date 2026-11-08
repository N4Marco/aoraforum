import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import BlankPage from '@/components/BlankPage'
import ConfirmationModal from '@/components/ConfirmationModal'
import RefreshScrollView from '@/components/RefreshScrollView'
import CategoryEditor from '@/components/taxonomy/CategoryEditor'
import TransferCategoryDialog from '@/components/taxonomy/TransferCategoryDialog'
import TagEditor from '@/components/taxonomy/TagEditor'
import TaxonomyListItem from '@/components/taxonomy/TaxonomyListItem'
import TaxonomyToolbar from '@/components/taxonomy/TaxonomyToolbar'
import useTaxonomy from '@/hooks/taxonomy/useTaxonomy'

export default function TaxonomyScreen() {
  const {
    router,
    isAdmin,
    categories,
    tags,
    tab,
    setTab,
    search,
    setSearch,
    includeArchived,
    setIncludeArchived,
    loading,
    loaded,
    error,
    categoryEditor,
    setCategoryEditor,
    tagEditor,
    setTagEditor,
    transferCategory,
    setTransferCategory,
    deletingId,
    load,
    rows,
    filteredTags,
    modalOpen,
    disabled,
    categorySaved,
    tagSaved,
    categoryTransferred,
    editItem,
    deleteItem,
    reorder,
    confirmationProps,
    orderActions
  } = useTaxonomy()
  if (!isAdmin) {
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
          accessibilityLabel='Quay lại'
          onPress={() => router.back()}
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
        tab={tab}
        search={search}
        includeArchived={includeArchived}
        categoryCount={categories.length}
        tagCount={tags.length}
        disabled={disabled}
        loaded={loaded}
        onTabChange={(value) => {
          setTab(value)
          setSearch('')
        }}
        onSearchChange={setSearch}
        onArchivedChange={setIncludeArchived}
        onCreate={() =>
          tab === 'categories'
            ? setCategoryEditor({
                category: null
              })
            : setTagEditor({
                tag: null
              })
        }
      />
      <RefreshScrollView
        onRefresh={load}
        refreshDisabled={disabled || modalOpen}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: 32
        }}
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
              disabled={disabled}
              onPress={() => void load()}
              className='mt-2 py-2'
            >
              <Text className='font-pmedium text-secondary'>Thử lại</Text>
            </Pressable>
          </View>
        ) : null}
        {!loading &&
        loaded &&
        !(tab === 'categories' ? rows.length : filteredTags.length) ? (
          <Text className='py-10 text-center leading-6 text-gray-100'>
            {search || !includeArchived
              ? 'Không có kết quả phù hợp.'
              : 'Chưa có dữ liệu. Bấm nút tạo ở trên để bắt đầu.'}
          </Text>
        ) : null}
        {(tab === 'categories'
          ? rows.map(({ category, depth, branches, isLast }) => ({
              item: category,
              depth,
              branches,
              isLast
            }))
          : filteredTags.map((tag) => ({
              item: tag,
              depth: 0,
              branches: [],
              isLast: true
            }))
        ).map(({ item, depth, branches, isLast }) => (
          <TaxonomyListItem
            key={item.id}
            item={item}
            depth={depth}
            branches={branches}
            isLast={isLast}
            disabled={disabled}
            deleting={deletingId === item.id}
            {...orderActions(item)}
            onEdit={() => editItem(item)}
            onDelete={() => deleteItem(item)}
            onTransfer={() => {
              if ('parentId' in item) setTransferCategory(item)
            }}
            onReorder={(direction) => void reorder(item, direction)}
          />
        ))}
      </RefreshScrollView>
      {categoryEditor ? (
        <CategoryEditor
          category={categoryEditor.category}
          categories={categories}
          onClose={() => setCategoryEditor(null)}
          onSaved={categorySaved}
        />
      ) : null}
      {tagEditor ? (
        <TagEditor
          tag={tagEditor.tag}
          tags={tags}
          onClose={() => setTagEditor(null)}
          onSaved={tagSaved}
        />
      ) : null}
      {transferCategory ? (
        <TransferCategoryDialog
          category={transferCategory}
          categories={categories}
          onClose={() => setTransferCategory(null)}
          onTransferred={categoryTransferred}
        />
      ) : null}
      <ConfirmationModal {...confirmationProps} />
    </SafeAreaView>
  )
}
