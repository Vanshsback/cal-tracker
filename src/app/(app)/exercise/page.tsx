'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import DateNavigator from '@/components/date-navigator'
import { useAppData } from '@/lib/data-context'
import { Dumbbell, Sparkles, Plus, AlertCircle, Timer, Flame, Footprints, Trash2 } from 'lucide-react'

const wColors: Record<string, string> = {
  push: 'bg-blue-50 text-blue-600 border-blue-200',
  pull: 'bg-purple-50 text-purple-600 border-purple-200',
  legs: 'bg-green-50 text-green-600 border-green-200',
  'full body': 'bg-amber-50 text-amber-600 border-amber-200',
  cardio: 'bg-red-50 text-red-600 border-red-200',
  manual: 'bg-slate-100 text-slate-600 border-slate-200',
  none: 'bg-slate-100 text-slate-600 border-slate-200',
}

export default function ExercisePage() {
  const { date, setDate, data, loading: fetching, invalidate } = useAppData()
  const [input, setInput] = useState('')
  const [manualGymCal, setManualGymCal] = useState('')
  const [manualTreadmillCal, setManualTreadmillCal] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [lastResult, setLastResult] = useState<{ workoutType: string; strengthMinutes: number; treadmillMinutes: number; caloriesBurnt: number } | null>(null)

  const logs = data?.exerciseLogs ?? []
  const totalBurnt = logs.reduce((s, l) => s + (l.calories_burnt || 0), 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const gymCal = manualGymCal ? parseInt(manualGymCal) : 0
    const treadmillCal = manualTreadmillCal ? parseInt(manualTreadmillCal) : 0
    const totalManual = gymCal + treadmillCal
    if (!input.trim() && totalManual === 0) return
    setLoading(true); setError(''); setLastResult(null)
    try {
      const res = await fetch('/api/parse-exercise', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: input.trim() || null, manualCalories: totalManual > 0 ? totalManual : null, date: format(date, 'yyyy-MM-dd') }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed'); setLoading(false); return }
      setLastResult({ workoutType: data.workoutType, strengthMinutes: data.strengthMinutes, treadmillMinutes: data.treadmillMinutes, caloriesBurnt: data.caloriesBurnt })
      setInput(''); setManualGymCal(''); setManualTreadmillCal(''); invalidate()
    } catch { setError('Network error') }
    setLoading(false)
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/delete-log?id=${id}&type=exercise`, { method: 'DELETE' })
      if (res.ok) invalidate()
    } catch { /* ignore */ }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shadow-sm">
          <Dumbbell className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Exercise Logger</h1>
          <p className="text-xs text-slate-500">Track workouts & calories burnt</p>
        </div>
      </div>
      <DateNavigator date={date} onDateChange={setDate} />
      <div className="glass-card flex items-center justify-between p-4 shadow-sm">
        <span className="text-sm font-medium text-slate-500">Total burnt today</span>
        <span className="text-xl font-bold text-blue-600">{totalBurnt} <span className="text-sm font-medium text-slate-400">kcal</span></span>
      </div>

      <Card className="glass-card shadow-sm">
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-slate-700">Describe your workout</Label>
              <div className="relative">
                <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder='e.g. "45 mins legs + 20 mins treadmill incline"' className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 pr-10 h-12" disabled={loading} />
                <Sparkles className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              </div>
            </div>

            <div className="flex items-center gap-3"><div className="flex-1 h-px bg-slate-200" /><span className="text-xs font-medium text-slate-400 uppercase tracking-wider">or enter manually</span><div className="flex-1 h-px bg-slate-200" /></div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5 text-blue-500" />Gym (kcal)
                </Label>
                <Input type="number" value={manualGymCal} onChange={(e) => setManualGymCal(e.target.value)} placeholder="e.g. 300" className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 h-11" disabled={loading} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                  <Footprints className="w-3.5 h-3.5 text-green-500" />Treadmill (kcal)
                </Label>
                <Input type="number" value={manualTreadmillCal} onChange={(e) => setManualTreadmillCal(e.target.value)} placeholder="e.g. 150" className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 h-11" disabled={loading} />
              </div>
            </div>

            {(manualGymCal || manualTreadmillCal) && (
              <div className="bg-blue-50 rounded-lg p-2.5 text-center">
                <span className="text-sm font-semibold text-blue-700">Total: {(parseInt(manualGymCal || '0') + parseInt(manualTreadmillCal || '0'))} kcal</span>
              </div>
            )}

            <Button type="submit" disabled={loading || (!input.trim() && !manualGymCal && !manualTreadmillCal)} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm transition-colors">
              {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Parsing...</span> : <span className="flex items-center gap-2"><Plus className="w-4 h-4" />Log Exercise</span>}
            </Button>
          </form>
          {error && <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2"><AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" /><p className="text-sm text-red-500">{error}</p></div>}
        </CardContent>
      </Card>

      {lastResult && (
        <Card className="bg-blue-50 border-blue-200 shadow-sm">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-blue-700 flex items-center gap-2"><Sparkles className="w-4 h-4" />Workout Summary</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2"><Dumbbell className="w-4 h-4 text-slate-400" /><div><p className="text-xs text-slate-500">Type</p><Badge className={wColors[lastResult.workoutType] || wColors.none}>{lastResult.workoutType}</Badge></div></div>
              <div className="flex items-center gap-2"><Flame className="w-4 h-4 text-slate-400" /><div><p className="text-xs text-slate-500">Burnt</p><p className="text-sm font-bold text-blue-600">{lastResult.caloriesBurnt} kcal</p></div></div>
              <div className="flex items-center gap-2"><Timer className="w-4 h-4 text-slate-400" /><div><p className="text-xs text-slate-500">Strength</p><p className="text-sm font-medium text-slate-900">{lastResult.strengthMinutes} min</p></div></div>
              <div className="flex items-center gap-2"><Footprints className="w-4 h-4 text-slate-400" /><div><p className="text-xs text-slate-500">Treadmill</p><p className="text-sm font-medium text-slate-900">{lastResult.treadmillMinutes} min</p></div></div>
            </div>
          </CardContent>
        </Card>
      )}

      {fetching ? (
        <div className="flex items-center justify-center py-8"><div className="w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>
      ) : logs.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-slate-600">Today&apos;s Workouts</h3>
          {logs.map((log) => (
            <Card key={log.id} className="glass-card shadow-sm">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 mr-3">
                    <Badge className={wColors[log.workout_type] || wColors.none}>{log.workout_type}</Badge>
                    <p className="text-sm font-medium text-slate-900 mt-1">{log.raw_input || 'Manual entry'}</p>
                    <div className="flex gap-3 mt-2 text-[11px] font-medium text-slate-500">
                      {log.strength_minutes > 0 && <span className="flex items-center gap-1"><Timer className="w-3 h-3 text-slate-400" />{log.strength_minutes}m strength</span>}
                      {log.treadmill_minutes > 0 && <span className="flex items-center gap-1"><Footprints className="w-3 h-3 text-slate-400" />{log.treadmill_minutes}m treadmill</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-blue-600">{log.calories_burnt} kcal</span>
                    <button onClick={() => handleDelete(log.id)} className="text-slate-400 hover:text-red-500 transition-colors p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Dumbbell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-500">No workouts logged today</p>
          <p className="text-xs text-slate-400 mt-1">Describe your workout above</p>
        </div>
      )}
    </div>
  )
}
