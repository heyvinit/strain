import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import BottomNav from '@/components/BottomNav'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <div className="min-h-dvh bg-background-full pb-[calc(7rem+env(safe-area-inset-bottom))]">
      {children}
      <BottomNav />
    </div>
  )
}
