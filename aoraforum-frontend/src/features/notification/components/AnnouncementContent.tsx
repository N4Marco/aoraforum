import { Text, View } from 'react-native'
import type { AnnouncementResponse } from '@/features/notification/dto/AnnouncementResponse'
import {
  announcementColors,
  announcementKinds,
  announcementStatuses
} from '@/features/notification/constants/announcement'
import DeadlineText from '@/shared/ui/DeadlineText'
import RelativeTime from '@/shared/ui/RelativeTime'
import useCountdown from '@/shared/hooks/useCountdown'

export default function AnnouncementContent({
  item
}: {
  item: AnnouncementResponse
}) {
  const start = useCountdown(item.startsAt)
  return (
    <View className='gap-4'>
      <View className='flex-row items-center justify-between gap-3'>
        <Text className='text-xs text-gray-100'>
          {announcementKinds[item.kind]}
        </Text>
        <View
          className='rounded-md px-2 py-1'
          style={{ backgroundColor: announcementColors[item.status] }}
        >
          <Text className='text-xs text-white'>
            {announcementStatuses[item.status]}
          </Text>
        </View>
      </View>
      <Text className='text-xs text-gray-100'>
        {item.authorName} ·{' '}
        <RelativeTime date={item.publishedAt ?? item.createdAt} />
      </Text>
      <View className='gap-3 rounded-2xl border border-black-200 bg-black-100 p-4'>
        <Text className='font-psemibold text-lg leading-7 text-white'>
          {item.title}
        </Text>
        <Text selectable className='text-sm leading-6 text-white'>
          {item.body}
        </Text>
      </View>
      {item.status === 'CANCELED' ? (
        <Text className='text-sm leading-6 text-red-300'>
          Đã hủy: {item.cancelReason}
        </Text>
      ) : item.kind === 'MAINTENANCE' ? (
        <View className='gap-3 rounded-xl border border-blue-400/40 bg-blue-500/10 p-4'>
          <Text className='font-psemibold text-sm text-blue-200'>
            Thời gian bảo trì dự kiến
          </Text>
          {start.expired ? (
            <Text className='text-sm text-gray-100'>
              Bắt đầu: {new Date(item.startsAt!).toLocaleString('vi-VN')}
            </Text>
          ) : (
            <DeadlineText expiresAt={item.startsAt} label='Bắt đầu' />
          )}
          <DeadlineText
            expiresAt={item.endsAt}
            label='Kết thúc'
            expiredLabel='Đã hết thời gian dự kiến'
          />
          <Text className='text-xs leading-5 text-gray-100'>
            Đây là lịch thông báo. Bạn vẫn có thể sử dụng ứng dụng bình thường.
          </Text>
        </View>
      ) : null}
      {item.status === 'SCHEDULED' ? (
        <DeadlineText
          expiresAt={item.publishAt}
          label='Gửi thông báo'
          expiredLabel='Đang chờ gửi'
        />
      ) : null}
    </View>
  )
}
