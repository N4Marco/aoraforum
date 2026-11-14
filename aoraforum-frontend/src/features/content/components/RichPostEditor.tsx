import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Ref } from 'react'
import { Animated, Keyboard, Text, TextInput, View } from 'react-native'
import { WebView } from 'react-native-webview'
import type { WebViewMessageEvent } from 'react-native-webview'

import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import useConfirmation from '@/shared/hooks/useConfirmation'
import type { PostBlock } from '@/features/content/dto/PostBlock'
import type { PostDraftMedia } from '@/features/content/model/types'
import { emptyBlock } from '@/features/content/lib/post'
import { postBlocksHtml, youtubeId } from '@/features/content/lib/postHtml'
import RichEditorDialog from './editor/RichEditorDialog'
import RichEditorToolbar from './editor/RichEditorToolbar'
import {
  createRichEditorSource,
  editorStyles
} from './editor/rich-editor-document'
import type {
  RichEditorDialogKind,
  RichEditorSelection
} from './editor/rich-editor.types'
import { richEditorScript } from './editor/richEditorScript'

export interface RichPostEditorHandle {
  flush: () => Promise<void>
  blurOutside: (pageX: number, pageY: number) => void
}

interface Props {
  ref?: Ref<RichPostEditorHandle>
  blocks: PostBlock[]
  media: Record<string, PostDraftMedia>
  disabled: boolean
  scrollY: Animated.Value
  contentOffset: number
  onChange: (blocks: PostBlock[]) => void
  onMedia: (afterId?: string) => void
  onScrollRequest: (distance: number) => void
}

export default function RichPostEditor({
  ref,
  blocks,
  media,
  disabled,
  scrollY,
  contentOffset,
  onChange,
  onMedia,
  onScrollRequest
}: Props) {
  const web = useRef<WebView>(null)
  const container = useRef<View>(null)
  const emitted = useRef(JSON.stringify(blocks))
  const localChanges = useRef(new WeakSet<PostBlock[]>())
  const flushing = useRef<{
    resolve: () => void
    reject: (error: Error) => void
  } | null>(null)
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const flushPromise = useRef<Promise<void> | null>(null)
  const [ready, setReady] = useState(false)
  const [keyboardVisible, setKeyboardVisible] = useState(() =>
    Keyboard.isVisible()
  )
  const [height, setHeight] = useState(300)
  const [selection, setSelection] = useState<RichEditorSelection>({})
  const [rootTop, setRootTop] = useState(0)
  const [toolbar, setToolbar] = useState({ y: 0, height: 44 })
  const [dialog, setDialog] = useState<RichEditorDialogKind | null>(null)
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const [source] = useState(() => createRichEditorSource(blocks, media))

  const inject = (name: string, ...args: unknown[]) => {
    const values = args.map((argument) => JSON.stringify(argument)).join(',')
    web.current?.injectJavaScript(`window.${name}(${values});true;`)
  }

  useImperativeHandle(ref, () => ({
    blurOutside: (pageX, pageY) => {
      container.current?.measureInWindow((x, y, width, height) => {
        if (pageX < x || pageX > x + width || pageY < y || pageY > y + height) {
          inject('blurPostEditor')
          if (!TextInput.State.currentlyFocusedInput()) {
            Keyboard.dismiss()
          }
        }
      })
    },
    flush: () => {
      if (!ready) {
        return Promise.resolve()
      }
      if (flushPromise.current) {
        return flushPromise.current
      }
      flushPromise.current = new Promise<void>((resolve, reject) => {
        flushing.current = { resolve, reject }
        flushTimer.current = setTimeout(() => {
          flushing.current = null
          flushPromise.current = null
          reject(
            new Error('Chưa đọc được nội dung đang soạn. Vui lòng thử lại.')
          )
        }, 2000)
        inject('flushPostContent')
      })
      return flushPromise.current
    }
  }))

  useEffect(() => {
    if (ready) {
      web.current?.injectJavaScript(
        `document.querySelector('style').textContent=${JSON.stringify(editorStyles)};${richEditorScript}`
      )
    }
  }, [ready])

  useEffect(() => {
    if (!ready) {
      return
    }
    const next = JSON.stringify(blocks)
    if (!localChanges.current.has(blocks) && emitted.current !== next) {
      emitted.current = next
      web.current?.injectJavaScript(
        `window.setPostContent(${JSON.stringify(postBlocksHtml(blocks, media))});true;`
      )
    }
  }, [blocks, media, ready])

  useEffect(() => {
    if (ready) {
      web.current?.injectJavaScript(
        `window.setPostEditable(${!disabled});true;`
      )
    }
  }, [disabled, ready])

  useEffect(
    () => () => {
      if (flushTimer.current) {
        clearTimeout(flushTimer.current)
      }
      flushing.current?.reject(new Error('Trình soạn bài đã đóng.'))
    },
    []
  )

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true)
    )
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false)
    )
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])

  const receive = (event: WebViewMessageEvent) => {
    try {
      const message = JSON.parse(event.nativeEvent.data)
      if (message.type === 'ready') {
        setReady(true)
      } else if (message.type === 'height' && Number.isFinite(message.height)) {
        setHeight(Math.max(300, message.height))
      } else if (message.type === 'change' || message.type === 'flushed') {
        if (Array.isArray(message.blocks)) {
          const next = JSON.stringify(message.blocks)
          if (emitted.current !== next) {
            emitted.current = next
            localChanges.current.add(message.blocks)
            onChange(message.blocks)
          }
        }
        if (message.type === 'flushed') {
          if (flushTimer.current) {
            clearTimeout(flushTimer.current)
          }
          flushing.current?.resolve()
          flushing.current = null
          flushPromise.current = null
        }
      } else if (message.type === 'flush-error') {
        if (flushTimer.current) {
          clearTimeout(flushTimer.current)
        }
        flushing.current?.reject(
          new Error('Chưa đọc được nội dung đang soạn. Vui lòng thử lại.')
        )
        flushing.current = null
        flushPromise.current = null
      } else if (
        message.type === 'remove' &&
        typeof message.blockId === 'string'
      ) {
        requestConfirmation({
          title: 'Xóa media?',
          message: 'Bỏ ảnh hoặc video này khỏi nội dung đang soạn?',
          confirmLabel: 'Xóa',
          destructive: true,
          onConfirm: () => inject('removePostBlock', message.blockId)
        })
      } else if (message.type === 'selection') {
        setSelection(message)
        const keyboard = Keyboard.metrics()
        if (keyboard && Number.isFinite(message.top)) {
          container.current?.measureInWindow((_x, y) => {
            const overflow = y + message.top + 40 - keyboard.screenY
            if (overflow > 0) {
              onScrollRequest(overflow)
            }
          })
        }
      }
    } catch {
      setError('Chưa cập nhật được nội dung soạn thảo. Vui lòng thử lại.')
    }
  }

  const format = (command: string, value?: unknown) => {
    inject('formatPost', command, value ?? null)
  }

  const dismissKeyboard = () => {
    inject('blurPostEditor')
    Keyboard.dismiss()
  }

  const openDialog = (kind: RichEditorDialogKind) => {
    setUrl('')
    setLabel(kind === 'caption' ? (selection.caption ?? '') : '')
    setError(null)
    setDialog(kind)
  }

  const confirmDialog = () => {
    if (dialog === 'caption') {
      format('caption', label)
    } else {
      const address = url.trim()
      if (!/^https?:\/\/[^\s]+$/i.test(address)) {
        setError('Nhập liên kết HTTP hoặc HTTPS hợp lệ.')
        return
      }
      if (dialog === 'youtube') {
        if (!youtubeId(address)) {
          setError('Nhập liên kết video YouTube hợp lệ.')
          return
        }
        const block = { ...emptyBlock('youtube'), url: address, width: 100 }
        inject('insertPostBlock', postBlocksHtml([block], {}))
      } else {
        format('link', { url: address, text: label })
      }
    }
    setDialog(null)
  }

  const toolbarTop = contentOffset + rootTop + toolbar.y
  const toolbarDistance = Math.max(1, height - toolbar.height)
  const toolbarY = scrollY.interpolate({
    inputRange: [toolbarTop, toolbarTop + toolbarDistance],
    outputRange: [0, toolbarDistance],
    extrapolate: 'clamp'
  })

  return (
    <View
      ref={container}
      className='mb-5'
      onLayout={(event) => setRootTop(event.nativeEvent.layout.y)}
    >
      <Text className='mb-2 font-pmedium text-white'>Nội dung</Text>
      <Animated.View
        onLayout={(event) => {
          const { y, height } = event.nativeEvent.layout
          setToolbar((current) =>
            current.y === y && current.height === height
              ? current
              : { y, height }
          )
        }}
        style={{
          zIndex: 10,
          elevation: 4,
          transform: [{ translateY: toolbarY }]
        }}
        className='rounded-xl border border-black-200 bg-black-100 p-1'
      >
        <RichEditorToolbar
          selection={selection}
          disabled={disabled}
          ready={ready}
          keyboardVisible={keyboardVisible}
          format={format}
          onMedia={onMedia}
          onDialog={openDialog}
          onDivider={() =>
            inject(
              'insertPostBlock',
              postBlocksHtml([emptyBlock('divider')], {})
            )
          }
          onDismissKeyboard={dismissKeyboard}
        />
      </Animated.View>
      <View>
        <WebView
          ref={web}
          source={source}
          originWhitelist={['*']}
          onMessage={receive}
          onShouldStartLoadWithRequest={(request) =>
            !request.isTopFrame ||
            ['about:blank', 'file:///'].includes(request.url)
          }
          scrollEnabled={false}
          bounces={false}
          overScrollMode='never'
          hideKeyboardAccessoryView
          keyboardDisplayRequiresUserAction={false}
          textInteractionEnabled={!disabled}
          allowFileAccess
          allowingReadAccessToURL='file:///'
          containerStyle={{ flex: 0, height }}
          style={{ height, backgroundColor: 'transparent' }}
        />
      </View>
      {!dialog && error ? (
        <Text className='mt-2 text-sm text-red-300'>{error}</Text>
      ) : null}
      <RichEditorDialog
        dialog={dialog}
        url={url}
        label={label}
        error={error}
        onClose={() => setDialog(null)}
        onUrlChange={setUrl}
        onLabelChange={setLabel}
        onConfirm={confirmDialog}
      />
      <ConfirmationModal {...confirmationProps} />
    </View>
  )
}
