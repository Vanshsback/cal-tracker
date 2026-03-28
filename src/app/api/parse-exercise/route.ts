import { createClient } from '@/lib/supabase/server'
import { openrouter } from '@/lib/openrouter'
import { NextResponse } from 'next/server'

const EXERCISE_SYSTEM_PROMPT = `You are a fitness expert who parses workout descriptions.

CALORIE BURN REFERENCE (per minute, for ~75kg male):
- Weight training (moderate): 5-7 kcal/min → use 6 kcal/min
- Weight training (intense): 7-9 kcal/min → use 8 kcal/min
- Treadmill walking (incline): 7-9 kcal/min → use 8 kcal/min
- Treadmill running (6+ mph): 10-14 kcal/min → use 12 kcal/min
- Cycling (moderate): 6-8 kcal/min → use 7 kcal/min
- Jump rope: 10-14 kcal/min → use 12 kcal/min
- HIIT: 10-15 kcal/min → use 12 kcal/min
- Yoga/stretching: 3-4 kcal/min → use 3 kcal/min

WORKOUT TYPE CLASSIFICATION:
- Push: chest, shoulders, triceps exercises
- Pull: back, biceps exercises  
- Legs: squats, leg press, lunges, leg extensions, hamstring curls
- Full body: mix of upper and lower body
- Cardio: running, treadmill, cycling, swimming, jump rope
- If mixed (e.g. legs + treadmill), classify by the dominant strength component

RULES:
1. Return ONLY valid JSON, no markdown, no code blocks
2. Parse both gym/strength work and cardio/treadmill separately
3. If only cardio mentioned, strength_minutes = 0
4. If only weights mentioned, treadmill_minutes = 0`

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { input, manualCalories, date } = await request.json()

    if (!date) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 })
    }

    let workoutType = 'none'
    let strengthMinutes = 0
    let treadmillMinutes = 0
    let caloriesBurnt = 0

    if (manualCalories && Number(manualCalories) > 0) {
      caloriesBurnt = Number(manualCalories)
      workoutType = 'manual'
      
      if (input) {
        const lower = input.toLowerCase()
        if (lower.includes('push') || lower.includes('chest') || lower.includes('shoulder') || lower.includes('tricep')) workoutType = 'push'
        else if (lower.includes('pull') || lower.includes('back') || lower.includes('bicep')) workoutType = 'pull'
        else if (lower.includes('leg') || lower.includes('squat')) workoutType = 'legs'
        else if (lower.includes('full body') || lower.includes('fullbody')) workoutType = 'full body'
        else if (lower.includes('cardio') || lower.includes('run') || lower.includes('treadmill') || lower.includes('cycling')) workoutType = 'cardio'
      }
    } else if (input) {
      try {
        const completion = await openrouter.chat.completions.create({
          model: "stepfun/step-3.5-flash:free",
          messages: [
            {
              role: "system",
              content: `You are CalTrack AI — a fitness log parser. Your ONLY job is to extract structured workout data from a natural-language exercise log.

OUTPUT FORMAT — return ONLY a raw JSON object, absolutely NO markdown, NO backticks, NO explanation:
{"workout_type": "push|pull|legs|full body|cardio|none", "strength_minutes": number, "treadmill_minutes": number}

WORKOUT TYPE CLASSIFICATION:
- push: chest press, bench press, shoulder press, overhead press, tricep dips, tricep pushdown, chest fly, push-ups
- pull: rows, pull-ups, lat pulldown, bicep curls, deadlifts, face pulls, shrugs
- legs: squats, leg press, lunges, leg extensions, hamstring curls, calf raises, hip thrusts
- full body: combination of upper + lower body, CrossFit, circuit training, compound movements
- cardio: running, treadmill, cycling, swimming, jump rope, elliptical, stair climber, walking, HIIT
- none: stretching only, yoga, rest day

CALORIE BURN RATES (per minute, ~75kg male):
- Weight training moderate: 6 kcal/min | Weight training intense: 8 kcal/min
- Treadmill walking/incline: 8 kcal/min | Treadmill running: 12 kcal/min
- Cycling moderate: 7 kcal/min | Jump rope/HIIT: 12 kcal/min | Yoga: 3 kcal/min

RULES:
1. Return ONLY the JSON object — no text before or after
2. If user mentions both gym + cardio (e.g. "legs + 20 min treadmill"), split into strength_minutes and treadmill_minutes
3. If only strength/gym work, set treadmill_minutes = 0
4. If only cardio, set strength_minutes = 0
5. If duration not mentioned, assume 45 minutes for gym, 30 minutes for cardio
6. Classify by the PRIMARY strength component (e.g. "legs + treadmill" = "legs")`
            },
            {
              role: "user",
              content: `Parse this workout log: ${input}`
            }
          ],
          temperature: 0.1,
        });

        const text = completion.choices[0].message?.content ?? "";
        const cleaned = text.replace(/```json|```/gi, "").trim();
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);

        workoutType = parsed.workout_type || 'none'
        strengthMinutes = Number(parsed.strength_minutes) || 0
        treadmillMinutes = Number(parsed.treadmill_minutes) || 0
        
        // Calculate: strength = 6 kcal/min, treadmill = 8 kcal/min
        caloriesBurnt = (strengthMinutes * 6) + (treadmillMinutes * 8)
      } catch (e) {
        console.error('AI parsing failed, using keyword fallback:', e)
        // Fallback: keyword-based parsing when AI fails
        const lower = input.toLowerCase()
        if (lower.includes('push') || lower.includes('chest') || lower.includes('shoulder') || lower.includes('tricep')) workoutType = 'push'
        else if (lower.includes('pull') || lower.includes('back') || lower.includes('bicep')) workoutType = 'pull'
        else if (lower.includes('leg') || lower.includes('squat')) workoutType = 'legs'
        else if (lower.includes('full body') || lower.includes('fullbody')) workoutType = 'full body'
        else if (lower.includes('cardio') || lower.includes('run') || lower.includes('treadmill') || lower.includes('cycling')) workoutType = 'cardio'
        
        // Try to extract minutes from the input (e.g. "45 mins", "1 hour")
        const minMatch = lower.match(/(\d+)\s*(min|mins|minutes)/)
        const hrMatch = lower.match(/(\d+)\s*(hr|hrs|hour|hours)/)
        let totalMins = 0
        if (minMatch) totalMins += parseInt(minMatch[1])
        if (hrMatch) totalMins += parseInt(hrMatch[1]) * 60
        if (totalMins === 0) totalMins = 45 // default to 45 min session
        
        if (workoutType === 'cardio') {
          treadmillMinutes = totalMins
        } else {
          strengthMinutes = totalMins
        }
        caloriesBurnt = (strengthMinutes * 6) + (treadmillMinutes * 8)
      }
    } else {
      return NextResponse.json({ error: 'Please provide a workout description or manual calories' }, { status: 400 })
    }

    const { data, error } = await supabase.from('exercise_logs').insert({
      user_id: user.id,
      log_date: date,
      raw_input: input || null,
      workout_type: workoutType,
      strength_minutes: strengthMinutes,
      treadmill_minutes: treadmillMinutes,
      calories_burnt: caloriesBurnt,
    }).select().single()

    if (error) {
      console.error('DB error:', error)
      return NextResponse.json({ error: 'Failed to save exercise log' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data,
      workoutType,
      strengthMinutes,
      treadmillMinutes,
      caloriesBurnt,
    })
  } catch (error) {
    console.error('Parse exercise error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
