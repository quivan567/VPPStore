import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { cartApi } from '../api'
import { errorMessage } from '../api/client'
import { trackEvent } from '../utils/tracking'

const CartContext = createContext(null)
const EMPTY = { items: [], totalQuantity: 0, totalAmount: 0 }

/**
 * Gio hang duoc backend luu trong HttpSession (theo de bai) - frontend chi hien thi va goi API.
 * KHONG luu gio hang vao localStorage / CSDL.
 */
export function CartProvider({ children }) {
  const [cart, setCart] = useState(EMPTY)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setCart(await cartApi.get())
    } catch {
      setCart(EMPTY)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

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
    (product, quantity = 1) => {
      trackEvent('add_to_cart', { productId: product.id, quantity })
      return run(() => cartApi.add(product.id, quantity), `Đã thêm "${product.name}" vào giỏ hàng`)
    },
    [run],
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
