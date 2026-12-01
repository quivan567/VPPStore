import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Banknote, CreditCard, Loader2, TicketPercent, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { orderApi, paymentApi } from '../../api'
import CouponPickerModal from '../../components/CouponPickerModal'
import { redirectToVnpay } from '../../components/PayVnpayButton'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import ProductImage from '../../components/ProductImage'
import { Field, PageHeader, Spinner } from '../../components/ui'
import { formatMoney, PHONE_RE } from '../../utils/format'
import { trackEvent } from '../../utils/tracking'

export default function CheckoutPage() {
  const { user } = useAuth()
  const { cart, loading, refresh } = useCart()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    recipientName: user?.fullName ?? '',
    phone: user?.phone ?? '',
    shippingAddress: user?.address ?? '',
    note: '',
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [vnpayEnabled, setVnpayEnabled] = useState(false)
  const [couponInput, setCouponInput] = useState('')
  const [coupon, setCoupon] = useState(null)
  const [applyingCoupon, setApplyingCoupon] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [applyingCode, setApplyingCode] = useState(null)

  useEffect(() => {
    paymentApi
      .config()
      .then((c) => setVnpayEnabled(!!c.vnpayEnabled))
      .catch(() => setVnpayEnabled(false))
  }, [])

  if (loading) return <Spinner className="py-24" />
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

  const submit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    try {
      const order = await orderApi.checkout({
        recipientName: form.recipientName.trim(),
        phone: form.phone.trim(),
        shippingAddress: form.shippingAddress.trim(),
        note: form.note.trim(),
        paymentMethod,
        couponCode: coupon?.code || null,
      })
      trackEvent('purchase', { orderId: order.id, total: order.totalAmount, paymentMethod })
      setDone(true)
      await refresh() // backend da xoa gio hang
      if (paymentMethod === 'VNPAY') {
        try {
          toast.loading('Đang chuyển sang cổng VNPay...')
          await redirectToVnpay(order.id)
        } catch (err) {
          // Don da tao: dua khach toi chi tiet don de bam "Thanh toan lai"
          toast.dismiss()
          toast.error(errorMessage(err))
          navigate(`/account/orders/${order.id}`, { replace: true })
        }
        return
      }
      toast.success('Đặt hàng thành công!')
      navigate(`/order-success/${order.id}`, { replace: true, state: { order } })
    } catch (err) {
      setErrors(fieldErrors(err))
      toast.error(errorMessage(err))
      refresh()
    } finally {
      setSubmitting(false)
    }
  }

  const applyCouponCode = async (rawCode, { fromPicker = false } = {}) => {
    const code = rawCode.trim()
    if (!code) return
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
      setCoupon(null)
      setErrors((er) => ({ ...er, couponCode: errorMessage(err) }))
      toast.error(errorMessage(err))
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

  const payable = coupon?.payable ?? cart.totalAmount

  return (
    <div>
      <PageHeader title="Thanh toán" subtitle="Kiểm tra thông tin nhận hàng và xác nhận đặt hàng" />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_380px]" noValidate>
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
                icon={<CreditCard size={20} />}
                title="Thanh toán online qua VNPay"
                desc={
                  vnpayEnabled
                    ? 'Thẻ ATM nội địa, Internet Banking, QR, thẻ quốc tế. Bạn sẽ được chuyển sang cổng VNPay (môi trường sandbox).'
                    : 'Cửa hàng chưa cấu hình VNPay.'
                }
              />
            </div>
            {errors.paymentMethod && <p className="mt-2 text-xs text-red-600">{errors.paymentMethod}</p>}
          </section>
        </div>

        <aside className="lg:sticky lg:top-36 lg:self-start">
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
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-700">Mã giảm giá</p>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:underline"
                  onClick={() => setPickerOpen(true)}
                >
                  <TicketPercent size={16} /> Chọn mã giảm giá
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  className={`input ${errors.couponCode ? 'input-error' : ''}`}
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase())
                    setCoupon(null)
                  }}
                  placeholder="Nhập mã thủ công"
                  maxLength={30}
                />
                <button type="button" className="btn-secondary shrink-0" onClick={applyCoupon} disabled={applyingCoupon || !couponInput.trim()}>
                  {applyingCoupon && !applyingCode ? <Loader2 className="animate-spin" size={16} /> : 'Áp dụng'}
                </button>
              </div>
              {errors.couponCode && <p className="text-xs text-red-600">{errors.couponCode}</p>}
              {coupon && (
                <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  <span>
                    Đang dùng <strong className="font-mono">{coupon.code}</strong>
                  </span>
                  <button type="button" className="inline-flex items-center gap-1 text-xs font-medium hover:underline" onClick={clearCoupon}>
                    <X size={14} /> Bỏ mã
                  </button>
                </div>
              )}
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
            <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full py-3">
              {submitting && <Loader2 className="animate-spin" size={17} />}
              {paymentMethod === 'VNPAY' ? 'Đặt hàng và thanh toán VNPay' : 'Xác nhận đặt hàng'}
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
        applyingCode={applyingCode}
        onSelect={(code) => applyCouponCode(code, { fromPicker: true })}
      />
    </div>
  )
}

function PaymentOption({ value, selected, onSelect, icon, title, desc, disabled = false }) {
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
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${active ? 'bg-ink text-white' : 'bg-slate-100 text-slate-600'}`}>
        {icon}
      </span>
      <div>
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
    </button>
  )
}
