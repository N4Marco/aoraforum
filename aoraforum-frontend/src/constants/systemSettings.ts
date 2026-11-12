export const systemSettingFields = [
  {
    key: 'maxMediaCount',
    label: 'Số media tối đa mỗi bài',
    unit: 1,
    min: 1,
    max: 100
  },
  {
    key: 'maxImageBytes',
    label: 'Dung lượng tối đa mỗi ảnh (MB)',
    unit: 1048576,
    min: 1,
    max: 100
  },
  {
    key: 'maxVideoCount',
    label: 'Số video tối đa mỗi bài',
    unit: 1,
    min: 0,
    max: 10
  },
  {
    key: 'maxVideoBytes',
    label: 'Dung lượng tối đa mỗi video (MB)',
    unit: 1048576,
    min: 1,
    max: 1024
  },
  {
    key: 'maxFeatured',
    label: 'Số bài nổi bật tối đa mỗi khu vực',
    unit: 1,
    min: 1,
    max: 50
  },
  {
    key: 'reportThreshold',
    label: 'Số báo cáo để vào hàng chờ vi phạm',
    unit: 1,
    min: 1,
    max: 10000
  }
] as const

export type SystemSettingKey = (typeof systemSettingFields)[number]['key']
