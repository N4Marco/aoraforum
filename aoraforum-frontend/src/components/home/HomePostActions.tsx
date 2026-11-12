import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export default function HomePostActions({ onShare }: { onShare?: () => void }) {
  return (
    <View className='mt-4 flex-row items-center gap-4'>
      <View className='flex-row items-center gap-1 rounded-full bg-black-100'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Upvote'
          accessibilityState={{ disabled: true }}
          disabled
          className='h-10 w-11 items-center justify-center opacity-40'
        >
          <Ionicons name='arrow-up-outline' size={21} color='#CDCDE0' />
        </Pressable>
        <View className='h-4 w-px bg-black-200' />
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Downvote'
          accessibilityState={{ disabled: true }}
          disabled
          className='h-10 w-11 items-center justify-center opacity-40'
        >
          <Ionicons name='arrow-down-outline' size={21} color='#CDCDE0' />
        </Pressable>
      </View>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel='Bình luận'
        accessibilityState={{ disabled: true }}
        disabled
        className='min-h-10 flex-row items-center gap-2 opacity-40'
      >
        <Ionicons name='chatbubble-outline' size={19} color='#CDCDE0' />
        <Text className='text-xs text-gray-100'>Bình luận</Text>
      </Pressable>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel='Chia sẻ bài viết'
        accessibilityState={{ disabled: !onShare }}
        disabled={!onShare}
        onPress={onShare}
        className={`ml-auto h-10 w-10 items-center justify-center ${onShare ? '' : 'opacity-40'}`}
      >
        <Ionicons name='share-social-outline' size={20} color='#CDCDE0' />
      </Pressable>
    </View>
  )
}
