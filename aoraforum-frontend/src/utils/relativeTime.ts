export function relativeTime(date: string, now: number) {
  const timestamp = new Date(date).valueOf()
  if (!Number.isFinite(timestamp)) {
    return '—'
  }

  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000))
  if (seconds < 60) {
    return 'Vừa xong'
  }

  const units = [
    { seconds: 31536000, label: 'năm' },
    { seconds: 2592000, label: 'tháng' },
    { seconds: 86400, label: 'ngày' },
    { seconds: 3600, label: 'giờ' },
    { seconds: 60, label: 'phút' }
  ]
  const unit = units.find((value) => seconds >= value.seconds)!
  return `${Math.floor(seconds / unit.seconds)} ${unit.label} trước`
}
