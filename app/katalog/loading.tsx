export default function KatalogLoading() {
  return (
    <div data-route-loading="true" className="min-h-screen bg-[#E3F2FD] px-0 sm:px-4 sm:py-5 lg:px-6">
      <div className="mx-auto max-w-[1180px] overflow-hidden border-y border-[#90CAF9] bg-[#FFFFFF] sm:rounded-[16px] sm:border">
        <div className="border-b border-[#BBDEFB] bg-[#F5FAFF] px-4 py-6 sm:px-8 sm:py-7">
          <div className="h-4 w-32 rounded bg-[#E3F2FD] animate-pulse" />
          <div className="mt-2 h-8 w-64 rounded bg-[#E3F2FD] animate-pulse" />
          <div className="mt-2 h-4 w-96 max-w-full rounded bg-[#EEF6FD] animate-pulse" />
        </div>
        <div className="px-4 py-6 sm:px-8 sm:py-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-64 rounded-[12px] border border-[#BBDEFB] bg-[#F5FAFF] animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
