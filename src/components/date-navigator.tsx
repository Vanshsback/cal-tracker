'use client'

import { format, addDays, subDays } from 'date-fns'
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DateNavigatorProps {
  date: Date
  onDateChange: (date: Date) => void
}

export default function DateNavigator({ date, onDateChange }: DateNavigatorProps) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const isToday = format(date, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')

  return (
    <div className="flex items-center justify-between glass-card p-2 shadow-sm rounded-2xl">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => onDateChange(subDays(date, 1))}
        className="h-9 w-9 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl"
      >
        <ChevronLeft className="w-4 h-4" />
      </Button>

      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-primary" />
        <div className="text-center">
          <p className="text-sm font-semibold text-slate-900">
            {isToday ? 'Today' : format(date, 'EEE, MMM d')}
          </p>
          <p className="text-[11px] text-slate-500">
            {format(date, 'MMMM d, yyyy')}
          </p>
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        onClick={() => onDateChange(addDays(date, 1))}
        disabled={isToday}
        className="h-9 w-9 text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 rounded-xl"
      >
        <ChevronRight className="w-4 h-4" />
      </Button>
    </div>
  )
}
