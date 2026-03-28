import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { bottles, date } = await request.json()

    if (bottles === undefined || !date) {
      return NextResponse.json({ error: 'Bottles and date are required' }, { status: 400 })
    }

    // Upsert: update if exists for this user+date, insert if not
    const { data, error } = await supabase.from('water_logs').upsert(
      {
        user_id: user.id,
        log_date: date,
        bottles_consumed: bottles,
      },
      {
        onConflict: 'user_id,log_date',
      }
    ).select().single()

    if (error) {
      console.error('DB error:', error)
      return NextResponse.json({ error: 'Failed to save water log' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data,
      bottles,
      litres: bottles * 0.75,
      goal: 3.7,
      percentage: Math.min(100, Math.round((bottles * 0.75 / 3.7) * 100)),
    })
  } catch (error) {
    console.error('Water log error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
