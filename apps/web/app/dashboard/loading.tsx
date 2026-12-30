export default function DashboardLoading() {
  const block = 'animate-pulse rounded-3xl bg-background-secondary-default'
  return (
    <div role="status" aria-label="Loading" className="mx-auto grid max-w-[1080px] gap-8 px-5 pt-6 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-16 lg:pt-10">
      <div className="flex flex-col gap-6">
        <div className={`${block} h-8 w-32`} />
        <div className={`${block} h-32`} />
      </div>
      <div className="flex flex-col gap-8">
        <div className={`${block} h-80`} />
        <div className={`${block} h-60`} />
      </div>
    </div>
  )
}
