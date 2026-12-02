export default function ProductGridSkeleton({ count, className }) {
  return (
    <div className={className} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-slate-200 bg-white motion-safe:animate-pulse">
          <div className="border-b border-slate-100">
            <div className="aspect-[4/3] bg-slate-100" />
          </div>
          <div className="px-2.5 pt-2.5 pb-2.5 sm:px-3 sm:pt-3 sm:pb-3">
            <div className="flex h-4 items-center"><div className="h-2.5 w-1/2 rounded bg-slate-100" /></div>
            <div className="mt-0.5 h-10 space-y-2 py-1">
              <div className="h-3 w-4/5 rounded bg-slate-100" />
              <div className="h-3 w-2/3 rounded bg-slate-100" />
            </div>
            <div className="flex h-7 items-center pt-1 sm:h-8"><div className="h-4 w-1/3 rounded bg-slate-100" /></div>
            <div className="mt-2 h-10 w-10 rounded-lg bg-slate-100 min-[420px]:w-28" />
          </div>
        </div>
      ))}
    </div>
  )
}
