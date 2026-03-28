import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const envFile = fs.readFileSync('.env.local', 'utf8');
envFile.split('\n').forEach(line => {
  const [key, ...values] = line.split('=');
  if (key && values.length) {
    process.env[key.trim()] = values.join('=').trim().replace(/['"]/g, '');
  }
});

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function main() {
  console.log("🚀 Seeding data...");

  const email = "test@example.com";
  const password = "password123";

  // Check if user exists
  const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) {
    console.error("Error listing users. Is your service role key correct?", listError.message);
    process.exit(1);
  }
  
  let userId;
  const existingUser = users.find(u => u.email === email);

  if (existingUser) {
    console.log("👤 User already exists:", email);
    userId = existingUser.id;
  } else {
    const { data: user, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true
    });
    
    if (createError) {
      console.error("Error creating user:", createError.message);
      process.exit(1);
    }
    console.log("👤 Created user:", email);
    userId = user.user.id;
  }

  // Profile
  const bmr = Math.round(10 * 75 + 6.25 * 180 - 5 * 28 + 5);
  await supabase.from('profiles').upsert({
    id: userId,
    height_cm: 180,
    weight_kg: 75,
    age: 28,
    gender: 'male',
    bmr
  });
  console.log("👤 Profile seeded");

  // Get Today's date YYYY-MM-DD
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0];

  console.log(`📅 Seeding logs for date: ${dateStr}`);

  // Food logs
  await supabase.from('food_logs').delete().eq('user_id', userId).eq('log_date', dateStr);
  await supabase.from('food_logs').insert([
    {
      user_id: userId,
      log_date: dateStr,
      raw_input: "3 eggs, 2 slices whole wheat bread",
      parsed_items: [
        { name: "eggs", quantity: "3", calories: 210 },
        { name: "whole wheat bread", quantity: "2 slices", calories: 140 }
      ],
      total_calories: 350
    },
    {
      user_id: userId,
      log_date: dateStr,
      raw_input: "Chicken breast with rice and broccoli",
      parsed_items: [
        { name: "chicken breast", quantity: "200g", calories: 330 },
        { name: "white rice", quantity: "1 cup", calories: 200 },
        { name: "broccoli", quantity: "1 cup", calories: 55 }
      ],
      total_calories: 585
    }
  ]);
  console.log("🍳 Food logs seeded (2 meals)");

  // Water log
  await supabase.from('water_logs').upsert({
    user_id: userId,
    log_date: dateStr,
    bottles_consumed: 3
  }, { onConflict: 'user_id,log_date' });
  console.log("💧 Water logs seeded (3 bottles)");

  // Exercise log
  await supabase.from('exercise_logs').delete().eq('user_id', userId).eq('log_date', dateStr);
  await supabase.from('exercise_logs').insert([
    {
      user_id: userId,
      log_date: dateStr,
      raw_input: "45 min push workout and 15 min treadmill",
      workout_type: "push",
      strength_minutes: 45,
      treadmill_minutes: 15,
      calories_burnt: (45 * 6) + (15 * 8)
    }
  ]);
  console.log("🏋️ Exercise logs seeded (1 session)");

  console.log("\n✅ Done! You can now log in at http://localhost:3000/login with:");
  console.log("   Email:    test@example.com");
  console.log("   Password: password123\n");
}

main().catch(console.error);
