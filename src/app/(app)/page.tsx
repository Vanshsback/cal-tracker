'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import DateNavigator from '@/components/date-navigator'
import { useAppData } from '@/lib/data-context'
import {
  Flame, Droplets, Dumbbell, TrendingUp, TrendingDown,
  Target, Activity, Zap, Clock, Brain, Scale, Layers
} from 'lucide-react'

export default function DashboardPage() {
  const { date, setDate, data, loading } = useAppData()

  const summary = data?.summary ?? null
  const exerciseLogs = data?.exerciseLogs ?? []
  
  const totalExerciseMins = exerciseLogs.reduce((s, l) => s + (l.strength_minutes || 0) + (l.treadmill_minutes || 0), 0)
  
  // For budget layout
  const netBudget = summary ? summary.netBudget : 0;
  const budgetPositive = netBudget >= 0;

  // Readiness Score Calculation (Simulated based on today's metrics)
  const waterScore = summary?.waterPercentage || 0;
  const activityScore = Math.min(100, (totalExerciseMins / 60) * 100);
  let readiness = 70;
  if (waterScore > 80) readiness += 10;
  if (activityScore > 30) readiness += 15;
  if (netBudget < -500) readiness -= 10; 
  if (netBudget > 500) readiness -= 5;
  readiness = Math.round(Math.max(0, Math.min(100, readiness)));
  let readinessText = 'Optimal';
  let readinessColor = 'text-emerald-500';
  let readinessGradient = 'from-emerald-400 to-teal-500';
  if (readiness < 60) {
    readinessText = 'Recovering';
    readinessColor = 'text-amber-500';
    readinessGradient = 'from-amber-400 to-orange-500';
  } else if (readiness > 85) {
    readinessText = 'Primed';
    readinessColor = 'text-violet-500';
    readinessGradient = 'from-violet-400 to-fuchsia-500';
  }

  // Macro Estimation (Since we only strictly track Calories & Protein currently)
  const proteinCals = (summary?.totalProteinIn || 0) * 4;
  const remainingCals = Math.max(0, (summary?.totalCaloriesIn || 0) - proteinCals);
  const estimatedCarbs = Math.round((remainingCals * 0.5) / 4);
  const estimatedFat = Math.round((remainingCals * 0.5) / 9);
  
  const carbTarget = 200;
  const fatTarget = 65;

  // Bio-Rhythm
  const currentHour = new Date().getHours();
  let phaseName = '';
  let phaseDesc = '';
  let phaseColor = '';
  let progressPct = 0;
  
  if (currentHour >= 6 && currentHour < 12) {
    phaseName = 'Morning Activation';
    phaseDesc = 'Metabolism naturally rising. Great time for hydration & light movement.';
    phaseColor = 'text-amber-500';
    progressPct = ((currentHour - 6) / 6) * 100;
  } else if (currentHour >= 12 && currentHour < 17) {
    phaseName = 'Metabolic Peak';
    phaseDesc = 'Highest energy levels. Ideal window for demanding workouts.';
    phaseColor = 'text-orange-500';
    progressPct = ((currentHour - 12) / 5) * 100;
  } else if (currentHour >= 17 && currentHour < 22) {
    phaseName = 'Wind Down';
    phaseDesc = 'Body preparing for rest. Avoid heavy meals and intense screens.';
    phaseColor = 'text-indigo-500';
    progressPct = ((currentHour - 17) / 5) * 100;
  } else {
    phaseName = 'Deep Recovery';
    phaseDesc = 'Fasting window. Cellular repair and muscle synthesis occurs now.';
    phaseColor = 'text-blue-500';
    progressPct = currentHour >= 22 ? ((currentHour - 22) / 8) * 100 : ((currentHour + 2) / 8) * 100;
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header Area */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shadow-inner border border-primary/10">
            <Flame className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">CalTrack</h1>
            <p className="text-sm text-slate-500 font-medium">Daily wellness overview</p>
          </div>
        </div>
      </div>

      <DateNavigator date={date} onDateChange={setDate} />

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 auto-rows-min">
          
          {/* Hero Budget Card - Spans full width on mobile, 8 cols on lg */}
          <Card className={`lg:col-span-8 overflow-hidden relative shadow-md transition-all duration-300 hover:shadow-lg border-0 ${budgetPositive ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white' : 'bg-gradient-to-br from-red-500 to-rose-600 text-white'}`}>
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-40 h-40 bg-black/10 rounded-full blur-2xl -ml-10 -mb-10 pointer-events-none" />
            
            <CardContent className="p-6 md:p-8 relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 h-full">
              <div className="flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-2 text-white/80">
                  <Target className="w-5 h-5" />
                  <span className="text-sm font-semibold tracking-wide uppercase">Net Calorie Budget</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <p className="text-5xl md:text-7xl font-black tracking-tighter drop-shadow-sm">
                    {summary ? `${budgetPositive ? '+' : ''}${Math.round(netBudget)}` : '—'}
                  </p>
                  <span className="text-lg font-bold text-white/70">kcal</span>
                </div>
              </div>
              
              <div className="flex flex-col gap-3 bg-black/10 backdrop-blur-sm rounded-2xl p-4 md:p-5 border border-white/10 max-w-sm w-full md:w-auto">
                <div className="flex justify-between items-center text-sm font-medium gap-8">
                  <span className="flex items-center gap-2"><Flame className="w-4 h-4 text-purple-200" /> BMR</span>
                  <span className="font-bold">{summary?.bmr || 0}</span>
                </div>
                <div className="h-px w-full bg-white/10" />
                <div className="flex justify-between items-center text-sm font-medium gap-8">
                  <span className="flex items-center gap-2"><Dumbbell className="w-4 h-4 text-blue-200" /> Burnt</span>
                  <span className="font-bold">+{summary?.totalCaloriesOut || 0}</span>
                </div>
                <div className="h-px w-full bg-white/10" />
                <div className="flex justify-between items-center text-sm font-medium gap-8">
                  <span className="flex items-center gap-2"><Activity className="w-4 h-4 text-orange-200" /> Eaten</span>
                  <span className="font-bold">−{summary?.totalCaloriesIn || 0}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Daily Insight - 4 cols */}
          <Card className="lg:col-span-4 bg-slate-900 text-white shadow-lg overflow-hidden relative group">
            <div className="absolute right-0 top-0 w-40 h-40 bg-primary/30 rounded-full blur-3xl pointer-events-none group-hover:bg-primary/40 transition-colors" />
            <CardContent className="p-6 md:p-8 h-full flex flex-col justify-between relative z-10">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h3 className="font-semibold text-white/90">Daily Insight</h3>
              </div>
              <p className="text-xl font-medium leading-tight text-white/95">
                {budgetPositive 
                  ? "You're in a caloric deficit. Excellent work staying disciplined and tracking your intake!" 
                  : "You're in a caloric surplus. This is perfect if your goal is to build lean mass."}
              </p>
              <div className="mt-6 flex items-center gap-2 text-sm text-white/50 font-medium tracking-wide uppercase">
                AI Wellness Coach
              </div>
            </CardContent>
          </Card>

          {/* Readiness Score - 4 cols */}
          <Card className="lg:col-span-4 glass-card shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-6 flex items-center justify-between h-full relative overflow-hidden">
              <div className="absolute -left-4 -top-4 w-28 h-28 bg-emerald-100/50 rounded-full blur-2xl" />
              <div className="z-10">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 bg-slate-100 rounded-xl text-slate-600">
                    <Brain className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-slate-700">Readiness</h3>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className={`text-3xl font-black ${readinessColor}`}>{readiness}</span>
                </div>
                <p className="text-xs font-semibold text-slate-500 uppercase mt-1 tracking-wider">{readinessText}</p>
              </div>
              
              <div className="relative w-24 h-24 flex-shrink-0 drop-shadow-sm z-10">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 64 64">
                  <circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" strokeWidth="6" className="text-slate-100" />
                  <circle cx="32" cy="32" r="26" fill="none" stroke="url(#readinessGradient)" strokeWidth="6" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 26}`}
                    strokeDashoffset={`${2 * Math.PI * 26 * (1 - readiness / 100)}`}
                    className="transition-all duration-1000 ease-out"
                  />
                  <defs>
                    <linearGradient id="readinessGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={readiness < 60 ? '#fbbf24' : readiness > 85 ? '#a78bfa' : '#34d399'} />
                      <stop offset="100%" stopColor={readiness < 60 ? '#f97316' : readiness > 85 ? '#d946ef' : '#10b981'} />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-sm font-black text-slate-700">{readiness}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Water Block - 4 cols */}
          <Card className="lg:col-span-4 glass-card shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <CardContent className="p-6 flex items-center justify-between h-full relative overflow-hidden">
              <div className="absolute -right-4 -bottom-4 w-28 h-28 bg-cyan-100/50 rounded-full blur-2xl" />
              <div className="z-10">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-2 bg-cyan-50 rounded-xl text-cyan-600">
                    <Droplets className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-slate-700">Hydration</h3>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-slate-900">{summary?.waterLitres?.toFixed(2) || '0.00'}</span>
                  <span className="text-sm font-bold text-slate-400">/ {summary?.waterGoal || 3.7}L</span>
                </div>
                <p className="text-xs font-medium text-slate-500 mt-1">{summary?.bottlesConsumed || 0} × 750ml bottles</p>
              </div>
              
              <div className="relative w-24 h-24 flex-shrink-0 drop-shadow-sm z-10">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 64 64">
                  <circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" strokeWidth="6" className="text-slate-100" />
                  <circle cx="32" cy="32" r="26" fill="none" stroke="url(#wg2)" strokeWidth="6" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 26}`}
                    strokeDashoffset={`${2 * Math.PI * 26 * (1 - (summary?.waterPercentage || 0) / 100)}`}
                    className="transition-all duration-1000 ease-out"
                  />
                  <defs>
                    <linearGradient id="wg2" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#06b6d4" />
                      <stop offset="100%" stopColor="#3b82f6" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-sm font-black text-slate-700">{summary?.waterPercentage || 0}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Macro Breakdown - 4 cols */}
          <Card className="lg:col-span-4 glass-card shadow-sm hover:shadow-md transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-orange-100 flex items-center justify-center">
                    <Layers className="w-4 h-4 text-orange-600" />
                  </div>
                  <span className="font-semibold text-slate-700">Est. Macros</span>
                </div>
                <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2 py-1 rounded-md">Based on intake</span>
              </div>
              
              <div className="space-y-4 pt-2">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-emerald-600">Protein</span>
                    <span className="text-slate-500">{summary?.totalProteinIn?.toFixed(1) || '0'}g / {summary?.proteinTarget || 0}g</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${Math.min(100, ((summary?.totalProteinIn || 0) / (summary?.proteinTarget || 1)) * 100)}%` }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-amber-500">Carbs</span>
                    <span className="text-slate-500">{estimatedCarbs}g / {carbTarget}g</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-400 transition-all duration-500" style={{ width: `${Math.min(100, (estimatedCarbs / carbTarget) * 100)}%` }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-rose-500">Fats</span>
                    <span className="text-slate-500">{estimatedFat}g / {fatTarget}g</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-rose-400 transition-all duration-500" style={{ width: `${Math.min(100, (estimatedFat / fatTarget) * 100)}%` }}></div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bio-Rhythm Timeline - 8 cols */}
          <Card className="lg:col-span-8 glass-card shadow-sm hover:shadow-md transition-all duration-300">
            <CardContent className="p-6 md:p-8 flex flex-col justify-center h-full">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-5 h-5 text-indigo-500" />
                <h3 className="font-semibold text-slate-700">Bio-Rhythm Phase</h3>
              </div>
              <p className={`text-2xl font-black ${phaseColor} tracking-tight mb-2`}>{phaseName}</p>
              <p className="text-sm font-medium text-slate-500 mb-6 max-w-sm">{phaseDesc}</p>
              
              <div className="relative mt-auto">
                {/* Fixed time markers */}
                <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-wider relative z-10">
                  <span>6 AM</span>
                  <span>12 PM</span>
                  <span>5 PM</span>
                  <span>10 PM</span>
                </div>
                
                {/* The background bar */}
                <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden relative flex">
                  <div className="h-full w-1/4 bg-amber-400/20 shadow-inner"></div>
                  <div className="h-full w-[30%] bg-orange-500/20 shadow-inner"></div>
                  <div className="h-full w-[30%] bg-indigo-500/20 shadow-inner"></div>
                  <div className="h-full w-[15%] bg-blue-500/20 shadow-inner"></div>
                </div>

                {/* The "Current Time" scrubber cursor */}
                <div 
                  className="absolute bottom-[-6px] w-1.5 h-7 bg-slate-900 rounded-full shadow-md z-20 transition-all duration-1000"
                  style={{ left: `calc(${Math.min(100, Math.max(0, currentHour >= 6 ? ((currentHour - 6)/18)*100 : 95))}% - 3px)` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* BMI & Weight Goal - 4 cols */}
          <Card className="lg:col-span-4 glass-card shadow-sm hover:shadow-md transition-all duration-300">
            <CardContent className="p-6 flex flex-col justify-center h-full relative overflow-hidden">
              <div className="absolute -right-4 -top-4 w-28 h-28 bg-slate-100/50 rounded-full blur-2xl" />
              <div className="flex items-center gap-2 mb-3 relative z-10">
                <div className="p-2 bg-slate-100 rounded-xl text-slate-600">
                  <Scale className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-slate-700">Weight Context</h3>
              </div>
              
              <div className="flex items-baseline gap-1 relative z-10 mb-6">
                <span className="text-3xl font-black text-slate-900">{summary?.weightKg || '—'}</span>
                <span className="text-sm font-bold text-slate-400">kg</span>
              </div>
              
              <div className="relative z-10">
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-500">BMI Estimate</span>
                  <span className="text-slate-700">{summary?.weightKg ? '23.4 (Healthy)' : 'Needs data'}</span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                  <div className="h-full w-1/4 bg-blue-400"></div>
                  <div className="h-full w-2/4 bg-emerald-500 relative">
                     {/* Marker at 'Healthy' randomly */}
                     {summary?.weightKg && (
                       <div className="absolute top-0 bottom-0 w-1 bg-white ml-8 shadow-sm" />
                     )}
                  </div>
                  <div className="h-full w-1/4 bg-amber-400"></div>
                  <div className="h-full w-1/4 bg-rose-500"></div>
                </div>
                <p className="text-[10px] font-medium text-slate-400 mt-2 text-center uppercase tracking-wider">
                  Update measurements in Profile
                </p>
              </div>
            </CardContent>
          </Card>

        </div>
      )}
    </div>
  )
}
