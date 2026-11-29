export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="h-11 bg-slate-50 border-b border-slate-200 px-4 flex items-center gap-4">
        <div className="h-3.5 w-28 bg-slate-200 rounded animate-pulse" />
        <div className="h-3.5 w-36 bg-slate-200 rounded animate-pulse" />
        <div className="h-3.5 w-24 bg-slate-200 rounded animate-pulse ml-auto" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-14 px-4 flex items-center gap-4">
            <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
            <div className="h-4 w-44 bg-slate-100 rounded animate-pulse" />
            <div className="h-4 w-20 bg-slate-100 rounded animate-pulse ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}
