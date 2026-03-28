'use client'

import { useState, useEffect } from 'react'
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis,
  Tooltip, CartesianGrid, ReferenceLine, Cell
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp, Dumbbell, Droplets, Beef } from 'lucide-react'

interface DayEntry {
  date: string
  caloriesIn: number
  proteinIn: number
  waterLitres: number
  caloriesBurnt: number
  workoutTypes: string[]
}

interface HistoryData {
  history: DayEntry[]
  bmr: number
  proteinTarget: number
  waterGoal: number
}

const WORKOUT_COLORS: Record<string, string> = {
  push: '#3b82f6',
  pull: '#8b5cf6',
  legs: '#22c55e',
  cardio: '#f97316',
  'full body': '#06b6d4',
  manual: '#64748b',
  none: '#94a3b8',
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function ProgressCharts() {
  const [data, setData] = useState<HistoryData | null>(null)
  const [days, setDays] = useState(7)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchHistory() {
      setLoading(true)
      try {
        const res = await fetch(`/api/history?days=${days}`)
        const json = await res.json()
        setData(json)
      } catch (e) {
        console.error('Failed to fetch history:', e)
      }
      setLoading(false)
    }
    fetchHistory()
  }, [days])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-6 h-6 border-2 border-violet-200 border-t-violet-600 rounded-full animate-spin" />
      </div>
    )
  }

  if (!data || data.history.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-slate-400">
        No data available yet. Start logging to see your progress!
      </div>
    )
  }

  const chartData = data.history.map(d => ({
    ...d,
    label: formatDate(d.date),
    proteinIn: Math.round(d.proteinIn * 10) / 10,
    waterLitres: Math.round(d.waterLitres * 100) / 100,
  }))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-700">Progress</h2>
        <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
          <button
            onClick={() => setDays(7)}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${days === 7 ? 'bg-white text-violet-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            7D
          </button>
          <button
            onClick={() => setDays(30)}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${days === 30 ? 'bg-white text-violet-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            30D
          </button>
        </div>
      </div>

      {/* Calorie Trend */}
      <Card className="glass-card shadow-sm">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
            Calorie Trend
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }}
                formatter={((value: any, name: any) => [
                  `${Math.round(Number(value))} kcal`,
                  name === 'caloriesIn' ? 'Consumed' : 'BMR'
                ]) as any}
              />
              <Line type="monotone" dataKey="caloriesIn" stroke="#3b82f6" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
              {data.bmr > 0 && (
                <ReferenceLine y={data.bmr} stroke="#ef4444" strokeDasharray="6 4" strokeWidth={1.5} label={{ value: `BMR: ${data.bmr}`, position: 'right', style: { fontSize: 10, fill: '#ef4444' } }} />
              )}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Protein Intake */}
      <Card className="glass-card shadow-sm">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
            <Beef className="w-3.5 h-3.5 text-emerald-500" />
            Protein Intake
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }}
                formatter={((value: any) => [`${value}g`, 'Protein']) as any}
              />
              <Bar dataKey="proteinIn" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={entry.proteinIn >= data.proteinTarget ? '#10b981' : '#fbbf24'} />
                ))}
              </Bar>
              {data.proteinTarget > 0 && (
                <ReferenceLine y={data.proteinTarget} stroke="#059669" strokeDasharray="6 4" strokeWidth={1.5} label={{ value: `Target: ${data.proteinTarget}g`, position: 'right', style: { fontSize: 10, fill: '#059669' } }} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Water Intake */}
      <Card className="glass-card shadow-sm">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5 text-cyan-500" />
            Water Intake
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} unit="L" />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }}
                formatter={((value: any) => [`${value}L`, 'Water']) as any}
              />
              <Bar dataKey="waterLitres" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={entry.waterLitres >= data.waterGoal ? '#22c55e' : '#f97316'} />
                ))}
              </Bar>
              <ReferenceLine y={data.waterGoal} stroke="#22c55e" strokeDasharray="6 4" strokeWidth={1.5} label={{ value: `Goal: ${data.waterGoal}L`, position: 'right', style: { fontSize: 10, fill: '#22c55e' } }} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Exercise Calories */}
      <Card className="glass-card shadow-sm">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
            <Dumbbell className="w-3.5 h-3.5 text-blue-500" />
            Exercise Calories
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }}
                formatter={((value: any) => [`${Math.round(Number(value))} kcal`, 'Burnt']) as any}
              />
              <Bar dataKey="caloriesBurnt" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, i) => {
                  const mainType = entry.workoutTypes[0] || 'none'
                  return <Cell key={i} fill={WORKOUT_COLORS[mainType] || '#94a3b8'} />
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Legend for exercise colors */}
      <div className="flex flex-wrap gap-2 justify-center">
        {Object.entries(WORKOUT_COLORS).filter(([k]) => k !== 'none' && k !== 'manual').map(([type, color]) => (
          <div key={type} className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
            <span className="text-[10px] font-medium text-slate-500 capitalize">{type}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
