import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { height_cm, weight_kg, age, gender } = await request.json()

    // Calculate BMR using Mifflin-St Jeor equation
    let bmr: number
    if (gender === 'female') {
      bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age - 161
    } else {
      bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age + 5
    }

    bmr = Math.round(bmr)

    const { data, error } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        height_cm,
        weight_kg,
        age,
        gender,
        bmr,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    ).select().single()

    if (error) {
      console.error('DB error:', error)
      return NextResponse.json({ error: 'Failed to save profile' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data,
      bmr,
    })
  } catch (error) {
    console.error('Profile error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data, error } = await supabase.from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('DB error:', error)
      return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 })
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('Profile error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
