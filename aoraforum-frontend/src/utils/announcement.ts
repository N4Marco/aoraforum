export function localDateTime(value: string | Date) {
  const date = new Date(value)
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function parseLocalDateTime(value: string) {
  const parts = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/.exec(value.trim())
  if (!parts)
    throw new Error('Nhập thời gian theo dạng ngày/tháng/năm giờ:phút.')
  const [, day, month, year, hour, minute] = parts.map(Number)
  const date = new Date(year, month - 1, day, hour, minute)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    throw new Error('Ngày hoặc giờ không hợp lệ.')
  }
  return date.toISOString()
}
