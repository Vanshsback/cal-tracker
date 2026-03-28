import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { subscription } = await request.json()

    if (!subscription) {
      return NextResponse.json({ error: 'Subscription is required' }, { status: 400 })
    }

    // Upsert - delete old subscriptions for this user first
    await supabase.from('push_subscriptions')
      .delete()
      .eq('user_id', user.id)

    const { error } = await supabase.from('push_subscriptions').insert({
      user_id: user.id,
      subscription,
    })

    if (error) {
      console.error('DB error:', error)
      return NextResponse.json({ error: 'Failed to save subscription' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Push subscribe error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
