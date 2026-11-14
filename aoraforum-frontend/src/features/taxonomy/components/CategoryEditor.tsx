import { Text } from 'react-native'

import useCategoryEditor from '@/features/taxonomy/hooks/useCategoryEditor'
import type { CategoryResponse } from '@/features/taxonomy/dto/CategoryResponse'
import { categoryOptions } from '@/features/taxonomy/lib/taxonomy'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'

import CategoryChoice from '@/features/taxonomy/components/CategoryChoice'
import StatusField from '@/features/taxonomy/components/StatusField'
import TaxonomyField from '@/features/taxonomy/components/TaxonomyField'
import TaxonomyModal from '@/features/taxonomy/components/TaxonomyModal'

export default function CategoryEditor({
  category,
  categories,
  onClose,
  onSaved
}: {
  category: CategoryResponse | null
  categories: CategoryResponse[]
  onClose: () => void
  onSaved: (category: CategoryResponse) => void
}) {
  const { form, busy, error, change, close, save, confirmationProps } =
    useCategoryEditor({ category, categories, onClose, onSaved })

  return (
    <TaxonomyModal
      title={category ? 'Sửa chuyên mục' : 'Tạo chuyên mục'}
      busy={busy}
      error={error}
      onClose={close}
      onSubmit={() => void save()}
    >
      <TaxonomyField
        label='Tên chuyên mục *'
        value={form.name}
        maxLength={100}
        editable={!busy}
        onChangeText={(name) => change({ name })}
      />
      <TaxonomyField
        label='Slug *'
        value={form.slug}
        maxLength={120}
        autoCapitalize='none'
        autoCorrect={false}
        editable={!busy}
        onChangeText={(slug) => change({ slug })}
      />
      <TaxonomyField
        label='Mô tả'
        value={form.description ?? ''}
        maxLength={1000}
        multiline
        editable={!busy}
        onChangeText={(description) => change({ description })}
      />
      <CategoryChoice
        label='Chuyên mục cha'
        value={form.parentId}
        emptyLabel='Cấp gốc'
        options={categoryOptions(categories, category?.id)}
        disabled={busy}
        onChange={(parentId) => change({ parentId })}
      />
      <StatusField
        value={form.status}
        disabled={busy}
        onChange={(status) => change({ status })}
      />
      <Text className='mb-5 text-xs leading-5 text-gray-100'>
        Lưu trữ chuyên mục sẽ khóa tương tác công khai của cả nhánh con. Admin
        vẫn có thể chỉnh sửa và sắp xếp.
      </Text>
      <ConfirmationModal {...confirmationProps} />
    </TaxonomyModal>
  )
}
