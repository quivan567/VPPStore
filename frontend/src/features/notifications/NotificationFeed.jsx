import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, ChevronRight, CreditCard, Loader2, Package, RefreshCw } from 'lucide-react'
import { EmptyState, ErrorState, Spinner } from '../../components/ui'
import { formatDateTime } from '../../utils/format'
import { useNotifications } from './NotificationContext'

const TYPE_STYLE = {
  ORDER_PLACED: { icon: Package, color: 'bg-blue-100 text-blue-800' },
  PAYMENT_SUCCESS: { icon: CreditCard, color: 'bg-emerald-100 text-emerald-800' },
  ORDER_STATUS: { icon: RefreshCw, color: 'bg-indigo-100 text-indigo-800' },
}
const DEFAULT_STYLE = { icon: Bell, color: 'bg-slate-100 text-slate-600' }

export default function NotificationFeed({ compact = false, onNavigate }) {
  const navigate = useNavigate()
  const { items, unread, loadError, loadList, showFeed, markAll, markRead, markingAll, openingId } = useNotifications()
  const loading = items === null && !loadError
  const updating = markingAll || openingId !== null

  useEffect(showFeed, [showFeed])

  const openItem = async (item) => {
    if (updating) return
    await markRead(item)
    onNavigate?.()
    navigate(item.orderId ? `/account/orders/${item.orderId}` : '/account/orders')
  }

  return (
    <>
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-slate-100 px-4 py-3">
        {compact
          ? <h2 id="store-notifications-title" className="font-semibold text-ink">Thông báo</h2>
          : <p className="text-sm font-medium text-slate-600">{loading || loadError ? 'Tất cả thông báo' : `${unread} thông báo chưa đọc`}</p>}
        {unread > 0 && (
          <button
            type="button"
            onClick={markAll}
            disabled={updating || loading || loadError}
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-ink hover:bg-blue-100 disabled:opacity-50"
          >
            {markingAll ? <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" /> : <CheckCheck size={15} aria-hidden="true" />}
            {markingAll ? 'Đang đánh dấu…' : 'Đọc tất cả'}
          </button>
        )}
      </header>

      <div className={compact ? 'max-h-[min(24rem,55dvh)] overflow-y-auto overscroll-contain' : 'min-h-52'} aria-busy={loading}>
        {loading ? (
          <Spinner label="Đang tải thông báo…" />
        ) : loadError ? (
          <ErrorState message="Chưa tải được thông báo." onRetry={loadList} />
        ) : items.length === 0 ? (
          <EmptyState icon={Bell} title="Chưa có thông báo nào" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => {
              const { icon: Icon, color } = TYPE_STYLE[item.type] ?? DEFAULT_STYLE
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => openItem(item)}
                    disabled={updating}
                    aria-busy={openingId === item.id}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-blue-100/65 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${item.read ? 'bg-white' : 'bg-blue-50'}`}
                  >
                    <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${color}`}>
                      <Icon size={17} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block wrap-anywhere text-sm ${item.read ? 'font-medium text-slate-700' : 'font-semibold text-slate-900'}`}>
                        {item.title}
                      </span>
                      <span className={`mt-0.5 block wrap-anywhere leading-relaxed text-slate-600 ${compact ? 'text-xs' : 'text-sm'}`}>{item.message}</span>
                      <span className="mt-1 block text-xs text-slate-600">{formatDateTime(item.createdAt)}</span>
                    </span>
                    {!item.read && (
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-blue-600">
                        <span className="sr-only">Chưa đọc</span>
                      </span>
                    )}
                    {openingId === item.id
                      ? <Loader2 size={16} className="mt-1 shrink-0 text-ink motion-safe:animate-spin" aria-hidden="true" />
                      : <ChevronRight size={16} className="mt-1 shrink-0 text-slate-500" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}
