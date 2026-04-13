'use client'
import { useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { Toaster } from 'sonner'
import Sidebar from '@/components/dashboard/shell/Sidebar'

type Role = 'manager' | 'serveur' | 'cuisine'

function getInitialRole(pathname: string): Role {
  if (pathname.startsWith('/cuisine')) return 'cuisine'
  if (pathname.startsWith('/serveur')) return 'serveur'
  return 'manager'
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [activeRole, setActiveRole] = useState<Role>(getInitialRole(pathname))

  function handleRoleChange(role: Role) {
    setActiveRole(role)
    router.push(`/${role}`)
  }

  return (
    <div className="flex h-screen bg-[#F7F8FA] overflow-hidden">
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#111828', color: 'white', border: '1px solid rgba(255,255,255,0.1)' },
        }}
      />
      <Sidebar activeRole={activeRole} onRoleChange={handleRoleChange} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
