'use client'

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import { format } from 'date-fns'

interface Summary {
  totalCaloriesIn: number; totalCaloriesOut: number
  bottlesConsumed: number; waterLitres: number
  waterGoal: number; waterPercentage: number
  bmr: number; netBudget: number
  totalProteinIn: number; proteinTarget: number; weightKg: number
}

interface FoodLog {
  id: string; raw_input: string; total_calories: number; total_protein: number
  parsed_items: { name: string; quantity: string; calories: number; protein_g: number }[]
  created_at: string
}

interface ExerciseLog {
  id: string; raw_input: string; workout_type: string
  calories_burnt: number; strength_minutes: number
  treadmill_minutes: number; created_at: string
}

interface DayData {
  summary: Summary | null
  foodLogs: FoodLog[]
  exerciseLogs: ExerciseLog[]
  timestamp: number
}

interface DataContextType {
  date: Date
  setDate: (d: Date) => void
  data: DayData | null
  loading: boolean
  refresh: () => Promise<void>
  invalidate: () => void
}

const DataContext = createContext<DataContextType | null>(null)

const CACHE_TTL = 30_000 // 30 seconds
const cache = new Map<string, DayData>()

export function DataProvider({ children }: { children: ReactNode }) {
  const [date, setDate] = useState(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  })
  const [data, setData] = useState<DayData | null>(null)
  const [loading, setLoading] = useState(true)

  const dateStr = format(date, 'yyyy-MM-dd')

  const fetchData = useCallback(async (force = false) => {
    const key = dateStr
    const cached = cache.get(key)
    if (!force && cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
      setData(cached)
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/logs?date=${key}`)
      const json = await res.json()
      const dayData: DayData = {
        summary: json.summary,
        foodLogs: json.foodLogs || [],
        exerciseLogs: json.exerciseLogs || [],
        timestamp: Date.now(),
      }
      cache.set(key, dayData)
      setData(dayData)
    } catch (e) {
      console.error('Failed to fetch logs:', e)
    }
    setLoading(false)
  }, [dateStr])

  const invalidate = useCallback(() => {
    cache.delete(dateStr)
    fetchData(true)
  }, [dateStr, fetchData])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return (
    <DataContext.Provider value={{ date, setDate, data, loading, refresh: () => fetchData(true), invalidate }}>
      {children}
    </DataContext.Provider>
  )
}

export function useAppData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useAppData must be used within DataProvider')
  return ctx
}
