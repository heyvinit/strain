import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import BottomNav from '@/components/BottomNav'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <div className="min-h-screen bg-background-full pb-32">
      {children}
      <BottomNav />
    </div>
  )
}
