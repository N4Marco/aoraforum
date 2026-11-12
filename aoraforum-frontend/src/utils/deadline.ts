export function remainingTime(expiresAt: string, now: number) {
  const deadline = new Date(expiresAt).valueOf()
  const seconds = Number.isFinite(deadline)
    ? Math.max(0, Math.ceil((deadline - now) / 1000))
    : 0
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const parts = [
    ...(days ? [days + ' ngày'] : []),
    ...(days || hours ? [hours + ' giờ'] : []),
    ...(days || hours || minutes ? [minutes + ' phút'] : []),
    (seconds % 60) + ' giây'
  ]
  return { seconds, expired: seconds === 0, text: parts.join(' ') }
}
