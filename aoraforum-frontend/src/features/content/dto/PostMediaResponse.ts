export interface PostMediaResponse {
  id: string
  type: 'IMAGE' | 'VIDEO'
  url: string
  mimeType: string
  sizeBytes: number
}
