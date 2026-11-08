import useTagEditor from '@/hooks/taxonomy/useTagEditor'
import type { Tag } from '@/types/taxonomy'
import ConfirmationModal from '@/components/ConfirmationModal'

import StatusField from './StatusField'
import TaxonomyField from './TaxonomyField'
import TaxonomyModal from './TaxonomyModal'

export default function TagEditor({
  tag,
  tags,
  onClose,
  onSaved
}: {
  tag: Tag | null
  tags: Tag[]
  onClose: () => void
  onSaved: (tag: Tag) => void
}) {
  const { form, busy, error, change, close, save, confirmationProps } =
    useTagEditor({ tag, tags, onClose, onSaved })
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
      <ConfirmationModal {...confirmationProps} />
    </TaxonomyModal>
  )
}
