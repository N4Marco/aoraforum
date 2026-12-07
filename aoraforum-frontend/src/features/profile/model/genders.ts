export const genders = [
  {
    value: 'UNDISCLOSED',
    label: 'Không tiết lộ',
    icon: 'help-circle-outline',
    color: '#94A3B8'
  },
  { value: 'MALE', label: 'Nam', icon: 'male', color: '#60A5FA' },
  { value: 'FEMALE', label: 'Nữ', icon: 'female', color: '#F472B6' },
  { value: 'OTHER', label: 'Khác', icon: 'male-female', color: '#C084FC' }
] as const

export const genderLabels = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
  UNDISCLOSED: 'Không tiết lộ'
}
