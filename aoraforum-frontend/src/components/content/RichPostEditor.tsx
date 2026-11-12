import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { ComponentProps, Ref } from 'react'
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'
import type { WebViewMessageEvent } from 'react-native-webview'
import { Ionicons } from '@expo/vector-icons'

import ConfirmationModal from '@/components/ConfirmationModal'
import useConfirmation from '@/hooks/useConfirmation'
import type { PostBlock } from '@/modules/content/dto/PostBlock'
import type { PostDraftMedia } from '@/types/post'
import { emptyBlock } from '@/utils/post'
import { postBlocksHtml, postStyles, youtubeId } from '@/utils/postHtml'
import { richEditorScript } from './richEditorScript'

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

interface Selection {
  blockId?: string | null
  media?: boolean
  caption?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strikeThrough?: boolean
  top?: number | null
  blockType?: PostBlock['type'] | null
  align?: 'left' | 'center' | 'right' | null
  level?: number | null
  width?: number | null
  fontSize?: number | null
  color?: string | null
  link?: boolean
  canUndo?: boolean
  canRedo?: boolean
}

const formats = [
  { command: 'bold', label: 'B', accessibilityLabel: 'In đậm' },
  { command: 'italic', label: 'I', accessibilityLabel: 'In nghiêng' },
  { command: 'underline', label: 'U', accessibilityLabel: 'Gạch chân' },
  { command: 'strikeThrough', label: 'S', accessibilityLabel: 'Gạch ngang' }
] as const

const colors = [
  '#eeeef5',
  '#60a5fa',
  '#ff9c01',
  '#f87171',
  '#4ade80',
  '#c084fc',
  '#ea580c',
  '#dc2626',
  '#00a86b'
]

const editorStyles = `${postStyles}#article{min-height:280px;padding:12px 0;outline:0;caret-color:#ff9c01;}#article:has(>p:only-child>br:only-child):before{content:'Viết nội dung bài viết...';position:absolute;color:#74748a;pointer-events:none;}`

function Tool({
  label,
  accessibilityLabel,
  icon,
  active,
  disabled,
  onPress
}: {
  label: string
  accessibilityLabel?: string
  icon?: ComponentProps<typeof Ionicons>['name']
  active?: boolean
  disabled: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-10 min-w-10 items-center justify-center rounded-lg border px-3 ${active ? 'border-secondary/50 bg-secondary/15' : 'border-transparent'} ${disabled ? 'opacity-40' : ''}`}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={19}
          color={active ? '#FF9C01' : '#CDCDE0'}
        />
      ) : (
        <Text
          className={`font-psemibold text-sm ${active ? 'text-secondary' : 'text-gray-100'}`}
        >
          {label}
        </Text>
      )}
    </Pressable>
  )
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
  const [selection, setSelection] = useState<Selection>({})
  const [expanded, setExpanded] = useState(false)
  const [rootTop, setRootTop] = useState(0)
  const [toolbar, setToolbar] = useState({ y: 0, height: 44 })
  const [dialog, setDialog] = useState<'link' | 'youtube' | 'caption' | null>(
    null
  )
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const [source] = useState(() => ({
    baseUrl: 'file:///',
    html: `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>${editorStyles}</style></head><body><article id="article" contenteditable="false">${postBlocksHtml(blocks, media)}</article><script>${richEditorScript}</script></body></html>`
  }))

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

  const openDialog = (kind: 'link' | 'youtube' | 'caption') => {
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
  const textDisabled = disabled || !ready || !!selection.media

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
        <View className='flex-row items-center'>
          <ScrollView
            horizontal
            style={{ flex: 1 }}
            keyboardShouldPersistTaps='always'
            showsHorizontalScrollIndicator={false}
          >
            {formats.map((item) => (
              <Tool
                key={item.command}
                label={item.label}
                accessibilityLabel={item.accessibilityLabel}
                active={selection[item.command]}
                disabled={textDisabled}
                onPress={() => format(item.command)}
              />
            ))}
            <Tool
              label='Thêm ảnh hoặc video'
              icon='image-outline'
              disabled={disabled || !ready}
              onPress={() => onMedia(selection.blockId ?? undefined)}
            />
            <Tool
              label='Nhúng YouTube'
              icon='logo-youtube'
              disabled={disabled || !ready}
              onPress={() => openDialog('youtube')}
            />
            <Tool
              label='Chèn liên kết'
              icon='link-outline'
              active={selection.link}
              disabled={textDisabled}
              onPress={() => openDialog('link')}
            />
            <Tool
              label='Định dạng khác'
              icon='options-outline'
              active={expanded}
              disabled={disabled || !ready}
              onPress={() => setExpanded(!expanded)}
            />
          </ScrollView>
          <Tool
            label='Ẩn bàn phím'
            icon='chevron-down-outline'
            disabled={disabled || !ready || !keyboardVisible}
            onPress={dismissKeyboard}
          />
        </View>
        {expanded ? (
          <View className='gap-2 border-t border-black-200 pt-2'>
            <ScrollView
              horizontal
              keyboardShouldPersistTaps='always'
              showsHorizontalScrollIndicator={false}
            >
              <Tool
                label='Văn bản'
                active={
                  selection.blockType === 'text' ||
                  selection.blockType === 'link'
                }
                disabled={textDisabled}
                onPress={() => format('formatBlock', 'p')}
              />
              <Tool
                label='Đoạn mới'
                disabled={textDisabled}
                onPress={() => format('insertParagraph')}
              />
              {[1, 2, 3].map((level) => (
                <Tool
                  key={level}
                  label={`H${level}`}
                  active={
                    selection.blockType === 'heading' &&
                    selection.level === level
                  }
                  disabled={textDisabled}
                  onPress={() => format('formatBlock', `h${level}`)}
                />
              ))}
              <Tool
                label='Trích dẫn'
                active={selection.blockType === 'quote'}
                icon='chatbox-outline'
                disabled={textDisabled}
                onPress={() => format('formatBlock', 'blockquote')}
              />
              <Tool
                label='Danh sách chấm'
                active={selection.blockType === 'bullet'}
                icon='list-outline'
                disabled={textDisabled}
                onPress={() => format('insertUnorderedList')}
              />
              <Tool
                label='1. Danh sách'
                active={selection.blockType === 'ordered'}
                accessibilityLabel='Danh sách số'
                disabled={textDisabled}
                onPress={() => format('insertOrderedList')}
              />
              <Tool
                label='Đường phân cách'
                icon='remove-outline'
                disabled={disabled}
                onPress={() =>
                  inject(
                    'insertPostBlock',
                    postBlocksHtml([emptyBlock('divider')], {})
                  )
                }
              />
            </ScrollView>
            <ScrollView
              horizontal
              keyboardShouldPersistTaps='always'
              showsHorizontalScrollIndicator={false}
            >
              {[
                { command: 'justifyLeft', label: 'Trái' },
                { command: 'justifyCenter', label: 'Giữa' },
                { command: 'justifyRight', label: 'Phải' }
              ].map((align) => (
                <Tool
                  key={align.command}
                  label={align.label}
                  active={
                    selection.align ===
                    align.command.replace('justify', '').toLowerCase()
                  }
                  accessibilityLabel={`Căn ${align.label.toLowerCase()}`}
                  disabled={disabled}
                  onPress={() => format(align.command)}
                />
              ))}
              {[12, 14, 16, 20, 24, 28, 32].map((size) => (
                <Tool
                  key={size}
                  label={String(size)}
                  active={selection.fontSize === size}
                  disabled={textDisabled}
                  onPress={() => format('fontSize', size)}
                />
              ))}
            </ScrollView>
            <View className='flex-row flex-wrap items-center gap-2 px-2 pb-2'>
              {colors.map((color) => (
                <Pressable
                  key={color}
                  accessibilityRole='button'
                  accessibilityLabel={`Màu chữ ${color}`}
                  accessibilityState={{
                    selected: selection.color?.toLowerCase() === color,
                    disabled: textDisabled
                  }}
                  disabled={textDisabled}
                  onPress={() => format('foreColor', color)}
                  style={{
                    backgroundColor: color,
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    borderWidth: 3,
                    borderColor:
                      selection.color?.toLowerCase() === color
                        ? '#FF9C01'
                        : '#454559'
                  }}
                />
              ))}
              <Tool
                label='Bỏ định dạng'
                icon='backspace-outline'
                disabled={textDisabled}
                onPress={() => format('clear')}
              />
              <Tool
                label='Hoàn tác'
                icon='arrow-undo-outline'
                disabled={disabled || !selection.canUndo}
                onPress={() => format('undo')}
              />
              <Tool
                label='Làm lại'
                icon='arrow-redo-outline'
                disabled={disabled || !selection.canRedo}
                onPress={() => format('redo')}
              />
            </View>
          </View>
        ) : null}
        {selection.media ? (
          <View className='flex-row items-center border-t border-black-200'>
            <Text className='pl-3 text-xs text-gray-100'>Độ rộng</Text>
            {[25, 50, 75, 100].map((width) => (
              <Tool
                key={width}
                label={`${width}%`}
                active={selection.width === width}
                disabled={disabled}
                onPress={() => format('width', width)}
              />
            ))}
            <Tool
              label='Chú thích'
              icon='text-outline'
              disabled={disabled}
              onPress={() => openDialog('caption')}
            />
          </View>
        ) : null}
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
      <Modal
        visible={dialog !== null}
        transparent
        animationType='slide'
        onRequestClose={() => setDialog(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className='flex-1 justify-end bg-black/60'
        >
          <Pressable
            accessibilityLabel='Đóng'
            style={{ flex: 1 }}
            onPress={() => setDialog(null)}
          />
          <SafeAreaView
            edges={['bottom']}
            className='rounded-t-3xl bg-primary p-6'
          >
            <Text className='mb-4 font-psemibold text-lg text-white'>
              {dialog === 'caption' ? 'Chú thích media' : 'Chèn liên kết'}
            </Text>
            {dialog !== 'caption' ? (
              <TextInput
                accessibilityLabel='Địa chỉ liên kết'
                value={url}
                onChangeText={setUrl}
                autoCapitalize='none'
                autoCorrect={false}
                autoFocus
                placeholder={
                  dialog === 'youtube'
                    ? 'https://www.youtube.com/watch?v=...'
                    : 'https://...'
                }
                placeholderTextColor='#74748A'
                className='mb-3 rounded-xl border border-black-200 bg-black-100 p-4 text-white'
              />
            ) : null}
            {dialog !== 'youtube' ? (
              <TextInput
                accessibilityLabel='Chữ hiển thị'
                value={label}
                onChangeText={setLabel}
                placeholder={
                  dialog === 'caption'
                    ? 'Chú thích ảnh hoặc video'
                    : 'Chữ hiển thị (để trống để dùng chữ đang chọn)'
                }
                placeholderTextColor='#74748A'
                maxLength={2000}
                className='mb-3 rounded-xl border border-black-200 bg-black-100 p-4 text-white'
              />
            ) : null}
            {error ? (
              <Text className='mb-3 text-sm text-red-300'>{error}</Text>
            ) : null}
            <Pressable
              accessibilityRole='button'
              onPress={confirmDialog}
              className='items-center rounded-xl bg-secondary p-4'
            >
              <Text className='font-psemibold text-primary'>Áp dụng</Text>
            </Pressable>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
      <ConfirmationModal {...confirmationProps} />
    </View>
  )
}
