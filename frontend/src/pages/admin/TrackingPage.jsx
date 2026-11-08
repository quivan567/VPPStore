import { useState } from 'react'
import { Download, Eye, MessageCircle, MousePointerClick, Search, ShoppingBag, ShoppingCart, Sparkles, Trash2, Users } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import { ConfirmDialog, EmptyState, ErrorState, PageHeader, Spinner } from '../../components/ui'
import { formatDateTime } from '../../utils/format'
import { errorMessage } from '../../api/client'

const EVENT_LABEL = {
  page_view: 'Xem trang',
  view_product: 'Xem sản phẩm',
  search: 'Tìm kiếm',
  search_results: 'Kết quả tìm kiếm',
  add_to_cart: 'Thêm vào giỏ',
  purchase: 'Đặt hàng',
  chat_open: 'Mở chatbot',
  chat_message: 'Nhắn chatbot',
  login: 'Đăng nhập',
  register: 'Đăng ký',
  logout: 'Đăng xuất',
}

function describe(e) {
  const p = e.props ?? {}
  if (e.name === 'page_view') return p.path ?? e.path
  if (e.name === 'view_product') return p.name
  if (e.name === 'search' || e.name === 'search_results') return `"${p.term}"`
  if (e.name === 'add_to_cart') return `Sản phẩm #${p.productId} × ${p.quantity ?? 1}`
  if (e.name === 'purchase') return `Đơn #${p.orderId} - ${Number(p.total ?? 0).toLocaleString('vi-VN')}đ`
  if (e.name === 'chat_message') return `${p.length ?? 0} ký tự`
  return ''
}

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={22} />
      </span>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-xl font-bold text-slate-800">{value}</p>
      </div>
    </div>
  )
}

function BarList({ title, items, empty }) {
  const max = Math.max(...items.map((i) => i.value), 1)
  return (
    <section className="card p-5">
      <h2 className="mb-3 text-base font-semibold text-slate-800">{title}</h2>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">{empty}</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((i) => (
            <li key={i.label}>
              <div className="mb-1 flex justify-between gap-3 text-sm">
                <span className="truncate text-slate-700">{i.label}</span>
                <span className="font-medium text-slate-900">{i.value}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-blue-500" style={{ width: `${(i.value / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const RANGES = [
  { value: 0, label: 'Tất cả thời gian' },
  { value: 1, label: '24 giờ qua' },
  { value: 7, label: '7 ngày qua' },
  { value: 30, label: '30 ngày qua' },
]

export default function TrackingPage() {
  const [days, setDays] = useState(7)
  const [filter, setFilter] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const [busy, setBusy] = useState(false)

  const summary = useAsync(() => adminApi.trackingSummary({ days }), [days])
  const recentList = useAsync(() => adminApi.trackingEvents({ name: filter, size: 50 }), [filter])

  const reloadAll = () => {
    summary.reload()
    recentList.reload()
  }

  const addDemo = async () => {
    setBusy(true)
    try {
      const { created } = await adminApi.trackingDemo()
      reloadAll()
      toast.success(`Đã thêm ${created} sự kiện mẫu`)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const clearAll = async () => {
    setBusy(true)
    try {
      await adminApi.trackingClear()
      setConfirmClear(false)
      reloadAll()
      toast.success('Đã xóa dữ liệu tracking')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(recentList.data ?? [], null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'tracking-events.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  if (summary.loading && !summary.data) return <Spinner className="py-24" label="Đang tải thống kê..." />
  if (summary.error && !summary.data) return <ErrorState message={summary.error} onRetry={summary.reload} />

  const s = summary.data
  const recent = recentList.data ?? []
  const funnel = [
    { label: 'Xem sản phẩm', value: s.views },
    { label: 'Thêm vào giỏ', value: s.carts },
    { label: 'Đặt hàng', value: s.purchases },
  ]

  return (
    <div>
      <PageHeader
        title="Hành vi người dùng"
        subtitle="Thống kê các sự kiện được ghi lại trên trang bán hàng (User Tracking)"
        actions={
          <div className="flex flex-wrap gap-2">
            <select className="input w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Khoảng thời gian">
              {RANGES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <button type="button" className="btn-secondary" onClick={addDemo} disabled={busy}>
              <Sparkles size={16} /> Tạo dữ liệu mẫu
            </button>
            <button type="button" className="btn-secondary" onClick={exportJson} disabled={!recent.length}>
              <Download size={16} /> Xuất JSON
            </button>
            <button type="button" className="btn-secondary text-red-600" onClick={() => setConfirmClear(true)} disabled={busy}>
              <Trash2 size={16} /> Xóa
            </button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Phiên truy cập" value={s.sessions} tone="bg-blue-100 text-blue-600" />
        <StatCard icon={MousePointerClick} label="Lượt xem trang" value={s.pageViews} tone="bg-indigo-100 text-indigo-600" />
        <StatCard icon={Eye} label="Lượt xem sản phẩm" value={s.views} tone="bg-violet-100 text-violet-600" />
        <StatCard icon={Search} label="Lượt tìm kiếm" value={s.searches} tone="bg-amber-100 text-amber-600" />
        <StatCard icon={ShoppingCart} label="Thêm vào giỏ" value={s.carts} tone="bg-emerald-100 text-emerald-600" />
        <StatCard icon={ShoppingBag} label="Đặt hàng" value={s.purchases} tone="bg-rose-100 text-rose-600" />
        <StatCard icon={MessageCircle} label="Tin nhắn chatbot" value={s.chatMessages} tone="bg-sky-100 text-sky-600" />
        <StatCard icon={Sparkles} label="Tỉ lệ xem → mua" value={`${s.conversion}%`} tone="bg-teal-100 text-teal-600" />
      </div>

      {s.total === 0 ? (
        <div className="card mt-6">
          <EmptyState
            icon={MousePointerClick}
            title="Chưa có dữ liệu hành vi"
            description='Hãy duyệt trang bán hàng (xem sản phẩm, tìm kiếm, thêm giỏ...) rồi quay lại đây, hoặc bấm "Tạo dữ liệu mẫu".'
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
            <BarList title="Phễu mua hàng" items={funnel} empty="Chưa có dữ liệu" />
            <BarList title="Sản phẩm được xem nhiều" items={s.topProducts} empty="Chưa có lượt xem sản phẩm" />
            <BarList title="Từ khóa tìm kiếm phổ biến" items={s.topSearches} empty="Chưa có lượt tìm kiếm" />
            <BarList title="Trang được xem nhiều" items={s.topPages} empty="Chưa có dữ liệu" />
          </div>

          <section className="card mt-6 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
              <h2 className="text-base font-semibold text-slate-800">Sự kiện gần đây</h2>
              <select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Lọc theo loại sự kiện">
                <option value="">Tất cả sự kiện</option>
                {Object.entries(EVENT_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="th">Thời gian</th>
                    <th className="th">Sự kiện</th>
                    <th className="th">Chi tiết</th>
                    <th className="th">Phiên</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="td whitespace-nowrap text-slate-500">{formatDateTime(e.time)}</td>
                      <td className="td"><span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">{EVENT_LABEL[e.name] ?? e.name}</span></td>
                      <td className="td max-w-[320px] truncate">{describe(e)}</td>
                      <td className="td font-mono text-xs text-slate-400">{String(e.sessionId).slice(0, 8)}{e.userId ? ` · user #${e.userId}` : ''}</td>
                    </tr>
                  ))}
                  {recent.length === 0 && (
                    <tr>
                      <td colSpan={4} className="td py-8 text-center text-slate-400">Không có sự kiện nào</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="Xóa dữ liệu tracking"
        message="Toàn bộ sự kiện tracking đã lưu trong cơ sở dữ liệu sẽ bị xóa. Bạn chắc chắn chứ?"
        confirmText="Xóa"
        danger
        loading={busy}
        onClose={() => setConfirmClear(false)}
        onConfirm={clearAll}
      />
    </div>
  )
}
