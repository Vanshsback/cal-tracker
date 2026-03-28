import { NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import webpush from 'web-push'

// Use service role client for cron endpoint (no auth context)
function getServiceClient() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function POST() {
  try {
    // Check VAPID keys exist
    if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
      return NextResponse.json({ error: 'VAPID keys not configured' }, { status: 500 })
    }

    webpush.setVapidDetails(
      process.env.VAPID_EMAIL || 'mailto:noreply@caltrack.app',
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    )

    const supabase = getServiceClient()
    const today = new Date().toISOString().split('T')[0]

    // Get all push subscriptions with their water data for today
    const { data: subscriptions, error: subErr } = await supabase
      .from('push_subscriptions')
      .select('user_id, subscription')

    if (subErr || !subscriptions || subscriptions.length === 0) {
      return NextResponse.json({ message: 'No subscriptions found', sent: 0 })
    }

    let sent = 0
    let skipped = 0

    for (const sub of subscriptions) {
      // Check today's water logs for this user
      const { data: waterLog } = await supabase
        .from('water_logs')
        .select('bottles_consumed')
        .eq('user_id', sub.user_id)
        .eq('log_date', today)
        .single()

      const litres = (waterLog?.bottles_consumed || 0) * 0.75
      const goal = 3.7

      // Skip if already hit goal
      if (litres >= goal) {
        skipped++
        continue
      }

      try {
        await webpush.sendNotification(
          sub.subscription as webpush.PushSubscription,
          JSON.stringify({
            title: '💧 Time to drink!',
            body: `You're at ${litres.toFixed(1)}/${goal}L today. Stay hydrated!`,
          })
        )
        sent++
      } catch (pushErr: any) {
        // Remove invalid subscriptions (410 = expired, 404 = not found)
        if (pushErr?.statusCode === 410 || pushErr?.statusCode === 404) {
          await supabase.from('push_subscriptions')
            .delete()
            .eq('user_id', sub.user_id)
        }
        console.error(`Push to ${sub.user_id} failed:`, pushErr?.message)
      }
    }

    return NextResponse.json({ message: 'Water reminders sent', sent, skipped })
  } catch (error) {
    console.error('Send water reminder error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
