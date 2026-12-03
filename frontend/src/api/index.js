// Tat ca loi goi API tap trung tai day. Hop dong chi tiet: docs/api-contract.md
// Thanh vien lam backend chi can dam bao endpoint tra ve dung dinh dang; khong phai sua code giao dien.
import api from './client'

const data = (p) => p.then((r) => r.data)

export const authApi = {
  register: (payload) => data(api.post('/api/auth/register', payload)),
  login: (payload) => data(api.post('/api/auth/login', payload)),
  logout: () => data(api.post('/api/auth/logout')),
  me: () => data(api.get('/api/auth/me')),
  forgotPassword: (email) => data(api.post('/api/auth/forgot-password', { email })),
  resetPassword: (payload) => data(api.post('/api/auth/reset-password', payload)),
}

export const profileApi = {
  get: () => data(api.get('/api/users/me')),
  update: (payload) => data(api.put('/api/users/me', payload)),
  uploadAvatar: (file) => {
    const body = new FormData()
    body.append('file', file)
    return data(api.putForm('/api/users/me/avatar', body))
  },
}

export const catalogApi = {
  products: (params, signal) => data(api.get('/api/products', { params, signal, paramsSerializer: { indexes: null } })),
  classifications: (params, signal) => data(api.get('/api/products/classifications', { params, signal })),
  product: (id) => data(api.get(`/api/products/${id}`)),
  categories: () => data(api.get('/api/categories')),
}

export const cartApi = {
  get: () => data(api.get('/api/cart')),
  add: (productId, quantity = 1) => data(api.post('/api/cart/items', { productId, quantity })),
  update: (productId, quantity) => data(api.patch(`/api/cart/items/${productId}`, { quantity })),
  remove: (productId) => data(api.delete(`/api/cart/items/${productId}`)),
  clear: () => data(api.delete('/api/cart')),
}

export const orderApi = {
  checkout: (payload) => data(api.post('/api/orders/checkout', payload)),
  previewCoupon: (code) => data(api.post('/api/orders/coupon-preview', { code })),
  myOrders: () => data(api.get('/api/orders/my')),
  myOrder: (id) => data(api.get(`/api/orders/my/${id}`)),
  cancelMyOrder: (id) => data(api.post(`/api/orders/my/${id}/cancel`)),
}

export const couponApi = {
  available: () => data(api.get('/api/coupons/available')),
}

export const notificationApi = {
  list: (signal) => data(api.get('/api/notifications', { signal })),
  unreadCount: (signal) => data(api.get('/api/notifications/unread-count', { signal })),
  markRead: (id) => data(api.post(`/api/notifications/${id}/read`)),
  markAllRead: () => data(api.post('/api/notifications/read-all')),
}

export const paymentApi = {
  config: () => data(api.get('/api/payments/config')),
  createVnpay: (orderId) => data(api.post('/api/payments/vnpay/create', { orderId })),
  // query: chuoi ?vnp_... VNPay gan vao returnUrl, chuyen nguyen ve backend de kiem chu ky
  vnpayReturn: (query) => data(api.get(`/api/payments/vnpay/return${query}`)),
}

export const adminApi = {
  dashboard: () => data(api.get('/api/admin/dashboard')),

  trackingSummary: (params) => data(api.get('/api/admin/tracking/summary', { params })),
  trackingEvents: (params) => data(api.get('/api/admin/tracking/events', { params })),
  trackingDemo: () => data(api.post('/api/admin/tracking/demo')),
  trackingClear: () => data(api.delete('/api/admin/tracking')),

  products: (params, signal) => data(api.get('/api/admin/products', { params, signal })),
  productStats: () => data(api.get('/api/admin/products/stats')),
  productClassifications: () => data(api.get('/api/admin/products/classifications')),
  classificationOptions: () => data(api.get('/api/admin/classifications')),
  createSubcategory: (payload) => data(api.post('/api/admin/classifications/subcategories', payload)),
  createBrand: (payload) => data(api.post('/api/admin/classifications/brands', payload)),
  assignSubcategoryBrands: (id, brandIds) => data(api.put(`/api/admin/classifications/subcategories/${id}/brands`, { brandIds })),
  product: (id) => data(api.get(`/api/admin/products/${id}`)),
  createProduct: (payload) => data(api.post('/api/admin/products', payload)),
  updateProduct: (id, payload) => data(api.put(`/api/admin/products/${id}`, payload)),
  setProductStatus: (id, status) => data(api.patch(`/api/admin/products/${id}/status`, { status })),
  adjustProductStock: (id, payload) => data(api.patch(`/api/admin/products/${id}/stock`, payload)),
  deleteProduct: (id) => data(api.delete(`/api/admin/products/${id}`)),
  uploadProductImage: (file) => {
    const body = new FormData()
    body.append('file', file)
    return data(api.post('/api/admin/products/images', body, {
      transformRequest: [(payload, headers) => {
        delete headers['Content-Type']
        return payload
      }],
    }))
  },

  categories: (params) => data(api.get('/api/admin/categories', { params })),
  category: (id) => data(api.get(`/api/admin/categories/${id}`)),
  createCategory: (payload) => data(api.post('/api/admin/categories', payload)),
  updateCategory: (id, payload) => data(api.put(`/api/admin/categories/${id}`, payload)),
  setCategoryStatus: (id, status) => data(api.patch(`/api/admin/categories/${id}/status`, { status })),
  deleteCategory: (id) => data(api.delete(`/api/admin/categories/${id}`)),

  users: (params) => data(api.get('/api/admin/users', { params })),
  createAdmin: (payload) => data(api.post('/api/admin/users', payload)),
  userStats: () => data(api.get('/api/admin/users/stats')),
  user: (id) => data(api.get(`/api/admin/users/${id}`)),
  updateUser: (id, payload) => data(api.put(`/api/admin/users/${id}`, payload)),
  setUserStatus: (id, status) => data(api.patch(`/api/admin/users/${id}/status`, { status })),
  deleteUser: (id) => data(api.delete(`/api/admin/users/${id}`)),

  orders: (params) => data(api.get('/api/admin/orders', { params })),
  orderStats: () => data(api.get('/api/admin/orders/stats')),
  order: (id) => data(api.get(`/api/admin/orders/${id}`)),
  setOrderStatus: (id, orderStatus, extra = {}) =>
    data(api.patch(`/api/admin/orders/${id}/status`, { orderStatus, ...extra })),
  updateOrderItem: (orderId, itemId, quantity) =>
    data(api.patch(`/api/admin/orders/${orderId}/items/${itemId}`, { quantity })),

  promotions: () => data(api.get('/api/admin/promotions')),
  createPromotion: (payload) => data(api.post('/api/admin/promotions', payload)),
  updatePromotion: (id, payload) => data(api.put(`/api/admin/promotions/${id}`, payload)),
  setPromotionStatus: (id, enabled) => data(api.patch(`/api/admin/promotions/${id}/status`, { enabled })),
  coupons: () => data(api.get('/api/admin/coupons')),
  createCoupon: (payload) => data(api.post('/api/admin/coupons', payload)),
  setCouponStatus: (id, active) => data(api.patch(`/api/admin/coupons/${id}/status`, { active })),
  deleteCoupon: (id) => data(api.delete(`/api/admin/coupons/${id}`)),
}
