/** Shown only on a first visit or hard refresh, while the first page's data is on its way. */
export function FirstLoadSkeleton() {
  return (
    <div className="min-h-screen bg-white" role="status" aria-label="Loading the store">
      <div className="flex h-16 items-center justify-center border-b border-slate-100">
        <div className="h-4 w-36 animate-pulse bg-slate-100" />
      </div>
      <div className="aspect-[4/5] w-full animate-pulse bg-slate-100 sm:aspect-[21/9]" />
      <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-3 px-4 py-8 sm:px-6 md:grid-cols-4 lg:px-10">
        {[0, 1, 2, 3].map((item) => (
          <div key={item}>
            <div className="aspect-[3/4] animate-pulse bg-slate-100" />
            <div className="mt-3 h-3 w-3/4 animate-pulse bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
