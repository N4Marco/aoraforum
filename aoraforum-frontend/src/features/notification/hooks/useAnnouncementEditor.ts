import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { announcementApi } from '@/features/notification/api/announcementApi'
import { postError } from '@/features/content/api/postApi'
import { postId } from '@/features/content/lib/post'
import {
  localDateTime,
  parseLocalDateTime
} from '@/features/notification/lib/announcement'
import type {
  AnnouncementResponse,
  AnnouncementKind
} from '@/features/notification/dto/AnnouncementResponse'

import type { AnnouncementRequest } from '@/features/notification/dto/AnnouncementRequest'

export default function useAnnouncementEditor(id?: string, sourceId?: string) {
  const [newId] = useState(postId)
  const [item, setItem] = useState<AnnouncementResponse | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [kind, setKind] = useState<AnnouncementKind>('GENERAL')
  const [scheduled, setScheduled] = useState(false)
  const [publishAt, setPublishAt] = useState(() =>
    localDateTime(new Date(Date.now() + 3600000))
  )
  const [startsAt, setStartsAt] = useState(() =>
    localDateTime(new Date(Date.now() + 7200000))
  )
  const [endsAt, setEndsAt] = useState(() =>
    localDateTime(new Date(Date.now() + 10800000))
  )
  const [loading, setLoading] = useState(!!(id || sourceId))
  const [ready, setReady] = useState(!id && !sourceId)
  const [error, setError] = useState<string | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [editing, setEditing] = useState(!id)
  const savedId = item?.id
  const status = item?.status
  const load = useCallback(async () => {
    const target = id ?? sourceId
    if (!target) return
    setLoading(true)
    setError(null)
    try {
      const value = await announcementApi.detail(target, true)
      if (!id && (value.status !== 'PUBLISHED' || value.kind !== 'GENERAL')) {
        throw new Error(
          'Chỉ thông báo chung đã phát hành mới có thể thông báo lại.'
        )
      }
      if (id) setItem(value)
      setTitle(value.title)
      setBody(value.body)
      setKind(value.kind)
      const futureSend = new Date(value.publishAt).valueOf() > Date.now()
      setScheduled(!!id || futureSend)
      if (id || futureSend) setPublishAt(localDateTime(value.publishAt))
      const futureMaintenance =
        value.startsAt && new Date(value.startsAt).valueOf() > Date.now()
      setStartsAt(
        value.startsAt && (id || futureMaintenance)
          ? localDateTime(value.startsAt)
          : ''
      )
      setEndsAt(
        value.endsAt && (id || futureMaintenance)
          ? localDateTime(value.endsAt)
          : ''
      )
      setReady(true)
    } catch (failure) {
      setReady(false)
      setError(postError(failure))
    } finally {
      setLoading(false)
    }
  }, [id, sourceId])
  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load])
  )
  useFocusEffect(
    useCallback(() => {
      if (
        editing ||
        !savedId ||
        (status !== 'SCHEDULED' && status !== 'PUBLISHING')
      )
        return
      let active = true
      const timer = setInterval(() => {
        void announcementApi
          .detail(savedId, true)
          .then((value) => {
            if (active) setItem(value)
          })
          .catch(() => {
            // Pull to refresh remains available if the connection is interrupted.
          })
      }, 5000)
      return () => {
        active = false
        clearInterval(timer)
      }
    }, [editing, savedId, status])
  )
  const request = (): AnnouncementRequest => {
    if (!title.trim() || !body.trim())
      throw new Error('Nhập đầy đủ tiêu đề và nội dung.')
    const sendTime = scheduled
      ? parseLocalDateTime(publishAt)
      : new Date().toISOString()
    if (scheduled && new Date(sendTime).valueOf() <= Date.now())
      throw new Error('Thời gian gửi phải ở tương lai.')
    const start = kind === 'MAINTENANCE' ? parseLocalDateTime(startsAt) : null
    const end = kind === 'MAINTENANCE' ? parseLocalDateTime(endsAt) : null
    if (
      start &&
      end &&
      (new Date(start).valueOf() <= Date.now() ||
        start < sendTime ||
        end <= start)
    ) {
      throw new Error(
        'Bắt đầu bảo trì phải sau thời gian gửi và kết thúc phải sau lúc bắt đầu.'
      )
    }
    return {
      title: title.trim(),
      body: body.trim(),
      kind,
      publishAt: sendTime,
      startsAt: start,
      endsAt: end,
      version: item?.version ?? 0
    }
  }
  const save = async (value: AnnouncementRequest) => {
    try {
      const saved = await announcementApi.save(id ?? newId, value)
      setItem(saved)
      setEditing(false)
      return saved
    } catch (failure) {
      throw new Error(postError(failure))
    }
  }
  const cancel = async () => {
    if (!item) return
    try {
      setItem(await announcementApi.cancel(item, cancelReason.trim()))
      setEditing(false)
    } catch (failure) {
      throw new Error(postError(failure))
    }
  }
  return {
    item,
    title,
    setTitle,
    body,
    setBody,
    kind,
    setKind,
    scheduled,
    setScheduled,
    publishAt,
    setPublishAt,
    startsAt,
    setStartsAt,
    endsAt,
    setEndsAt,
    loading,
    ready,
    error,
    setError,
    cancelReason,
    setCancelReason,
    editing,
    setEditing,
    request,
    save,
    cancel,
    reload: load
  }
}
