export interface PostFeatureRequest {
  requestId: string
  baseVersion: number
  featured: boolean
  route: 'home' | 'category'
}
