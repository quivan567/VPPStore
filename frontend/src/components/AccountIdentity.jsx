import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil } from 'lucide-react'

export function AccountAvatar({ user, className = 'size-10 text-base' }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const url = user?.avatarUrl
  const initial = user?.fullName?.trim().slice(0, 1).toLocaleUpperCase('vi') || '?'

  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-blue-50 font-bold text-ink ${className}`}>
      {url && url !== failedUrl
        ? <img src={url} alt="" className="size-full object-cover" onError={() => setFailedUrl(url)} />
        : initial}
    </span>
  )
}

export default function AccountIdentity({ user, onEdit, wrapName = false }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <AccountAvatar user={user} />
      <div className="min-w-0">
        <p className={`text-sm font-semibold text-slate-800 ${wrapName ? 'wrap-anywhere' : 'truncate'}`}
          title={wrapName ? undefined : user?.fullName}>{user?.fullName}</p>
        <Link to="/account" onClick={onEdit} className="inline-flex min-h-7 items-center gap-1 rounded-sm text-xs font-medium text-slate-600 hover:text-ink hover:underline">
          <Pencil size={13} aria-hidden="true" /> Sửa hồ sơ
        </Link>
      </div>
    </div>
  )
}
