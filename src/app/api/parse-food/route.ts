import { createClient } from '@/lib/supabase/server'
import { openrouter } from '@/lib/openrouter'
import { NextResponse } from 'next/server'

const FOOD_SYSTEM_PROMPT = `You are a nutrition expert. The user has entered a food log in natural language (possibly informal, Indian foods included).

Return ONLY a raw JSON array. No markdown, no backticks, no explanation.
Format: [{"name": "string", "quantity": "string", "calories": number, "protein_g": number}]

Rules:
- Estimate calories and protein as accurately as possible
- If quantity is unclear, assume a standard serving
- Round calories to nearest whole number, protein to 1 decimal

REFERENCE DATA (baseline, adjust for quantity):
- Whole egg: 78 kcal, 6g protein
- Egg white only: 17 kcal, 3.6g protein
- Chicken breast (100g): 165 kcal, 31g protein
- Paneer (100g): 265 kcal, 18g protein
- Whey protein (1 scoop, 30g): 120 kcal, 24g protein
- Greek yogurt (100g): 59 kcal, 10g protein
- Oats (40g serving): 156 kcal, 5g protein
- Brown rice (100g cooked): 123 kcal, 3g protein
- White rice (100g cooked): 130 kcal, 2.7g protein
- Roti/chapati: 120 kcal, 3g protein
- Dal/lentils (100g cooked): 116 kcal, 9g protein
- Banana: 105 kcal, 1.3g protein
- Apple: 95 kcal, 0.5g protein
- Amul cheese slice: 60 kcal, 3.5g protein
- Peanut butter (1 tbsp): 94 kcal, 4g protein
- Almonds (10 pieces): 70 kcal, 2.5g protein
- Milk (250ml whole): 150 kcal, 8g protein
- Milk (250ml toned): 120 kcal, 8g protein
- Curd/Yogurt (100g): 60 kcal, 3g protein
- Soya chunks (100g dry): 336 kcal, 52g protein
- Makhana/fox nuts (100g): 350 kcal, 10g protein
- Tuna (100g): 116 kcal, 26g protein
- Salmon (100g): 208 kcal, 20g protein`

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { input, date } = await request.json()

    if (!input || !date) {
      return NextResponse.json({ error: 'Input and date are required' }, { status: 400 })
    }

    let parsedItems: { name: string; quantity: string; calories: number; protein_g: number }[] = []
    let aiError = false

    try {
      const completion = await openrouter.chat.completions.create({
        model: "stepfun/step-3.5-flash:free",
        messages: [
          {
            role: "system",
            content: `You are CalTrack AI — a precise nutrition calculator. Your ONLY job is to parse a user's natural-language food log into structured JSON.

OUTPUT FORMAT — return ONLY a raw JSON array, absolutely NO markdown, NO backticks, NO explanation:
[{"name": "string", "quantity": "string", "calories": number, "protein_g": number}]

CALORIE & PROTEIN REFERENCE (adjust proportionally for quantity):
EGGS & DAIRY:
- Whole egg: 78 kcal, 6g protein | Egg white: 17 kcal, 3.6g | Amul cheese slice: 60 kcal, 3.5g
- Paneer (100g): 265 kcal, 18g | Curd/Yogurt (100g): 60 kcal, 3g | Greek yogurt (100g): 59 kcal, 10g
- Milk whole (250ml): 150 kcal, 8g | Milk toned (250ml): 120 kcal, 8g | Butter (1 tbsp): 102 kcal, 0g
- Ghee (1 tbsp): 112 kcal, 0g | Cottage cheese/chenna (100g): 98 kcal, 11g

PROTEINS:
- Chicken breast (100g): 165 kcal, 31g | Chicken thigh (100g): 209 kcal, 26g
- Whey protein (1 scoop 30g): 120 kcal, 24g | Soya chunks (100g dry): 336 kcal, 52g
- Tuna (100g): 116 kcal, 26g | Salmon (100g): 208 kcal, 20g | Fish curry piece: 120 kcal, 18g
- Mutton (100g): 250 kcal, 26g | Prawns (100g): 99 kcal, 24g

GRAINS & CARBS:
- Roti/chapati (1): 120 kcal, 3g | Paratha (1 plain): 200 kcal, 4g | Naan (1): 260 kcal, 8g
- White rice (1 cup cooked): 200 kcal, 4g | Brown rice (1 cup cooked): 215 kcal, 5g
- Oats (40g dry): 156 kcal, 5g | Bread slice (wheat): 70 kcal, 3g | Poha (1 plate): 250 kcal, 5g
- Upma (1 bowl): 230 kcal, 6g | Dosa (1 plain): 120 kcal, 3g | Idli (1): 60 kcal, 2g

DALS & LEGUMES:
- Dal (1 bowl/150ml): 150 kcal, 9g | Rajma (1 bowl): 210 kcal, 12g | Chole (1 bowl): 240 kcal, 13g
- Moong dal (1 bowl): 130 kcal, 9g | Sprouts (100g): 100 kcal, 10g

FRUITS & NUTS:
- Banana: 105 kcal, 1.3g | Apple: 95 kcal, 0.5g | Mango (1 cup): 100 kcal, 1g
- Peanut butter (1 tbsp): 94 kcal, 4g | Almonds (10): 70 kcal, 2.5g | Walnuts (5 halves): 65 kcal, 1.5g
- Makhana/fox nuts (50g): 175 kcal, 5g | Dates (2): 55 kcal, 0.5g

SNACKS & MISC:
- Samosa (1): 250 kcal, 4g | Vada pav (1): 290 kcal, 5g | Protein bar: 200 kcal, 20g
- Maggi noodles (1 pack): 350 kcal, 8g | Biscuit (1 cream): 50 kcal, 0.5g

BEVERAGES:
- Tea with milk (1 cup): 50 kcal, 2g | Coffee with milk: 60 kcal, 2g | Lassi sweet (1 glass): 200 kcal, 6g
- Buttermilk/chaas (1 glass): 40 kcal, 2g | Protein shake (with milk): 270 kcal, 32g

RULES:
1. Return ONLY the JSON array — no text before or after
2. If quantity is ambiguous, assume ONE standard Indian serving
3. Round calories to nearest whole number, protein to 1 decimal place
4. For combo meals (e.g. "dal chawal"), break into individual items`
          },
          {
            role: "user",
            content: `Parse this food log: ${input}`
          }
        ],
        temperature: 0.1,
      });

      const text = completion.choices[0].message?.content ?? "";
      const cleaned = text.replace(/```json|```/gi, "").trim();
      const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
      parsedItems = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
      
      // Ensure protein_g exists on all items
      parsedItems = parsedItems.map(item => ({
        ...item,
        calories: item.calories || 0,
        protein_g: item.protein_g || 0,
      }))
    } catch (e) {
      console.error('AI parsing failed:', e)
      aiError = true
    }

    const totalCalories = parsedItems.reduce((sum, item) => sum + (item.calories || 0), 0)
    const totalProtein = parsedItems.reduce((sum, item) => sum + (item.protein_g || 0), 0)

    // Try inserting with total_protein first; if column doesn't exist yet, retry without it
    let data, error
    const insertPayload: Record<string, unknown> = {
      user_id: user.id,
      log_date: date,
      raw_input: input,
      parsed_items: parsedItems,
      total_calories: totalCalories,
      total_protein: Math.round(totalProtein * 10) / 10,
    }
    
    const result1 = await supabase.from('food_logs').insert(insertPayload).select().single()
    
    if (result1.error && result1.error.message?.includes('total_protein')) {
      // Column doesn't exist yet — insert without it
      const { total_protein, ...payloadWithout } = insertPayload
      const result2 = await supabase.from('food_logs').insert(payloadWithout).select().single()
      data = result2.data
      error = result2.error
    } else {
      data = result1.data
      error = result1.error
    }

    if (error) {
      console.error('DB error:', error)
      return NextResponse.json({ error: 'Failed to save food log' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data,
      parsedItems,
      totalCalories,
      totalProtein: Math.round(totalProtein * 10) / 10,
      aiError,
    })
  } catch (error) {
    console.error('Parse food error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
