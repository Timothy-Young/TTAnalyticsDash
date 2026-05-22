import { Sidebar } from '@/components/shared/Sidebar'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto p-4 pb-20 md:p-6 md:pb-6">{children}</main>
    </div>
  )
}
