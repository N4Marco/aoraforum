import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { systemSettingsApi } from '@/features/administration/api/systemSettingsApi'
import { postError } from '@/features/content/api/postApi'
import { systemSettingFields } from '@/features/administration/constants/systemSettings'
import type { SystemSettingKey } from '@/features/administration/constants/systemSettings'
import type { SystemSettingsResponse } from '@/features/administration/dto/SystemSettingsResponse'

export default function useSystemSettings() {
  const [settings, setSettings] = useState<SystemSettingsResponse | null>(null)
  const [fields, setFields] = useState<
    Partial<Record<SystemSettingKey, string>>
  >({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const version = useRef(0)
  const apply = (value: SystemSettingsResponse) => {
    setSettings(value)
    setFields(
      Object.fromEntries(
        systemSettingFields.map((field) => [
          field.key,
          String(value[field.key] / field.unit)
        ])
      )
    )
  }
  const reload = useCallback(async () => {
    const request = ++version.current
    setLoading(true)
    setError(null)
    try {
      const result = await systemSettingsApi.get()
      if (request === version.current) apply(result)
    } catch (failure) {
      if (request === version.current) setError(postError(failure))
    } finally {
      if (request === version.current) setLoading(false)
    }
  }, [])
  useFocusEffect(
    useCallback(() => {
      void reload()
      return () => {
        version.current++
      }
    }, [reload])
  )
  const request = () => {
    if (!settings) throw new Error('Chưa tải được cấu hình.')
    const next = { ...settings }
    for (const field of systemSettingFields) {
      const input = fields[field.key]?.trim() ?? ''
      const value = Number(input)
      if (
        !/^\d+$/.test(input) ||
        !Number.isSafeInteger(value) ||
        value < field.min ||
        value > field.max
      ) {
        throw new Error(
          `${field.label}: nhập số nguyên từ ${field.min} đến ${field.max}.`
        )
      }
      next[field.key] = value * field.unit
    }
    if (next.maxVideoCount > next.maxMediaCount)
      throw new Error('Số video không được vượt tổng số media.')
    return next
  }
  const save = async (value: SystemSettingsResponse) => {
    try {
      apply(await systemSettingsApi.update(value))
      setError(null)
    } catch (failure) {
      throw new Error(postError(failure))
    }
  }
  return {
    settings,
    fields,
    setFields,
    loading,
    error,
    setError,
    reload,
    request,
    save
  }
}
