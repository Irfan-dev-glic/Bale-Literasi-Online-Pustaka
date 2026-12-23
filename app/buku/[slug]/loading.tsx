export default function BookDetailLoading() {
  return (
    <div data-route-loading="true" className="min-h-screen bg-[#E3F2FD] px-0 sm:px-4 sm:py-5 lg:px-6">
      <div className="mx-auto max-w-[1180px] overflow-hidden border-y border-[#90CAF9] bg-[#FFFFFF] sm:rounded-[16px] sm:border">
        <div className="border-b border-[#BBDEFB] bg-[#F5FAFF] px-4 py-3 sm:px-8">
          <div className="h-4 w-56 rounded bg-[#E3F2FD] animate-pulse" />
        </div>
        <div className="grid gap-8 px-4 py-7 sm:px-8 sm:py-9 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <div className="mx-auto h-72 max-w-[240px] rounded-[4px] bg-[#EEF6FD] animate-pulse" />
          </div>
          <div className="lg:col-span-9 space-y-4">
            <div className="h-10 w-3/4 rounded bg-[#E3F2FD] animate-pulse" />
            <div className="h-5 w-48 rounded bg-[#EEF6FD] animate-pulse" />
            <div className="h-28 w-full rounded bg-[#F5FAFF] animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
