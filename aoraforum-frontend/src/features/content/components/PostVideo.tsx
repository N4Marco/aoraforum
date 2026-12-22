import { useMemo, useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { WebView } from 'react-native-webview'

import type { PostDraftMedia } from '@/features/content/model/types'
import { escapeHtml, youtubeId } from '@/features/content/lib/postHtml'

const appOrigin = 'https://com.n4marco.aoraforum/'

function openExternal(url: string) {
  if (/^https?:\/\//i.test(url)) {
    void Linking.openURL(url)
  }
}

export default function PostVideo({
  attachment,
  url,
  title,
  blurred = false
}: {
  attachment?: PostDraftMedia
  url?: string | null
  title?: string
  blurred?: boolean
}) {
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const [width, setWidth] = useState(0)
  const id = youtubeId(url ?? null)
  const videoUrl = attachment?.url
  const local = /^(file:|content:)/i.test(videoUrl ?? '')
  const available = id || /^(https?:|file:|content:)/i.test(videoUrl ?? '')
  const height = width ? Math.max(id ? 200 : 0, (width * 9) / 16) : 200
  const source = useMemo(() => {
    const player = id
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}?playsinline=1&autoplay=1&rel=0" title="YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>`
      : `<video src="${escapeHtml(videoUrl ?? '')}" controls autoplay playsinline preload="metadata" onerror="window.ReactNativeWebView.postMessage('error')"></video>`
    const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><style>html,body{margin:0;width:100%;height:100%;background:#090910;overflow:hidden}iframe,video{display:block;width:100%;height:100%;border:0;object-fit:contain}</style></head><body>${player}</body></html>`

    return { html, baseUrl: local ? 'file:///' : appOrigin }
  }, [id, videoUrl, local])

  if (!available) {
    return (
      <Text className='py-6 text-center text-gray-100'>
        Video không còn khả dụng.
      </Text>
    )
  }

  return (
    <View
      className='overflow-hidden rounded-xl bg-black-200'
      style={{ height }}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      {playing ? (
        <WebView
          source={source}
          containerStyle={{ flex: 0, height }}
          style={{ flex: 0, height, backgroundColor: '#090910' }}
          originWhitelist={['*']}
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          scrollEnabled={false}
          bounces={false}
          allowFileAccess={local}
          allowFileAccessFromFileURLs={local}
          allowUniversalAccessFromFileURLs={local}
          setSupportMultipleWindows
          onShouldStartLoadWithRequest={(request) => {
            if (
              !request.isTopFrame ||
              request.url === 'about:blank' ||
              request.url.startsWith(appOrigin) ||
              request.url === 'file:///'
            ) {
              return true
            }

            openExternal(request.url)
            return false
          }}
          onOpenWindow={({ nativeEvent }) =>
            openExternal(nativeEvent.targetUrl)
          }
          onError={() => {
            setFailed(true)
            setPlaying(false)
          }}
          onMessage={({ nativeEvent }) => {
            if (nativeEvent.data === 'error') {
              setFailed(true)
              setPlaying(false)
            }
          }}
        />
      ) : (
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={title ? `Phát video: ${title}` : 'Phát video'}
          onPress={() => {
            setFailed(false)
            setPlaying(true)
          }}
          className='flex-1 items-center justify-center'
        >
          {id ? (
            <Image
              source={{ uri: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` }}
              style={{ position: 'absolute', width: '100%', height: '100%' }}
              contentFit='cover'
              blurRadius={blurred ? 24 : 0}
            />
          ) : null}
          <View
            className={`h-14 w-20 items-center justify-center rounded-2xl ${id ? 'bg-red-600' : 'bg-black/70'}`}
          >
            <Ionicons name='play' size={31} color='white' />
          </View>
          {failed ? (
            <Text className='absolute bottom-3 left-3 right-3 text-center text-xs text-white'>
              Chưa phát được video. Nhấn để thử lại.
            </Text>
          ) : null}
        </Pressable>
      )}
    </View>
  )
}
