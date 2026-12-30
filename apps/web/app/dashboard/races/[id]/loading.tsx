export default function RaceDetailLoading() {
  const block = 'animate-pulse rounded-3xl bg-background-secondary-default'
  return (
    <div role="status" aria-label="Loading" className="mx-auto flex max-w-[680px] flex-col gap-3 px-5 pt-4">
      <div className={`${block} h-10 w-32`} />
      <div className={`${block} h-80`} />
      <div className={`${block} h-32`} />
    </div>
  )
}
