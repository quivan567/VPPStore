import axios from 'axios'

/** Goi BACKEND THAT. Endpoint chua viet se bao "API chua co o backend: ..." de nhom biet con thieu gi. */
const api = axios.create({
  baseURL: '', // dung duong dan tuong doi /api/... -> Vite proxy -> Spring Boot (cookie Session hoat dong)
  withCredentials: true,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status
    // Backend tra loi theo dinh dang: { message, errors?: { field: "..." } }
    const url = error.config?.url ?? ''
    const method = (error.config?.method ?? 'get').toUpperCase()
    const serverMessage = error.response?.data?.message
    const byStatus = {
      401: 'Vui lòng đăng nhập để tiếp tục',
      403: 'Bạn không có quyền thực hiện thao tác này',
      // Spring tra 404 khong co "message" khi endpoint chua duoc viet -> goi y ro cho nhom lam backend
      404: import.meta.env.DEV ? `API chưa có ở backend: ${method} ${url}` : 'Không tìm thấy dữ liệu',
      405: import.meta.env.DEV ? `API chưa hỗ trợ phương thức này: ${method} ${url}` : 'Thao tác này hiện chưa khả dụng',
      500: 'Lỗi máy chủ, vui lòng thử lại sau',
    }
    const timedOut = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT'
    error.userMessage =
      serverMessage ??
      (error.response ? (byStatus[status] ?? 'Có lỗi xảy ra, vui lòng thử lại')
        : timedOut ? 'Máy chủ phản hồi quá lâu, vui lòng thử lại sau'
          : 'Không kết nối được máy chủ, vui lòng thử lại sau')
    error.fieldErrors = error.response?.data?.errors ?? {}
    if (import.meta.env.DEV && status >= 400 && !serverMessage) {
      console.warn(`[API] ${method} ${url} -> ${status}`, error.response?.data)
    }
    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/me')) {
      window.dispatchEvent(new Event('auth:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export const errorMessage = (e) => e?.userMessage ?? e?.message ?? 'Có lỗi xảy ra'
export const fieldErrors = (e) => e?.fieldErrors ?? {}

export default api
