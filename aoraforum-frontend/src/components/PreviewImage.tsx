import { useState } from 'react'
import { Image, Pressable, type ImageProps } from 'react-native'

import ImagePreviewModal from '@/components/ImagePreviewModal'

export default function PreviewImage({
  source,
  accessibilityLabel = 'Ảnh',
  ...props
}: ImageProps) {
  const [visible, setVisible] = useState(false)

  return (
    <>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={`Xem toàn màn hình: ${accessibilityLabel}`}
        onPress={() => setVisible(true)}
      >
        <Image
          {...props}
          source={source}
          accessibilityLabel={accessibilityLabel}
        />
      </Pressable>
      {visible ? (
        <ImagePreviewModal
          source={source}
          accessibilityLabel={accessibilityLabel}
          onClose={() => setVisible(false)}
        />
      ) : null}
    </>
  )
}
