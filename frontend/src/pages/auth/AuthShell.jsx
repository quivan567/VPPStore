import { Link } from 'react-router-dom'
import { PenLine } from 'lucide-react'
import { SHOP_NAME } from '../../utils/constants'

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow">
            <PenLine size={22} />
          </span>
          <span className="text-2xl font-extrabold tracking-tight text-slate-800">
            VPP<span className="text-blue-600"> Store</span>
          </span>
        </Link>
        <div className="card p-6 shadow-lg sm:p-8">
          <h1 className="text-xl font-bold text-slate-800">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <p className="mt-5 text-center text-sm text-slate-600">{footer}</p>}
        <p className="mt-4 text-center text-xs text-slate-400">{SHOP_NAME}</p>
      </div>
    </div>
  )
}
