import useTagEditor from '@/features/taxonomy/hooks/useTagEditor'
import type { TagResponse } from '@/features/taxonomy/dto/TagResponse'
import type { TagGroupResponse } from '@/features/taxonomy/dto/TagGroupResponse'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'

import StatusField from '@/features/taxonomy/components/StatusField'
import TaxonomyField from '@/features/taxonomy/components/TaxonomyField'
import TaxonomyModal from '@/features/taxonomy/components/TaxonomyModal'
import CategoryChoice from '@/features/taxonomy/components/CategoryChoice'

export default function TagEditor({
  tag,
  groupId,
  groups,
  onClose,
  onSaved
}: {
  tag: TagResponse | null
  groupId: string
  groups: TagGroupResponse[]
  onClose: () => void
  onSaved: (tag: TagResponse) => void
}) {
  const { form, busy, error, change, close, save, confirmationProps } =
    useTagEditor({ tag, groupId, onClose, onSaved })

  return (
    <TaxonomyModal
      title={tag ? 'Sửa thẻ' : 'Tạo thẻ'}
      busy={busy}
      error={error}
      onClose={close}
      onSubmit={() => void save()}
    >
      <TaxonomyField
        label='Tên thẻ *'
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
      <StatusField
        value={form.status}
        disabled={busy}
        onChange={(status) => change({ status })}
      />
      <CategoryChoice
        label='Nhóm thẻ'
        value={form.groupId}
        options={groups}
        emptyLabel='Chọn nhóm thẻ'
        disabled={busy}
        onChange={(id) => {
          if (id) change({ groupId: id })
        }}
      />
      <ConfirmationModal {...confirmationProps} />
    </TaxonomyModal>
  )
}
