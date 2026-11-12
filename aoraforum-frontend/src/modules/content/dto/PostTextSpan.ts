export interface PostTextSpan {
  text: string
  bold: boolean
  italic: boolean
  underline: boolean
  strike: boolean
  color?: string | null
  fontSize?: number | null
  url?: string | null
}
