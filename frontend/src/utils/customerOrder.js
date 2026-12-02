export const CUSTOMER_ORDER_STAGES = {
  WAITING_PAYMENT: {
    label: 'Chờ thanh toán',
    description: 'Hoàn tất thanh toán VNPay để cửa hàng tiếp tục xử lý đơn.',
    style: 'bg-amber-50 text-amber-800',
  },
  PENDING: {
    label: 'Chờ xác nhận',
    description: 'Cửa hàng đã nhận đơn và đang chờ xác nhận.',
    style: 'bg-blue-50 text-ink',
  },
  CONFIRMED: {
    label: 'Đang chuẩn bị',
    description: 'Cửa hàng đang chuẩn bị sản phẩm để bàn giao cho đơn vị vận chuyển.',
    style: 'bg-blue-50 text-ink',
  },
  SHIPPING: {
    label: 'Đang giao',
    description: 'Đơn hàng đã được bàn giao để vận chuyển đến địa chỉ nhận hàng.',
    style: 'bg-indigo-50 text-indigo-800',
  },
  COMPLETED: {
    label: 'Hoàn thành',
    description: 'Đơn hàng đã được giao thành công.',
    style: 'bg-emerald-50 text-emerald-800',
  },
  CANCELLED: {
    label: 'Đã hủy',
    description: 'Đơn hàng đã dừng xử lý. Bạn có thể liên hệ cửa hàng nếu cần hỗ trợ.',
    style: 'bg-red-50 text-red-800',
  },
}

export function customerOrderStage(order) {
  if (order.orderStatus === 'PENDING' && order.paymentMethod === 'VNPAY' && order.paymentStatus === 'UNPAID') {
    return 'WAITING_PAYMENT'
  }
  return order.orderStatus
}
