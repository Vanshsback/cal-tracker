'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import DateNavigator from '@/components/date-navigator'
import { useAppData } from '@/lib/data-context'
import { UtensilsCrossed, Sparkles, Trash2, Plus, AlertCircle } from 'lucide-react'

interface ParsedItem { name: string; quantity: string; calories: number; protein_g: number }

export default function FoodPage() {
  const { date, setDate, data, loading: fetchingLogs, invalidate } = useAppData()
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [lastParsed, setLastParsed] = useState<ParsedItem[] | null>(null)
  const [error, setError] = useState('')

  const foodLogs = data?.foodLogs ?? []
  const bmr = data?.summary?.bmr ?? 0
  const totalToday = foodLogs.reduce((sum, log) => sum + (log.total_calories || 0), 0)
  const totalProteinToday = foodLogs.reduce((sum, log) => sum + (log.total_protein || 0), 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim()) return
    setLoading(true); setError(''); setLastParsed(null)
    try {
      const res = await fetch('/api/parse-food', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: input.trim(), date: format(date, 'yyyy-MM-dd') }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed to parse food'); return }
      if (data.aiError) setError('AI could not parse the food. The log was saved but calories may be inaccurate.')
      setLastParsed(data.parsedItems)
      setInput('')
      invalidate()
    } catch (e) { console.error('Submit error:', e); setError('Network error. Please try again.') }
    setLoading(false)
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/delete-log?id=${id}&type=food`, { method: 'DELETE' })
      if (res.ok) invalidate()
    } catch (e) { console.error('Delete error:', e) }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center shadow-sm">
          <UtensilsCrossed className="w-5 h-5 text-orange-500" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Food Logger</h1>
          <p className="text-xs text-slate-500">AI-powered calorie tracking</p>
        </div>
      </div>

      <DateNavigator date={date} onDateChange={setDate} />

      <div className="glass-card p-4 flex items-center justify-between shadow-sm">
        <span className="text-sm font-medium text-slate-500">Today&apos;s total</span>
        <div className="text-right">
          <span className="text-xl font-bold text-orange-500">{totalToday}</span>
          <span className="text-sm text-slate-400 ml-1">/ {bmr || '—'} kcal</span>
          <span className="text-xs text-slate-400 ml-2">·</span>
          <span className="text-sm font-bold text-emerald-500 ml-2">{totalProteinToday.toFixed(1)}g</span>
          <span className="text-xs text-slate-400 ml-0.5">protein</span>
        </div>
      </div>

      <Card className="glass-card shadow-sm">
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder='e.g. "6 eggs + 1 amul cheese slice"' className="bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 pr-10 h-12" disabled={loading} />
              <Sparkles className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            </div>
            <Button type="submit" disabled={loading || !input.trim()} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-medium shadow-sm transition-colors">
              {loading ? (
                <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Parsing with AI...</span>
              ) : (
                <span className="flex items-center gap-2"><Plus className="w-4 h-4" />Log Food</span>
              )}
            </Button>
          </form>
          {error && (
            <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-500">{error}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {lastParsed && lastParsed.length > 0 && (
        <Card className="bg-orange-50/50 border-orange-200 shadow-sm overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-orange-600 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />AI Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {lastParsed.map((item, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-orange-200/50 last:border-0">
                  <div>
                    <p className="text-sm text-slate-900 capitalize">{item.name}</p>
                    <p className="text-[11px] text-slate-500">{item.quantity}</p>
                  </div>
                  <span className="text-sm font-semibold text-orange-600">{item.calories} kcal · {item.protein_g || 0}g</span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 mt-2 border-t border-orange-200">
                <span className="text-sm font-medium text-slate-700">Total</span>
                <span className="text-lg font-bold text-orange-600">
                  {lastParsed.reduce((s, i) => s + i.calories, 0)} kcal · {lastParsed.reduce((s, i) => s + (i.protein_g || 0), 0).toFixed(1)}g protein
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {fetchingLogs ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 border-2 border-orange-200 border-t-orange-500 rounded-full animate-spin" />
        </div>
      ) : foodLogs.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-slate-600">Today&apos;s Logs</h3>
          {foodLogs.map((log) => (
            <Card key={log.id} className="glass-card shadow-sm">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 mr-3">
                    <p className="text-sm font-medium text-slate-900 mb-1">{log.raw_input}</p>
                    {log.parsed_items && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {(log.parsed_items as ParsedItem[]).map((item, i) => (
                          <span key={i} className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">
                            {item.name} ({item.calories} · {item.protein_g || 0}g)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-orange-500">{log.total_calories} kcal</span>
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
          <UtensilsCrossed className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-500">No food logged today</p>
          <p className="text-xs text-slate-400 mt-1">Type what you ate above</p>
        </div>
      )}
    </div>
  )
}
