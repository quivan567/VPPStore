// Trang thai don hang - PHAI khop voi enum OrderStatus o backend
export const ORDER_STATUS = {
  PENDING: {
    label: 'Chờ duyệt',
    badge: 'bg-amber-100 text-amber-800 ring-amber-200',
    timelineTitle: 'Đặt hàng thành công',
    timelineDesc: 'Khách đã đặt hàng. Đơn sẽ được chuẩn bị sau khi admin duyệt.',
  },
  CONFIRMED: {
    label: 'Đang chuẩn bị hàng',
    badge: 'bg-blue-100 text-blue-800 ring-blue-200',
    timelineTitle: 'Đơn hàng đã được duyệt',
    timelineDesc: 'Admin đã duyệt đơn. Cửa hàng bắt đầu chuẩn bị hàng.',
  },
  SHIPPING: {
    label: 'Đang giao hàng',
    badge: 'bg-indigo-100 text-indigo-800 ring-indigo-200',
    timelineTitle: 'Đang giao hàng',
    timelineDesc: 'Đơn đã bàn giao cho đơn vị vận chuyển / đang trên đường giao.',
  },
  COMPLETED: {
    label: 'Đã giao thành công',
    badge: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    timelineTitle: 'Giao hàng thành công',
    timelineDesc: 'Khách đã nhận hàng. Đơn hoàn tất (COD đã thanh toán).',
  },
  CANCELLED: {
    label: 'Đã hủy',
    badge: 'bg-red-100 text-red-800 ring-red-200',
    timelineTitle: 'Đơn hàng đã hủy',
    timelineDesc: 'Đơn bị hủy. Tồn kho đã được hoàn lại.',
  },
}

export const PAYMENT_STATUS = {
  UNPAID: { label: 'Chưa thanh toán', badge: 'bg-slate-100 text-slate-700 ring-slate-200' },
  PAID: { label: 'Đã thanh toán', badge: 'bg-emerald-100 text-emerald-800 ring-emerald-200' },
}

export const PAYMENT_METHOD = {
  COD: 'Thanh toán khi nhận hàng (COD)',
  VNPAY: 'Thanh toán online qua VNPay',
}

// Luong chuyen trang thai hop le (Admin cap nhat don hang)
export const ORDER_TRANSITIONS = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPING', 'CANCELLED'],
  SHIPPING: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
}

export function availableOrderTransitions(order) {
  const transitions = ORDER_TRANSITIONS[order.orderStatus] ?? []
  return order.paymentMethod === 'COD' || order.paymentStatus === 'PAID'
    ? transitions
    : transitions.filter((status) => status === 'CANCELLED')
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

export const storeCategoryName = (name) => name === 'Dụng cụ học tập' ? 'Máy tính & phụ kiện học tập' : name

export const PROMOTION_TITLE = 'Khuyến mãi'
export const PROMOTION_PATH = '/products?onSale=true'
