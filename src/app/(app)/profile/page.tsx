'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { User, Flame, Ruler, Weight, Calendar, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const ProgressCharts = dynamic(() => import('@/components/progress-charts'), { ssr: false })

export default function ProfilePage() {
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [age, setAge] = useState('25')
  const [gender, setGender] = useState('male')
  const [bmr, setBmr] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch('/api/profile')
        const { data } = await res.json()
        if (data) {
          setHeight(data.height_cm?.toString() || '')
          setWeight(data.weight_kg?.toString() || '')
          setAge(data.age?.toString() || '25')
          setGender(data.gender || 'male')
          setBmr(data.bmr)
        }
      } catch (e) { console.error(e) }
      setFetching(false)
    }
    fetchProfile()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setSaved(false)
    try {
      const res = await fetch('/api/profile', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ height_cm: parseFloat(height), weight_kg: parseFloat(weight), age: parseInt(age), gender }),
      })
      const data = await res.json()
      if (data.bmr) setBmr(data.bmr)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/auth/login'
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center shadow-sm">
          <User className="w-5 h-5 text-violet-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Profile</h1>
          <p className="text-xs text-slate-500">Your body stats & BMR</p>
        </div>
      </div>

      {bmr && (
        <Card className="bg-violet-50 border-violet-200 shadow-sm">
          <CardContent className="pt-5 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-violet-200/50 flex items-center justify-center">
                <Flame className="w-6 h-6 text-violet-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Your Base Metabolic Rate</p>
                <p className="text-2xl font-bold text-slate-900">{bmr} <span className="text-sm font-medium text-slate-500">kcal/day</span></p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {fetching ? (
        <div className="flex items-center justify-center py-16"><div className="w-8 h-8 border-2 border-violet-200 border-t-violet-600 rounded-full animate-spin" /></div>
      ) : (
        <Card className="glass-card shadow-sm">
          <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold text-slate-700">Body Stats</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-600 flex items-center gap-1.5"><Ruler className="w-3.5 h-3.5" />Height (cm)</Label>
                  <Input type="number" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="175" className="bg-slate-50 border-slate-200 text-slate-900" required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-600 flex items-center gap-1.5"><Weight className="w-3.5 h-3.5" />Weight (kg)</Label>
                  <Input type="number" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="70" className="bg-slate-50 border-slate-200 text-slate-900" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-600 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />Age</Label>
                  <Input type="number" value={age} onChange={(e) => setAge(e.target.value)} placeholder="25" className="bg-slate-50 border-slate-200 text-slate-900" required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-600">Gender</Label>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setGender('male')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${gender === 'male' ? 'bg-violet-50 text-violet-700 border border-violet-200' : 'bg-slate-50 text-slate-500 border border-slate-200'}`}>Male</button>
                    <button type="button" onClick={() => setGender('female')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${gender === 'female' ? 'bg-violet-50 text-violet-700 border border-violet-200' : 'bg-slate-50 text-slate-500 border border-slate-200'}`}>Female</button>
                  </div>
                </div>
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-violet-600 hover:bg-violet-700 text-white font-medium shadow-sm transition-colors">
                {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</span> : saved ? '✓ Saved!' : 'Save Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="glass-card shadow-sm">
        <CardContent className="pt-5 pb-5">
          <div className="text-center space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">BMR Formula (Mifflin-St Jeor)</p>
              <p className="text-[11px] text-slate-400 font-mono">10 × weight + 6.25 × height − 5 × age {gender === 'male' ? '+ 5' : '− 161'}</p>
            </div>
            <div className="h-px bg-slate-100" />
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Daily Protein Target</p>
              <p className="text-[11px] text-slate-400 font-mono">
                {weight ? `${weight}kg × 1.6 = ${Math.round(parseFloat(weight) * 1.6)}g protein/day` : 'Set weight above'}
              </p>
              <p className="text-[10px] text-slate-400 mt-1">Standard recommendation for active individuals</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-3 text-sm font-medium text-red-500 hover:text-red-600 transition-colors">
        <LogOut className="w-4 h-4 flex-shrink-0" />Sign out
      </button>

      {/* Progress Charts */}
      <ProgressCharts />
    </div>
  )
}
