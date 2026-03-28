import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '30')

    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    
    const startStr = startDate.toISOString().split('T')[0]
    const endStr = endDate.toISOString().split('T')[0]

    // Fetch all data in parallel
    const [foodResult, waterResult, exerciseResult, profileResult] = await Promise.all([
      supabase.from('food_logs')
        .select('log_date, total_calories, total_protein')
        .eq('user_id', user.id)
        .gte('log_date', startStr)
        .lte('log_date', endStr),
      supabase.from('water_logs')
        .select('log_date, bottles_consumed')
        .eq('user_id', user.id)
        .gte('log_date', startStr)
        .lte('log_date', endStr),
      supabase.from('exercise_logs')
        .select('log_date, calories_burnt, workout_type')
        .eq('user_id', user.id)
        .gte('log_date', startStr)
        .lte('log_date', endStr),
      supabase.from('profiles')
        .select('bmr, weight_kg')
        .eq('id', user.id)
        .single(),
    ])

    const foodLogs = foodResult.data || []
    const waterLogs = waterResult.data || []
    const exerciseLogs = exerciseResult.data || []
    const profile = profileResult.data || null

    // Aggregate by day
    const dailyMap = new Map<string, {
      date: string
      caloriesIn: number
      proteinIn: number
      waterLitres: number
      caloriesBurnt: number
      workoutTypes: string[]
    }>()

    // Initialize all days in range
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const key = d.toISOString().split('T')[0]
      dailyMap.set(key, {
        date: key,
        caloriesIn: 0,
        proteinIn: 0,
        waterLitres: 0,
        caloriesBurnt: 0,
        workoutTypes: [],
      })
    }

    // Aggregate food
    for (const log of foodLogs) {
      const entry = dailyMap.get(log.log_date)
      if (entry) {
        entry.caloriesIn += Number(log.total_calories) || 0
        entry.proteinIn += Number(log.total_protein) || 0
      }
    }

    // Aggregate water
    for (const log of waterLogs) {
      const entry = dailyMap.get(log.log_date)
      if (entry) {
        entry.waterLitres += (Number(log.bottles_consumed) || 0) * 0.75
      }
    }

    // Aggregate exercise
    for (const log of exerciseLogs) {
      const entry = dailyMap.get(log.log_date)
      if (entry) {
        entry.caloriesBurnt += Number(log.calories_burnt) || 0
        if (log.workout_type) entry.workoutTypes.push(log.workout_type)
      }
    }

    const history = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date))

    return NextResponse.json({
      history,
      bmr: profile?.bmr || 0,
      proteinTarget: Math.round((profile?.weight_kg || 0) * 1.6),
      waterGoal: 3.7,
    })
  } catch (error) {
    console.error('History error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
