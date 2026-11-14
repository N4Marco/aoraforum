import { Pressable, Text } from 'react-native'

import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import useTagGroupEditor from '@/features/taxonomy/hooks/useTagGroupEditor'
import type { TagGroupResponse } from '@/features/taxonomy/dto/TagGroupResponse'

import StatusField from '@/features/taxonomy/components/StatusField'
import TaxonomyField from '@/features/taxonomy/components/TaxonomyField'
import TaxonomyModal from '@/features/taxonomy/components/TaxonomyModal'

export default function TagGroupEditor(props: {
  group: TagGroupResponse | null
  groups: TagGroupResponse[]
  onClose: () => void
  onSaved: () => void
  onDeleted: () => void
}) {
  const { form, busy, error, change, close, save, remove, confirmationProps } =
    useTagGroupEditor(props)

  return (
    <TaxonomyModal
      title={props.group ? 'Sửa nhóm thẻ' : 'Tạo nhóm thẻ'}
      busy={busy}
      error={error}
      onClose={close}
      onSubmit={() => void save()}
    >
      <TaxonomyField
        label='Tên nhóm thẻ *'
        value={form.name}
        maxLength={100}
        editable={!busy}
        onChangeText={(name) => change({ name })}
      />
      <StatusField
        value={form.status}
        disabled={busy}
        onChange={(status) => change({ status })}
      />
      <Text className='mb-5 text-xs leading-5 text-gray-100'>
        Lưu trữ nhóm sẽ khóa tương tác công khai của các thẻ trong nhóm.
      </Text>
      {props.group ? (
        <Pressable
          accessibilityRole='button'
          disabled={busy}
          onPress={remove}
          className='mb-5 min-h-12 items-center justify-center rounded-xl border border-red-400/40'
        >
          <Text className='font-pmedium text-red-300'>Xóa nhóm thẻ</Text>
        </Pressable>
      ) : null}
      <ConfirmationModal {...confirmationProps} />
    </TaxonomyModal>
  )
}
