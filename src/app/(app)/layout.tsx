'use client'

import BottomNav from '@/components/bottom-nav'
import { DataProvider } from '@/lib/data-context'
import { OnboardingWrapper } from '@/components/onboarding-wrapper'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <DataProvider>
      <div className="min-h-screen bg-transparent">
        <main className="max-w-[480px] mx-auto px-4 pt-6 pb-24">
          {children}
        </main>
        <BottomNav />
        <OnboardingWrapper />
      </div>
    </DataProvider>
  )
}
