import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Pause, Play } from 'lucide-react'

export default function AuthShell({ title, subtitle, children, footer, wide = false }) {
  const [motionPaused, setMotionPaused] = useState(false)
  const motionLabel = motionPaused ? 'Tiếp tục hiệu ứng nền' : 'Tạm dừng hiệu ứng nền'

  return (
    <>
      <nav className="mx-auto flex w-full max-w-7xl items-center gap-2 px-4 py-3 text-sm text-slate-600" aria-label="Đường dẫn">
        <Link to="/" className="hover:text-ink hover:underline">Trang chủ</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span className="font-semibold text-ink" aria-current="page">{title}</span>
      </nav>

      <section className="auth-stage relative isolate grid flex-1 place-items-center overflow-hidden px-4 pt-12 pb-8 sm:py-12" aria-labelledby="auth-title" data-motion-paused={motionPaused}>
        <button
          type="button"
          onClick={() => setMotionPaused((paused) => !paused)}
          className="absolute top-2.5 right-4 grid size-8 place-items-center rounded-full border border-white/75 bg-white/65 text-ink hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:hidden sm:top-4 sm:right-6"
          aria-label={motionLabel}
          title={motionLabel}
        >
          {motionPaused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
        </button>
        <div className={`auth-panel relative w-full rounded-3xl border border-white/80 px-5 py-7 shadow-[0_20px_56px_-28px_rgba(35,65,140,0.35)] sm:px-9 sm:py-9 ${wide ? 'max-w-xl' : 'max-w-md'}`}>
          <h1 id="auth-title" className="text-center text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-center text-sm leading-relaxed text-slate-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-5 border-t border-slate-200 pt-4 text-center text-sm text-slate-600">{footer}</div>}
        </div>
      </section>
    </>
  )
}
