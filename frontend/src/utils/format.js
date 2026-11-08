const moneyFmt = new Intl.NumberFormat('vi-VN')

export const formatMoney = (value) => `${moneyFmt.format(Math.round(Number(value) || 0))}đ`

const pad = (n) => String(n).padStart(2, '0')

export function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

export function formatDateTime(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${formatDate(value)}`
}

// Bo dau tieng Viet de so khop tu khoa
export function normalizeText(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const PHONE_RE = /^0\d{9,10}$/
