import { Link } from 'react-router-dom'
import { Bell, ChevronRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import NotificationFeed from '../features/notifications/NotificationFeed'
import { useNotifications } from '../features/notifications/NotificationContext'
import { useHeaderPopover } from './useHeaderPopover'

export default function NotificationBell({ compact = false, activePanel, setActivePanel }) {
  const { user } = useAuth()
  const { unread } = useNotifications()
  const { open, close, wrapperProps, triggerProps } = useHeaderPopover('notifications', activePanel, setActivePanel)

  if (!user) return null

  return (
    <div {...wrapperProps} className="md:relative">
      <button
        type="button"
        {...triggerProps}
        className="store-header-action"
        aria-controls={open ? 'store-notifications' : undefined}
        aria-label={`Thông báo${unread > 0 ? ` (${unread} chưa đọc)` : ''}`}
        title={compact ? 'Thông báo' : undefined}
      >
        <span className="relative grid size-[22px] shrink-0 place-items-center" aria-hidden="true">
          <Bell size={22} />
          {unread > 0 && (
            <span className="store-header-count">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </span>
        {!compact && <span className="hidden min-w-0 truncate lg:block">Thông báo</span>}
      </button>


      {open && (
        <section
          id="store-notifications"
          aria-labelledby="store-notifications-title"
          className={`absolute top-full right-0 z-40 mt-1 w-[min(calc(100vw-2rem),24rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl ${compact ? 'max-md:fixed max-md:inset-x-4 max-md:top-[var(--store-header-nav-height)] max-md:w-auto' : ''}`}
        >
          <NotificationFeed compact onNavigate={close} />
          <Link to="/account/notifications" onClick={close} className="flex min-h-11 items-center justify-center gap-1 border-t border-slate-100 px-4 text-sm font-semibold text-ink hover:bg-blue-50">
            Xem tất cả thông báo <ChevronRight size={15} aria-hidden="true" />
          </Link>
        </section>
      )}
    </div>
  )
}
