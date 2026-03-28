'use client'

import { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { Card, CardContent } from '@/components/ui/card'
import DateNavigator from '@/components/date-navigator'
import { useAppData } from '@/lib/data-context'
import { Droplets, GlassWater, Bell, BellOff } from 'lucide-react'

const TOTAL_BOTTLES = 5
const BOTTLE_ML = 750
const GOAL_LITRES = 3.7

export default function WaterPage() {
  const { date, setDate, data, loading, invalidate } = useAppData()
  const [bottles, setBottles] = useState(0)
  const [saving, setSaving] = useState(false)
  const [initialized, setInitialized] = useState(false)
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushLoading, setPushLoading] = useState(false)

  // Sync bottles from shared data
  useEffect(() => {
    if (data && !initialized) {
      setBottles(data.summary?.bottlesConsumed || 0)
      setInitialized(true)
    } else if (data) {
      setBottles(data.summary?.bottlesConsumed || 0)
    }
  }, [data, initialized])

  // Reset initialization on date change
  useEffect(() => {
    setInitialized(false)
  }, [date])

  // Check if push is already enabled
  useEffect(() => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      navigator.serviceWorker.getRegistration().then(reg => {
        if (reg) {
          reg.pushManager.getSubscription().then(sub => {
            setPushEnabled(!!sub)
          })
        }
      })
    }
  }, [])

  async function togglePushNotifications() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      alert('Push notifications are not supported in this browser.')
      return
    }
    setPushLoading(true)
    try {
      if (pushEnabled) {
        const reg = await navigator.serviceWorker.getRegistration()
        const sub = await reg?.pushManager.getSubscription()
        if (sub) await sub.unsubscribe()
        setPushEnabled(false)
      } else {
        const reg = await navigator.serviceWorker.register('/sw.js')
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
        })
        await fetch('/api/push-subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription: sub.toJSON() }),
        })
        setPushEnabled(true)
      }
    } catch (e) {
      console.error('Push toggle error:', e)
      alert('Failed to toggle push notifications. Please check browser permissions.')
    }
    setPushLoading(false)
  }

  async function toggleBottle(index: number) {
    const newBottles = index + 1 === bottles ? index : index + 1
    setBottles(newBottles)
    setSaving(true)

    try {
      await fetch('/api/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bottles: newBottles, date: format(date, 'yyyy-MM-dd') }),
      })
      invalidate()
    } catch (e) {
      console.error('Failed to save water:', e)
    }
    setSaving(false)
  }

  const litres = bottles * (BOTTLE_ML / 1000)
  const percentage = Math.min(100, Math.round((litres / GOAL_LITRES) * 100))

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center shadow-sm">
          <Droplets className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Water Tracker</h1>
          <p className="text-xs text-slate-500">Stay hydrated — 750ml per bottle</p>
        </div>
      </div>

      <DateNavigator date={date} onDateChange={setDate} />

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <Card className="glass-card shadow-sm">
            <CardContent className="pt-8 pb-8">
              <div className="flex flex-col items-center">
                <div className="relative w-48 h-48">
                  <svg className="w-48 h-48 -rotate-90" viewBox="0 0 200 200">
                    <circle cx="100" cy="100" r="85" fill="none" stroke="currentColor" strokeWidth="12" className="text-slate-100" />
                    <circle cx="100" cy="100" r="85" fill="none" stroke="url(#waterGradient)" strokeWidth="12" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 85}`}
                      strokeDashoffset={`${2 * Math.PI * 85 * (1 - percentage / 100)}`}
                      className="transition-all duration-700 ease-out"
                    />
                    <defs>
                      <linearGradient id="waterGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#22d3ee" />
                        <stop offset="100%" stopColor="#3b82f6" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Droplets className="w-6 h-6 text-cyan-500 mb-1" />
                    <p className="text-3xl font-bold text-slate-900">{litres.toFixed(2)}L</p>
                    <p className="text-sm text-slate-500">of {GOAL_LITRES}L goal</p>
                    <p className="text-xs text-cyan-600 font-medium mt-1">{percentage}%</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card shadow-sm">
            <CardContent className="pt-5 pb-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-slate-600 font-medium">Tap bottles to track</span>
                <span className="text-xs text-slate-400">{saving ? 'Saving...' : ''}</span>
              </div>
              <div className="flex items-center justify-center gap-3">
                {Array.from({ length: TOTAL_BOTTLES }).map((_, i) => {
                  const isFilled = i < bottles
                  return (
                    <button key={i} onClick={() => toggleBottle(i)}
                      className={`relative group transition-all duration-300 ease-out ${isFilled ? 'scale-105' : 'scale-100 hover:scale-105'}`}
                    >
                      <div className={`w-14 h-20 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all duration-300
                        ${isFilled ? 'bg-gradient-to-b from-cyan-50 to-blue-50 border-cyan-200 shadow-sm' : 'bg-slate-50 border-slate-200 hover:border-slate-300'}`}
                      >
                        <GlassWater className={`w-6 h-6 transition-colors duration-300 ${isFilled ? 'text-cyan-500' : 'text-slate-400'}`} />
                        <span className={`text-[10px] font-medium transition-colors duration-300 ${isFilled ? 'text-cyan-600' : 'text-slate-400'}`}>750ml</span>
                      </div>
                      {isFilled && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-cyan-500 rounded-full flex items-center justify-center shadow-sm">
                          <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-slate-500">{bottles} of {TOTAL_BOTTLES} bottles</span>
                  <span className="text-xs font-medium text-cyan-600">{litres.toFixed(2)}L / {GOAL_LITRES}L</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Push Notification Toggle */}
          <Card className="glass-card shadow-sm">
            <CardContent className="pt-5 pb-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${pushEnabled ? 'bg-cyan-100' : 'bg-slate-100'}`}>
                    {pushEnabled ? <Bell className="w-5 h-5 text-cyan-600" /> : <BellOff className="w-5 h-5 text-slate-400" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">Water Reminders</p>
                    <p className="text-xs text-slate-400">{pushEnabled ? 'Reminders active' : 'Get notified to stay hydrated'}</p>
                  </div>
                </div>
                <button
                  onClick={togglePushNotifications}
                  disabled={pushLoading}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${pushEnabled ? 'bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-500' : 'bg-cyan-500 text-white hover:bg-cyan-600 shadow-sm'}`}
                >
                  {pushLoading ? '...' : pushEnabled ? 'Disable' : 'Enable'}
                </button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
