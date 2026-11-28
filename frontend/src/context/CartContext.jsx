import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { cartApi } from '../api'
import { errorMessage } from '../api/client'
import { useAuth } from './AuthContext'
import { trackEvent } from '../utils/tracking'

const CartContext = createContext(null)
const EMPTY = { items: [], totalQuantity: 0, totalAmount: 0 }

/**
 * Backend lưu giỏ người dùng theo tài khoản; khách chưa đăng nhập dùng HttpSession.
 */
export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth()
  const [cart, setCart] = useState(EMPTY)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setCart(await cartApi.get())
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      setCart(EMPTY)
      setLoading(false)
      return
    }

    setLoading(true)
    refresh()
  }, [authLoading, user?.id, refresh])

  const run = useCallback(async (fn, successMsg) => {
    setBusy(true)
    try {
      const next = await fn()
      setCart(next)
      if (successMsg) toast.success(successMsg)
      return true
    } catch (e) {
      toast.error(errorMessage(e))
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  const addItem = useCallback(
    async (product, quantity = 1) => {
      if (!user) {
        toast.custom((t) => (
          <div
            className={`${t.visible ? 'chat-pop' : 'opacity-0'} max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl`}
            role="status"
          >
            <p className="text-sm font-semibold text-slate-800">Đăng nhập để lưu giỏ hàng</p>
            <p className="mt-1 text-xs text-slate-500">Sản phẩm sẽ được lưu theo tài khoản để bạn xem lại khi đăng nhập lần sau.</p>
            <div className="mt-3 flex gap-2">
              <Link
                to="/login"
                onClick={() => toast.dismiss(t.id)}
                className="rounded-md bg-ink px-3 py-2 text-xs font-semibold text-white hover:bg-ink-soft"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                onClick={() => toast.dismiss(t.id)}
                className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-paper"
              >
                Tạo tài khoản
              </Link>
            </div>
          </div>
        ), { duration: 5000 })
        return false
      }

      trackEvent('add_to_cart', { productId: product.id, quantity })
      const ok = await run(() => cartApi.add(product.id, quantity))
      if (ok) {
        toast.custom((t) => (
          <div
            className={`${t.visible ? 'chat-pop' : 'opacity-0'} flex max-w-sm items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl`}
            role="status"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-lg">✓</div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800">Đã thêm vào giỏ hàng</p>
              <p className="line-clamp-1 text-xs text-slate-500">{product.name}</p>
            </div>
            <a
              href="/cart"
              onClick={() => toast.dismiss(t.id)}
              className="ml-2 shrink-0 rounded-md bg-ink px-3 py-2 text-xs font-semibold text-white hover:bg-ink-soft"
            >
              Xem giỏ
            </a>
          </div>
        ), { duration: 3500 })
      }
      return ok
    },
    [run, user],
  )
  const updateQuantity = useCallback((productId, quantity) => run(() => cartApi.update(productId, quantity)), [run])
  const removeItem = useCallback((productId) => run(() => cartApi.remove(productId), 'Đã xóa sản phẩm khỏi giỏ hàng'), [run])
  const clearCart = useCallback(() => run(() => cartApi.clear()), [run])

  const value = useMemo(
    () => ({ cart, loading, busy, refresh, addItem, updateQuantity, removeItem, clearCart, setCart }),
    [cart, loading, busy, refresh, addItem, updateQuantity, removeItem, clearCart],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart phải được dùng bên trong CartProvider')
  return ctx
}
