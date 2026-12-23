export default function Loading() {
  return (
    <div data-route-loading="true" className="min-h-screen bg-[#E3F2FD] px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-[1180px] rounded-[16px] border border-[#90CAF9] bg-[#FFFFFF] p-8 sm:p-12">
        <div className="h-5 w-40 rounded bg-[#E3F2FD] animate-pulse" />
        <div className="mt-4 h-9 w-2/3 rounded bg-[#E3F2FD] animate-pulse" />
        <div className="mt-3 h-4 w-1/2 rounded bg-[#EEF6FD] animate-pulse" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-44 rounded-[12px] border border-[#BBDEFB] bg-[#F5FAFF] animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
