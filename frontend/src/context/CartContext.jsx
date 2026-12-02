import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { cartApi } from '../api'
import { errorMessage } from '../api/client'
import ProductImage from '../components/ProductImage'
import { useAuth } from './AuthContext'
import { formatMoney } from '../utils/format'
import { trackEvent } from '../utils/tracking'

const CartContext = createContext(null)
const EMPTY = { items: [], totalQuantity: 0, totalAmount: 0 }
const MIN_ADD_FEEDBACK_MS = 350
const createCartScope = () => ({ operations: [], tail: null, revision: 0 })

async function addWithFeedback(request, startedAt) {
  try {
    return await request()
  } finally {
    const remaining = MIN_ADD_FEEDBACK_MS - (performance.now() - startedAt)
    if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining))
  }
}

/**
 * Giỏ hàng được lưu theo tài khoản đăng nhập.
 */
export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth()
  const [cart, setCart] = useState(EMPTY)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [operations, setOperations] = useState([])
  const cartScope = useRef(createCartScope())
  const userId = user?.id

  const refresh = useCallback(async ({ quiet = false } = {}) => {
    const scope = cartScope.current
    const revision = ++scope.revision
    if (!quiet) setLoading(true)
    try {
      const next = await cartApi.get()
      if (scope === cartScope.current && revision === scope.revision) {
        setCart(next)
        setLoadError(null)
      }
    } catch (error) {
      if (scope === cartScope.current && revision === scope.revision) setLoadError(errorMessage(error))
    } finally {
      if (scope === cartScope.current && revision === scope.revision) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    cartScope.current = createCartScope()
    setOperations([])
    setCart(EMPTY)
    setLoadError(null)
    toast.dismiss('cart-added', 'cart-added')
    if (userId == null) {
      setLoading(false)
      return
    }

    refresh()
  }, [authLoading, userId, refresh])

  const run = useCallback((operation, fn, onSuccess) => {
    const scope = cartScope.current
    const adding = operation.type === 'add'
    if (!adding && scope.operations.length > 0) return Promise.resolve(false)
    if (adding && scope.operations.some((queued) => queued.type === 'add' && queued.productId === operation.productId)) {
      return Promise.resolve(false)
    }
    scope.operations = [...scope.operations, operation]
    setOperations(scope.operations)
    const startedAt = performance.now()

    // Mỗi phản hồi là toàn bộ giỏ hàng, vì vậy xử lý các yêu cầu theo thứ tự bấm.
    const result = Promise.resolve(scope.tail).then(async () => {
      if (scope !== cartScope.current) return false
      try {
        const next = await (adding ? addWithFeedback(fn, startedAt) : fn())
        if (scope !== cartScope.current) return false
        scope.revision++
        setCart(next)
        setLoadError(null)
        setLoading(false)
        onSuccess?.(next)
        return true
      } catch (e) {
        if (scope === cartScope.current) toast.error(errorMessage(e))
        return false
      } finally {
        scope.operations = scope.operations.filter((queued) => queued !== operation)
        if (scope === cartScope.current) setOperations(scope.operations)
      }
    })
    scope.tail = result
    return result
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

      return run({ type: 'add', productId: product.id }, () => {
        trackEvent('add_to_cart', { productId: product.id, quantity })
        return cartApi.add(product.id, quantity)
      }, (next) => {
        const item = next.items.find((entry) => entry.productId === product.id)
        const addedProduct = item ?? product

        toast.custom(
          (t) => (
            <div
              className={`w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-blue-100 bg-white p-3.5 shadow-xl transition-opacity duration-200 motion-reduce:transition-none ${t.visible ? 'chat-pop pointer-events-auto' : 'pointer-events-none opacity-0'}`}
              aria-hidden={!t.visible}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 text-[#23418c]" role="status">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <p className="text-sm font-bold">
                    Đã thêm vào giỏ hàng
                    <span className="sr-only">. {addedProduct.name}, số lượng {quantity}. Giỏ hàng có {next.totalQuantity} sản phẩm.</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toast.dismiss(t.id, t.toasterId)}
                  tabIndex={t.visible ? 0 : -1}
                  className="-mr-1 grid size-7 shrink-0 place-items-center rounded-md text-slate-600 hover:bg-slate-100"
                  aria-label="Đóng thông báo giỏ hàng"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <ProductImage key={product.id} product={addedProduct} className="size-14 shrink-0 rounded-lg" emojiSize="text-xl" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium leading-snug text-slate-800">{addedProduct.name}</p>
                  <p className="mt-1 text-sm font-semibold text-[#23418c]">{formatMoney(item?.unitPrice ?? product.price)}</p>
                </div>
                <Link
                  to="/cart"
                  onClick={() => toast.dismiss(t.id, t.toasterId)}
                  tabIndex={t.visible ? 0 : -1}
                  className="shrink-0 rounded-md bg-[#23418c] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#1b3370]"
                >
                  Xem giỏ
                </Link>
              </div>
            </div>
          ),
          { id: 'cart-added', toasterId: 'cart-added', duration: 2000, removeDelay: 200 },
        )
      })
    },
    [run, user],
  )
  const updateQuantity = useCallback(
    (productId, quantity) => run({ type: 'update', productId }, () => cartApi.update(productId, quantity)),
    [run],
  )
  const removeItem = useCallback(
    (productId) => run({ type: 'remove', productId }, () => cartApi.remove(productId), () => toast.success('Đã xóa sản phẩm khỏi giỏ hàng')),
    [run],
  )
  const clearCart = useCallback(() => run({ type: 'clear' }, () => cartApi.clear()), [run])

  const value = useMemo(
    () => ({
      cart, loading, loadError,
      busy: operations.length > 0,
      pending: operations[0] ?? null,
      addingProductIds: new Set(operations.filter(({ type }) => type === 'add').map(({ productId }) => productId)),
      refresh, addItem, updateQuantity, removeItem, clearCart, setCart,
    }),
    [cart, loading, loadError, operations, refresh, addItem, updateQuantity, removeItem, clearCart],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart phải được dùng bên trong CartProvider')
  return ctx
}
