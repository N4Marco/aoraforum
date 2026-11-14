import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Avatar from '@/shared/ui/Avatar'
import RelativeTime from '@/shared/ui/RelativeTime'
import SeverityBadge from '@/features/moderation/components/SeverityBadge'

export default function ReviewQueueCard({
  author,
  avatarUrl,
  subtitle,
  label,
  title,
  category,
  date,
  blue = false,
  onPress,
  severity
}: {
  author: string
  avatarUrl?: string | null
  subtitle: string
  label: string
  title: string
  category: string
  date?: string | null
  blue?: boolean
  onPress: () => void
  severity?: string
}) {
  return (
    <Pressable
      accessibilityRole='button'
      onPress={onPress}
      className='mb-4 rounded-2xl border border-black-200 bg-black-100 p-4'
    >
      <View className='mb-3 flex-row items-center gap-3'>
        <Avatar src={avatarUrl} name={author} size={36} />
        <View className='min-w-0 flex-1'>
          <Text numberOfLines={1} className='font-psemibold text-sm text-white'>
            {author}
          </Text>
          <Text numberOfLines={2} className='mt-1 text-xs text-gray-100'>
            {subtitle}
          </Text>
          {severity ? (
            <View className='mt-2'>
              <SeverityBadge value={severity} />
            </View>
          ) : null}
        </View>
        <View
          className={`rounded-lg px-2 py-1 ${blue ? 'bg-blue-500/15' : 'bg-secondary/10'}`}
        >
          <Text
            className={`font-pmedium text-xs ${blue ? 'text-blue-300' : 'text-secondary'}`}
          >
            {label}
          </Text>
        </View>
      </View>
      <Text
        numberOfLines={2}
        className='font-psemibold text-base leading-6 text-white'
      >
        {title}
      </Text>
      <View className='mt-3 flex-row items-center gap-2'>
        <Ionicons name='folder-outline' size={14} color='#CDCDE0' />
        <Text numberOfLines={1} className='flex-1 text-xs text-gray-100'>
          {category}
        </Text>
      </View>
      <View className='mt-4 flex-row items-center gap-2 border-t border-black-200 pt-3'>
        <Ionicons name='time-outline' size={14} color='#74748A' />
        <Text className='flex-1 text-xs text-gray-100'>
          {date ? <RelativeTime date={date} /> : 'Chưa có thời gian gửi'}
        </Text>
        <Ionicons name='chevron-forward' size={17} color='#FF9C01' />
      </View>
    </Pressable>
  )
}
