import useTagEditor from '@/hooks/taxonomy/useTagEditor'
import type { Tag, TagGroup } from '@/types/taxonomy'
import ConfirmationModal from '@/components/ConfirmationModal'

import StatusField from './StatusField'
import TaxonomyField from './TaxonomyField'
import TaxonomyModal from './TaxonomyModal'
import CategoryChoice from './CategoryChoice'

export default function TagEditor({
  tag,
  groupId,
  groups,
  onClose,
  onSaved
}: {
  tag: Tag | null
  groupId: string
  groups: TagGroup[]
  onClose: () => void
  onSaved: (tag: Tag) => void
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
