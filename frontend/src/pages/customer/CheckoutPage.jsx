import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Banknote, Check, ChevronRight, Loader2, TicketPercent, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { orderApi, paymentApi } from '../../api'
import CouponPickerModal from '../../components/CouponPickerModal'
import { redirectToVnpay } from '../../components/PayVnpayButton'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import ProductImage from '../../components/ProductImage'
import { ErrorState, Field, PageHeader, Spinner } from '../../components/ui'
import { useAsync } from '../../components/useAsync'
import { formatMoney, PHONE_RE } from '../../utils/format'
import { trackEvent } from '../../utils/tracking'

export default function CheckoutPage() {
  const { user } = useAuth()
  const { cart, loading, loadError, refresh } = useCart()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    recipientName: user?.fullName ?? '',
    phone: user?.phone ?? '',
    shippingAddress: user?.address ?? '',
    note: '',
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const submitLock = useRef(false)
  const [done, setDone] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const paymentConfig = useAsync(() => paymentApi.config(), [])
  const vnpayEnabled = Boolean(paymentConfig.data?.vnpayEnabled)
  const [couponInput, setCouponInput] = useState('')
  const [coupon, setCoupon] = useState(null)
  const [priceNotice, setPriceNotice] = useState(null)
  const [applyingCoupon, setApplyingCoupon] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [applyingCode, setApplyingCode] = useState(null)

  if (loading) return <Spinner className="py-24" label="Đang chuẩn bị thanh toán…" />
  if (loadError && !done) return <ErrorState message={loadError} onRetry={() => refresh()} />
  // Gio hang trong (va chua vua dat hang xong) -> ve gio hang
  if (cart.items.length === 0 && !done) return <Navigate to="/cart" replace />

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const validate = () => {
    const er = {}
    if (!form.recipientName.trim()) er.recipientName = 'Vui lòng nhập họ tên người nhận'
    if (!PHONE_RE.test(form.phone.trim())) er.phone = 'Số điện thoại không hợp lệ (10-11 số, bắt đầu bằng 0)'
    if (!form.shippingAddress.trim()) er.shippingAddress = 'Vui lòng nhập địa chỉ giao hàng'
    setErrors(er)
    return Object.keys(er).length === 0
  }

  const payable = coupon?.payable ?? cart.totalAmount

  const submit = async (e) => {
    e.preventDefault()
    if (submitLock.current || done || applyingCoupon || !validate()) return
    submitLock.current = true
    setSubmitting(true)
    setPriceNotice(null)
    try {
      const order = await orderApi.checkout({
        recipientName: form.recipientName.trim(),
        phone: form.phone.trim(),
        shippingAddress: form.shippingAddress.trim(),
        note: form.note.trim(),
        paymentMethod,
        couponCode: coupon?.code || null,
        expectedTotal: payable,
      })
      trackEvent('purchase', { orderId: order.id, total: order.totalAmount, paymentMethod })
      setDone(true)
      void refresh({ quiet: true })
      if (paymentMethod === 'VNPAY') {
        try {
          await redirectToVnpay(order.id)
        } catch (err) {
          // Don da tao: dua khach toi chi tiet don de bam "Thanh toan lai"
          toast.error(errorMessage(err))
          navigate(`/account/orders/${order.id}`, { replace: true })
        }
        return
      }
      toast.success('Đặt hàng thành công!')
      navigate(`/order-success/${order.id}`, { replace: true, state: { order } })
    } catch (err) {
      const fields = fieldErrors(err)
      setErrors(fields)
      if (fields.expectedTotal) {
        setPriceNotice(fields.expectedTotal)
        await refresh({ quiet: true })
        if (coupon) {
          try {
            setCoupon(await orderApi.previewCoupon(coupon.code))
          } catch (quoteError) {
            setCoupon(null)
            setErrors({ couponCode: errorMessage(quoteError) })
          }
        }
      } else {
        if (fields.couponCode) setCoupon(null)
        toast.error(errorMessage(err))
        await refresh({ quiet: true })
      }
    } finally {
      submitLock.current = false
      setSubmitting(false)
    }
  }

  const applyCouponCode = async (rawCode, { fromPicker = false } = {}) => {
    const code = rawCode.trim()
    if (!code || applyingCoupon || submitting) return
    setApplyingCoupon(true)
    if (fromPicker) setApplyingCode(code)
    setErrors((er) => ({ ...er, couponCode: undefined }))
    try {
      const quote = await orderApi.previewCoupon(code)
      setCoupon(quote)
      setCouponInput(quote.code)
      toast.success(`Đã áp dụng mã ${quote.code}`)
      if (fromPicker) setPickerOpen(false)
    } catch (err) {
      setErrors((er) => ({ ...er, couponCode: errorMessage(err) }))
    } finally {
      setApplyingCoupon(false)
      setApplyingCode(null)
    }
  }

  const applyCoupon = () => applyCouponCode(couponInput)

  const clearCoupon = () => {
    setCoupon(null)
    setCouponInput('')
    setErrors((er) => ({ ...er, couponCode: undefined }))
  }

  return (
    <div>
      <PageHeader title="Thanh toán" subtitle="Kiểm tra thông tin nhận hàng và xác nhận đặt hàng" />
      <form onSubmit={submit} aria-busy={submitting || done} className="store-summary-grid" noValidate>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 text-base font-semibold text-slate-800">Thông tin nhận hàng</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Họ tên người nhận" required error={errors.recipientName}>
                <input className={`input ${errors.recipientName ? 'input-error' : ''}`} value={form.recipientName} onChange={set('recipientName')} />
              </Field>
              <Field label="Số điện thoại" required error={errors.phone}>
                <input className={`input ${errors.phone ? 'input-error' : ''}`} inputMode="tel" value={form.phone} onChange={set('phone')} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Địa chỉ giao hàng" required error={errors.shippingAddress}>
                  <input className={`input ${errors.shippingAddress ? 'input-error' : ''}`} value={form.shippingAddress} onChange={set('shippingAddress')} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Ghi chú đơn hàng">
                  <textarea className="input min-h-[80px]" value={form.note} onChange={set('note')} placeholder="Ví dụ: giao giờ hành chính, gọi trước khi giao..." maxLength={500} />
                </Field>
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 text-base font-semibold text-slate-800">Phương thức thanh toán</h2>
            <div className="space-y-3" role="radiogroup" aria-label="Phương thức thanh toán">
              <PaymentOption
                value="COD"
                selected={paymentMethod}
                onSelect={setPaymentMethod}
                icon={<Banknote size={20} />}
                title="Thanh toán khi nhận hàng (COD)"
                desc="Bạn kiểm tra hàng và thanh toán tiền mặt cho nhân viên giao hàng."
              />
              <PaymentOption
                value="VNPAY"
                selected={paymentMethod}
                onSelect={setPaymentMethod}
                disabled={!vnpayEnabled}
                logo="/payment/payment.png"
                title="Thanh toán online qua VNPay"
                desc={
                  paymentConfig.loading ? 'Đang kiểm tra khả dụng…'
                    : vnpayEnabled ? 'Thẻ ATM nội địa, Internet Banking, QR và thẻ quốc tế. Bạn sẽ được chuyển sang cổng VNPay để thanh toán.'
                      : 'Thanh toán qua VNPay hiện chưa khả dụng.'
                }
              />
            </div>
            {paymentConfig.error && (
              <button type="button" className="btn-ghost btn-sm mt-2" onClick={() => paymentConfig.reload()}>
                Kiểm tra lại VNPay
              </button>
            )}
            {errors.paymentMethod && <p className="mt-2 text-xs text-red-600">{errors.paymentMethod}</p>}
          </section>
        </div>

        <aside className="lg:sticky lg:top-[var(--store-header-clearance)] lg:self-start">
          <div className="card p-5">
            <h2 className="mb-4 text-base font-semibold text-slate-800">Đơn hàng ({cart.totalQuantity} sản phẩm)</h2>
            <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {cart.items.map((i) => (
                <li key={i.productId} className="flex items-center gap-3">
                  <ProductImage product={i} className="h-12 w-12 shrink-0 rounded-lg" emojiSize="text-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm text-slate-800">{i.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatMoney(i.unitPrice)} × {i.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">{formatMoney(i.subtotal)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              <div className="space-y-2 rounded-xl border border-blue-100 bg-linear-to-br from-blue-50 to-white p-3">
                <button
                  type="button"
                  className="flex min-h-10 w-full items-center gap-2.5 rounded-lg text-left text-sm font-semibold text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ink"
                  aria-haspopup="dialog"
                  disabled={submitting}
                  onClick={() => {
                    setErrors((previous) => ({ ...previous, couponCode: undefined }))
                    setPickerOpen(true)
                  }}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-ink shadow-sm"><TicketPercent size={18} aria-hidden="true" /></span>
                  <span className="flex-1">{coupon ? 'Đổi mã giảm giá' : 'Chọn mã giảm giá'}</span>
                  <ChevronRight size={17} aria-hidden="true" />
                </button>
                <div className="flex gap-2">
                  <input
                    className={`input min-w-0 ${errors.couponCode ? 'input-error' : ''}`}
                    aria-label="Nhập mã giảm giá"
                    aria-invalid={!!errors.couponCode}
                    aria-describedby={errors.couponCode ? 'checkout-coupon-error' : undefined}
                    value={couponInput}
                    disabled={applyingCoupon || submitting}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase())
                      setCoupon(null)
                      setErrors((previous) => ({ ...previous, couponCode: undefined }))
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        applyCoupon()
                      }
                    }}
                    placeholder="Nhập mã thủ công"
                    maxLength={30}
                  />
                  <button type="button" className="btn-secondary shrink-0" onClick={applyCoupon} disabled={applyingCoupon || submitting || !couponInput.trim()}>
                    {applyingCoupon && !applyingCode ? <Loader2 className="motion-safe:animate-spin" size={16} aria-label="Đang áp dụng mã" /> : 'Áp dụng'}
                  </button>
                </div>
                {errors.couponCode && <p id="checkout-coupon-error" role={pickerOpen ? undefined : 'alert'} className="text-xs text-red-700">{errors.couponCode}</p>}
                {coupon && (
                  <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                    <span className="flex min-w-0 flex-wrap items-center gap-x-1.5">
                      <Check size={15} className="shrink-0" aria-hidden="true" />
                      Đang dùng <strong className="font-mono">{coupon.code}</strong>
                    </span>
                    <button type="button" className="inline-flex shrink-0 items-center gap-1 text-xs font-medium hover:underline" disabled={applyingCoupon || submitting} onClick={clearCoupon}>
                      <X size={14} /> Bỏ mã
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Tạm tính</span>
                <span>{formatMoney(cart.totalAmount)}</span>
              </div>
              {coupon && (
                <div className="flex items-center justify-between text-sm text-emerald-700">
                  <span>Giảm ({coupon.code})</span>
                  <span>-{formatMoney(coupon.discount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">Tổng thanh toán</span>
                <span className="text-xl font-extrabold text-red-600">{formatMoney(payable)}</span>
              </div>
            </div>
            {priceNotice && <p role="alert" className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{priceNotice}</p>}
            <button type="submit" disabled={submitting || done || applyingCoupon} className="btn-primary mt-5 w-full py-3">
              {(submitting || done) && <Loader2 className="motion-safe:animate-spin" size={17} aria-hidden="true" />}
              {done && paymentMethod === 'VNPAY' ? 'Đang mở VNPay…'
                : submitting || done ? 'Đang xử lý đơn hàng…'
                  : paymentMethod === 'VNPAY' ? 'Đặt hàng và thanh toán VNPay' : 'Xác nhận đặt hàng'}
            </button>
            <Link to="/cart" className="btn-ghost mt-2 w-full">
              Quay lại giỏ hàng
            </Link>
          </div>
        </aside>
      </form>

      <CouponPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        applying={applyingCoupon}
        applyingCode={applyingCode}
        selectedCode={coupon?.code}
        applyError={errors.couponCode}
        onSelect={(code) => applyCouponCode(code, { fromPicker: true })}
      />
    </div>
  )
}

function PaymentOption({ value, selected, onSelect, icon, logo, title, desc, disabled = false }) {
  const active = selected === value
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      disabled={disabled}
      onClick={() => onSelect(value)}
      className={`flex w-full items-center gap-3 rounded-xl border-2 p-4 text-left transition ${
        active ? 'border-ink bg-paper' : 'border-slate-200 hover:border-slate-300'
      } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
    >
      <span className="grid w-20 shrink-0 place-items-center sm:w-24" aria-hidden="true">
        {logo ? (
          <img src={logo} alt="" width={667} height={207} className="block h-auto w-full" />
        ) : (
          <span className={`grid size-10 place-items-center rounded-full ${active ? 'bg-ink text-white' : 'bg-slate-100 text-slate-600'}`}>
            {icon}
          </span>
        )}
      </span>
      <div>
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
    </button>
  )
}
