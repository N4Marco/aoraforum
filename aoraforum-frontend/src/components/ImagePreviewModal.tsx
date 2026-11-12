import { useState } from 'react'
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type ImageProps
} from 'react-native'
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView
} from 'react-native-gesture-handler'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Ionicons } from '@expo/vector-icons'

interface ImagePreviewModalProps {
  source: ImageProps['source']
  accessibilityLabel?: string
  onClose: () => void
}

export default function ImagePreviewModal({
  source,
  accessibilityLabel = 'Ảnh',
  onClose
}: ImagePreviewModalProps) {
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const { width, height } = useWindowDimensions()
  const scale = useSharedValue(1)
  const savedScale = useSharedValue(1)
  const x = useSharedValue(0)
  const y = useSharedValue(0)
  const savedX = useSharedValue(0)
  const savedY = useSharedValue(0)
  const pinch = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = Math.max(1, Math.min(4, savedScale.value * event.scale))
    })
    .onEnd(() => {
      savedScale.value = scale.value
      if (scale.value === 1) {
        x.value = withSpring(0)
        y.value = withSpring(0)
        savedX.value = 0
        savedY.value = 0
      }
    })
  const pan = Gesture.Pan()
    .onUpdate((event) => {
      if (scale.value > 1) {
        const maxX = (width * (scale.value - 1)) / 2
        const maxY = (Math.max(1, height - 150) * (scale.value - 1)) / 2
        x.value = Math.max(
          -maxX,
          Math.min(maxX, savedX.value + event.translationX)
        )
        y.value = Math.max(
          -maxY,
          Math.min(maxY, savedY.value + event.translationY)
        )
      }
    })
    .onEnd(() => {
      savedX.value = x.value
      savedY.value = y.value
    })
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      const nextScale = scale.value > 1 ? 1 : 2
      scale.value = withSpring(nextScale)
      savedScale.value = nextScale
      x.value = withSpring(0)
      y.value = withSpring(0)
      savedX.value = 0
      savedY.value = 0
    })
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value }
    ]
  }))

  return (
    <Modal
      visible
      animationType='fade'
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000' }}>
        <SafeAreaView className='flex-1'>
          <View className='z-10 flex-row items-center justify-between px-5 py-3'>
            <Text className='flex-1 font-pmedium text-white' numberOfLines={1}>
              {accessibilityLabel}
            </Text>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Đóng ảnh'
              onPress={onClose}
              className='h-12 w-12 items-center justify-center'
            >
              <Ionicons name='close' size={28} color='white' />
            </Pressable>
          </View>
          <GestureDetector
            gesture={Gesture.Simultaneous(pinch, pan, doubleTap)}
          >
            <Animated.View style={[{ flex: 1 }, style]}>
              <Image
                source={source}
                resizeMode='contain'
                style={{ width: '100%', height: '100%' }}
                onLoadEnd={() => setLoading(false)}
                onError={() => {
                  setFailed(true)
                  setLoading(false)
                }}
              />
            </Animated.View>
          </GestureDetector>
          {loading ? (
            <View
              pointerEvents='none'
              className='absolute inset-0 items-center justify-center'
            >
              <ActivityIndicator color='#FF9C01' />
            </View>
          ) : null}
          {failed ? (
            <Text className='p-5 text-center text-white'>
              Không thể tải ảnh. Vui lòng thử lại.
            </Text>
          ) : (
            <Text className='py-4 text-center text-xs text-gray-100'>
              Chụm để phóng to · Chạm hai lần để thu/phóng
            </Text>
          )}
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  )
}
