import type { ComponentProps, ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'

import {
  moderationActions,
  moderationStatuses,
  reportReasons
} from '@/features/moderation/constants/moderation'
import type { ModerationHistoryItem } from '@/features/moderation/hooks/useModerationHistory'
import ModerationPostLink from '@/features/moderation/components/ModerationPostLink'
import ModerationDeadlines from '@/features/moderation/components/ModerationDeadlines'

function StatusLabel({ text, color }: { text: string; color: string }) {
  return (
    <View
      className='self-start rounded-md px-2.5 py-1'
      style={{ backgroundColor: color }}
    >
      <Text className='font-psemibold text-xs text-white'>{text}</Text>
    </View>
  )
}

function HistoryCard({
  icon,
  title,
  date,
  children
}: {
  icon: ComponentProps<typeof Ionicons>['name']
  title: string
  date: string
  children: ReactNode
}) {
  return (
    <View className='mb-4 gap-3 rounded-2xl border border-black-200 bg-black-100 p-4'>
      <View className='flex-row items-start gap-3'>
        <View className='h-10 w-10 items-center justify-center rounded-xl bg-primary'>
          <Ionicons name={icon} size={21} color='#FF9C01' />
        </View>
        <View className='min-w-0 flex-1'>
          <Text className='font-psemibold text-sm leading-5 text-white'>
            {title}
          </Text>
          <Text className='mt-1 text-xs text-gray-100'>
            {new Date(date).toLocaleString('vi-VN')}
          </Text>
        </View>
      </View>
      {children}
    </View>
  )
}

export default function ModerationHistoryCard({
  item
}: {
  item: ModerationHistoryItem
}) {
  const router = useRouter()

  if ('type' in item) {
    return (
      <HistoryCard
        icon='shield-checkmark-outline'
        title={moderationActions[item.type] ?? item.type}
        date={item.decidedAt}
      >
        {item.reversedAt ? (
          <StatusLabel text='Đã hoàn tác' color='#475569' />
        ) : null}
        <ModerationPostLink post={item.post} />
        <ModerationDeadlines action={item} />
        <Text numberOfLines={3} className='text-sm leading-6 text-gray-100'>
          Lý do: {item.reason}
        </Text>
        <Text className='text-xs text-gray-100'>
          Người xử lý: {item.actorName}
        </Text>
        <Pressable
          accessibilityRole='button'
          onPress={() =>
            router.push({
              pathname: '/appeal-compose',
              params: { id: item.id }
            })
          }
          className='min-h-10 flex-row items-center gap-2 border-t border-black-200 pt-3'
        >
          <Text className='flex-1 font-pmedium text-xs text-secondary'>
            {item.canAppeal
              ? 'Chi tiết & Khiếu nại / Giải trình'
              : 'Xem quyết định'}
          </Text>
          <Ionicons name='chevron-forward' size={17} color='#FF9C01' />
        </Pressable>
      </HistoryCard>
    )
  }

  if ('action' in item) {
    const pending = item.status === 'PENDING'
    return (
      <HistoryCard
        icon='chatbox-ellipses-outline'
        title='Khiếu nại quyết định'
        date={item.submittedAt}
      >
        <StatusLabel
          text={moderationStatuses[item.status] ?? item.status}
          color={
            pending
              ? '#2563EB'
              : item.status === 'ACCEPTED'
                ? '#15803D'
                : '#B91C1C'
          }
        />
        <ModerationPostLink post={item.action.post} />
        <Text className='font-pmedium text-xs text-white'>
          Quyết định gốc:{' '}
          {moderationActions[item.action.type] ?? item.action.type}
        </Text>
        <Text numberOfLines={3} className='text-sm leading-6 text-gray-100'>
          Giải trình: {item.reason}
        </Text>
        {item.resolution ? (
          <Text numberOfLines={2} className='text-sm leading-6 text-gray-100'>
            Kết quả: {item.resolution}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole='button'
          onPress={() =>
            router.push({
              pathname: '/moderation-appeal',
              params: { id: item.id }
            })
          }
          className='min-h-10 flex-row items-center gap-2 border-t border-black-200 pt-3'
        >
          <Text className='flex-1 font-pmedium text-xs text-secondary'>
            Xem chi tiết khiếu nại
          </Text>
          <Ionicons name='chevron-forward' size={17} color='#FF9C01' />
        </Pressable>
      </HistoryCard>
    )
  }

  const pending = ['SUBMITTED', 'GROUPED'].includes(item.status)
  const decision = item.resolution
  const color = pending
    ? '#2563EB'
    : decision?.reversed
      ? '#475569'
      : item.status === 'REJECTED'
        ? '#15803D'
        : '#C2410C'
  const result = decision?.reversed
    ? 'Đã hoàn tác quyết định'
    : decision
      ? (moderationActions[decision.type] ?? decision.type)
      : (moderationStatuses[item.status] ?? item.status)
  return (
    <HistoryCard
      icon='flag-outline'
      title='Báo cáo đã gửi'
      date={item.submittedAt}
    >
      <StatusLabel
        text={pending ? 'Chờ xử lý' : 'Đã xử lý · ' + result}
        color={color}
      />
      <ModerationPostLink post={item.post} />
      <Text className='text-sm leading-6 text-white'>
        {item.reasons
          .map((reason) => reportReasons[reason] ?? reason)
          .join(', ')}
      </Text>
      {item.details ? (
        <Text numberOfLines={3} className='text-sm leading-6 text-gray-100'>
          {item.details}
        </Text>
      ) : null}
      {decision ? (
        <View className='gap-2 border-t border-black-200 pt-3'>
          <Text numberOfLines={3} className='text-sm leading-6 text-gray-100'>
            Kết quả: {decision.reason}
          </Text>
          <Text className='text-xs text-gray-100'>
            {decision.actorName} ·{' '}
            {new Date(decision.decidedAt).toLocaleString('vi-VN')}
          </Text>
        </View>
      ) : null}
    </HistoryCard>
  )
}
