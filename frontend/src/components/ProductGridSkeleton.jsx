export default function ProductGridSkeleton({ count, className }) {
  return (
    <div className={className} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-slate-200 bg-white motion-safe:animate-pulse">
          <div className="aspect-[4/3] bg-slate-100" />
          <div className="space-y-2.5 p-3">
            <div className="h-2.5 w-1/2 rounded bg-slate-100" />
            <div className="h-3 w-4/5 rounded bg-slate-100" />
            <div className="flex items-center justify-between">
              <div className="h-4 w-1/3 rounded bg-slate-100" />
              <div className="h-9 w-10 rounded-md bg-slate-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
