import { Switch, Text, View } from 'react-native'

import useTransferCategory from '@/features/taxonomy/hooks/useTransferCategory'
import type { CategoryResponse } from '@/features/taxonomy/dto/CategoryResponse'
import type { TransferCategoryResponse } from '@/features/taxonomy/dto/TransferCategoryResponse'
import { categoryOptions } from '@/features/taxonomy/lib/taxonomy'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import useConfirmation from '@/shared/hooks/useConfirmation'

import CategoryChoice from '@/features/taxonomy/components/CategoryChoice'
import TaxonomyModal from '@/features/taxonomy/components/TaxonomyModal'

export default function TransferCategoryDialog({
  category,
  categories,
  onClose,
  onTransferred
}: {
  category: CategoryResponse
  categories: CategoryResponse[]
  onClose: () => void
  onTransferred: (result: TransferCategoryResponse) => void
}) {
  const { form, change, busy, error, transfer } = useTransferCategory(
    category,
    onTransferred
  )
  const { requestConfirmation, confirmationProps } = useConfirmation()

  return (
    <TaxonomyModal
      title='Chuyển dữ liệu chuyên mục'
      busy={busy}
      error={error}
      submitLabel='Chuyển'
      onClose={onClose}
      onSubmit={() =>
        requestConfirmation({
          title: 'Chuyển dữ liệu?',
          message: `Chuyển dữ liệu đã chọn khỏi “${category.name}”? Chuyên mục nguồn vẫn được giữ lại.`,
          confirmLabel: 'Chuyển',
          onConfirm: transfer
        })
      }
    >
      <Text className='mb-5 leading-6 text-gray-100'>
        Chuyển dữ liệu từ “{category.name}”. Chuyên mục nguồn vẫn được giữ lại.
      </Text>
      <View className='mb-3 flex-row items-center justify-between'>
        <Text className='font-pmedium text-white'>Chuyển bài viết</Text>
        <Switch
          accessibilityLabel='Chuyển bài viết'
          value={form.movePosts}
          disabled={busy}
          onValueChange={(movePosts) => change({ movePosts })}
          trackColor={{ false: '#74748A', true: '#FF9C01' }}
        />
      </View>
      {form.movePosts ? (
        <CategoryChoice
          label='Chuyên mục nhận bài'
          value={form.targetCategoryId}
          emptyLabel='Không có bài viết để chuyển'
          options={categoryOptions(categories).filter(
            (item) => item.id !== category.id
          )}
          disabled={busy}
          onChange={(targetCategoryId) => change({ targetCategoryId })}
        />
      ) : null}
      <View className='mb-3 flex-row items-center justify-between'>
        <Text className='font-pmedium text-white'>Chuyển chuyên mục con</Text>
        <Switch
          accessibilityLabel='Chuyển chuyên mục con'
          value={form.moveChildren}
          disabled={busy}
          onValueChange={(moveChildren) => change({ moveChildren })}
          trackColor={{ false: '#74748A', true: '#FF9C01' }}
        />
      </View>
      {form.moveChildren ? (
        <CategoryChoice
          label='Cha mới của chuyên mục con'
          value={form.childrenParentId}
          emptyLabel='Chuyển lên cấp gốc'
          options={categoryOptions(categories, category.id)}
          disabled={busy}
          onChange={(childrenParentId) => change({ childrenParentId })}
        />
      ) : null}
      <ConfirmationModal {...confirmationProps} />
    </TaxonomyModal>
  )
}
