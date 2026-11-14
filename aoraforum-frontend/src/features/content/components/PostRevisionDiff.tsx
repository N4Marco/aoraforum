import { Text, View } from 'react-native'

import type { PostRevisionResponse } from '@/features/content/dto/PostRevisionResponse'
import { diffPostBlocks } from '@/features/content/lib/post'
import PostBodyView from '@/features/content/components/PostBodyView'

const diffClasses = {
  same: 'border-black-200',
  added: 'border-green-400/40 bg-green-400/10',
  removed: 'border-red-400/40 bg-red-400/10'
}

export default function PostRevisionDiff({
  before,
  after
}: {
  before: PostRevisionResponse | null
  after: PostRevisionResponse
}) {
  const media = Object.fromEntries(
    [...(before?.media ?? []), ...after.media].map((item) => [item.id, item])
  )

  return (
    <View className='mt-5 gap-3'>
      <Text className='font-psemibold text-lg text-white'>
        Đối chiếu với bản công khai
      </Text>
      <Text className='text-xs leading-5 text-gray-100'>
        Đỏ: nội dung bị bỏ. Xanh: nội dung được thêm.
      </Text>
      {before?.title !== after.title ? (
        <View className='gap-2'>
          {before ? (
            <Text className='text-red-300'>− {before.title}</Text>
          ) : null}
          <Text className='text-green-300'>+ {after.title}</Text>
        </View>
      ) : null}
      {before && before.categoryId !== after.categoryId ? (
        <Text className='text-secondary'>Chuyên mục đã thay đổi.</Text>
      ) : null}
      {before &&
      JSON.stringify(before.tagIds) !== JSON.stringify(after.tagIds) ? (
        <Text className='text-secondary'>Danh sách thẻ đã thay đổi.</Text>
      ) : null}
      {before && before.spoiler !== after.spoiler ? (
        <Text className='text-secondary'>Cờ spoiler đã thay đổi.</Text>
      ) : null}
      {diffPostBlocks(before?.body.blocks ?? [], after.body.blocks).map(
        (entry, index) => (
          <View
            key={index}
            className={`rounded-xl border p-3 ${diffClasses[entry.kind]}`}
          >
            {entry.kind !== 'same' ? (
              <Text
                className={`mb-2 text-xs ${entry.kind === 'added' ? 'text-green-300' : 'text-red-300'}`}
              >
                {entry.kind === 'added' ? 'Thêm' : 'Bỏ'}
              </Text>
            ) : null}
            <PostBodyView blocks={[entry.block]} media={media} />
          </View>
        )
      )}
    </View>
  )
}
