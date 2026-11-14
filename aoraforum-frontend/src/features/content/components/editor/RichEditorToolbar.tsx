import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import Tool from './RichEditorTool'
import type {
  RichEditorDialogKind,
  RichEditorSelection
} from './rich-editor.types'

interface Props {
  selection: RichEditorSelection
  disabled: boolean
  ready: boolean
  keyboardVisible: boolean
  format: (command: string, value?: unknown) => void
  onMedia: (afterId?: string) => void
  onDialog: (kind: RichEditorDialogKind) => void
  onDivider: () => void
  onDismissKeyboard: () => void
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

export default function RichEditorToolbar({
  selection,
  disabled,
  ready,
  keyboardVisible,
  format,
  onMedia,
  onDialog,
  onDivider,
  onDismissKeyboard
}: Props) {
  const [expanded, setExpanded] = useState(false)
  const textDisabled = disabled || !ready || !!selection.media

  return (
    <>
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
            onPress={() => onDialog('youtube')}
          />
          <Tool
            label='Chèn liên kết'
            icon='link-outline'
            active={selection.link}
            disabled={textDisabled}
            onPress={() => onDialog('link')}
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
          onPress={onDismissKeyboard}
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
                selection.blockType === 'text' || selection.blockType === 'link'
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
                  selection.blockType === 'heading' && selection.level === level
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
              onPress={onDivider}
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
            onPress={() => onDialog('caption')}
          />
        </View>
      ) : null}
    </>
  )
}
