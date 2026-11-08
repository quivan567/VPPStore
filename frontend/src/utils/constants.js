// Trang thai don hang - PHAI khop voi enum OrderStatus o backend
export const ORDER_STATUS = {
  PENDING: { label: 'Chờ xác nhận', badge: 'bg-amber-100 text-amber-800 ring-amber-200' },
  CONFIRMED: { label: 'Đã xác nhận', badge: 'bg-blue-100 text-blue-800 ring-blue-200' },
  SHIPPING: { label: 'Đang giao hàng', badge: 'bg-indigo-100 text-indigo-800 ring-indigo-200' },
  COMPLETED: { label: 'Đã hoàn thành', badge: 'bg-emerald-100 text-emerald-800 ring-emerald-200' },
  CANCELLED: { label: 'Đã hủy', badge: 'bg-red-100 text-red-800 ring-red-200' },
}

export const PAYMENT_STATUS = {
  UNPAID: { label: 'Chưa thanh toán', badge: 'bg-slate-100 text-slate-700 ring-slate-200' },
  PAID: { label: 'Đã thanh toán', badge: 'bg-emerald-100 text-emerald-800 ring-emerald-200' },
}

// Luong chuyen trang thai hop le (Admin cap nhat don hang)
export const ORDER_TRANSITIONS = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPING', 'CANCELLED'],
  SHIPPING: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
}

// Cac buoc hien thi o thanh theo doi don hang (khong gom CANCELLED)
export const ORDER_STEPS = ['PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED']

export const ROLES = { CUSTOMER: 'CUSTOMER', ADMIN: 'ADMIN' }

export const CATEGORY_EMOJI = {
  'Bút viết': '✒️',
  'Vở - Sổ tay': '📓',
  'Giấy': '📄',
  'Dụng cụ học tập': '📐',
  'Dụng cụ văn phòng': '📎',
}

export const SHOP_NAME = 'VPP Store'
