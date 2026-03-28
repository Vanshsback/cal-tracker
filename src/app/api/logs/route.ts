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
    const date = searchParams.get('date')

    if (!date) {
      return NextResponse.json({ error: 'Date parameter is required' }, { status: 400 })
    }

    // Fetch all logs for the date in parallel
    const [foodResult, waterResult, exerciseResult, profileResult] = await Promise.all([
      supabase.from('food_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('log_date', date)
        .order('created_at', { ascending: false }),
      supabase.from('water_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('log_date', date)
        .single(),
      supabase.from('exercise_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('log_date', date)
        .order('created_at', { ascending: false }),
      supabase.from('profiles')
        .select('*')
        .eq('id', user.id)
        .single(),
    ])

    const foodLogs = foodResult.data || []
    const waterLog = waterResult.data || null
    const exerciseLogs = exerciseResult.data || []
    const profile = profileResult.data || null

    const totalCaloriesIn = foodLogs.reduce((sum: number, log: { total_calories: number | null }) => 
      sum + (log.total_calories || 0), 0)
    const totalProteinIn = foodLogs.reduce((sum: number, log: { total_protein: number | null }) => 
      sum + (log.total_protein || 0), 0)
    const totalCaloriesOut = exerciseLogs.reduce((sum: number, log: { calories_burnt: number | null }) => 
      sum + (log.calories_burnt || 0), 0)
    const bottlesConsumed = waterLog?.bottles_consumed || 0
    const bmr = profile?.bmr || 0
    const weightKg = profile?.weight_kg || 0
    const proteinTarget = Math.round(weightKg * 1.6)

    return NextResponse.json({
      foodLogs,
      waterLog,
      exerciseLogs,
      profile,
      summary: {
        totalCaloriesIn,
        totalCaloriesOut,
        bottlesConsumed,
        waterLitres: bottlesConsumed * 0.75,
        waterGoal: 3.7,
        waterPercentage: Math.min(100, Math.round((bottlesConsumed * 0.75 / 3.7) * 100)),
        bmr,
        netBudget: bmr + totalCaloriesOut - totalCaloriesIn,
        totalProteinIn: Math.round(totalProteinIn * 10) / 10,
        proteinTarget,
        weightKg,
      },
    })
  } catch (error) {
    console.error('Get logs error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
