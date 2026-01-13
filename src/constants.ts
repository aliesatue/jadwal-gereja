import { ChurchEvent, EventType } from './types';
import { addDays, setHours, setMinutes, startOfWeek, addHours } from 'date-fns';

// Helper to create dates relative to today for demo purposes
const today = new Date();
const startOfCurrentWeek = startOfWeek(today);

const createEvent = (
  offsetDays: number, 
  startHour: number, 
  durationHours: number, 
  title: string, 
  organizer: string, 
  type: EventType,
  notes: string = ''
): ChurchEvent => {
  const start = setMinutes(setHours(addDays(startOfCurrentWeek, offsetDays), startHour), 0);
  const end = addHours(start, durationHours);
  
  return {
    id: Math.random().toString(36).substr(2, 9),
    title,
    organizer,
    start,
    end,
    type,
    notes,
    isConflict: false
  };
};

export const INITIAL_EVENTS: ChurchEvent[] = [
  // Sunday Service
  createEvent(0, 9, 2, 'Ibadah Raya 1', 'SKL', EventType.IBADAH, 'Ibadah umum sesi pagi'),
  createEvent(0, 17, 2, 'Ibadah Raya 2', 'SKL', EventType.IBADAH, 'Ibadah umum sesi sore'),
  
  // Tuesday Prayer
  createEvent(2, 18, 2, 'Doa Malam', 'Tim Doa', EventType.IBADAH),

  // Thursday Choir Practice
  createEvent(4, 19, 2, 'Latihan Paduan Suara', 'Tim Musik', EventType.LATIHAN),

  // Saturday Youth
  createEvent(6, 16, 2, 'Ibadah Pemuda', 'Komisi Pemuda', EventType.IBADAH),

  // CONFLICT DEMO: Saturday Wedding vs Cleaning
  createEvent(6, 10, 3, 'Pemberkatan Nikah (Andi & Budi)', 'Kel. Mempelai', EventType.PEMBERKATAN),
  createEvent(6, 11, 2, 'Gladi Resik Natal', 'Panitia Natal', EventType.LATIHAN, 'Bentrok dengan pemberkatan!'),
];

export const EVENT_COLORS: Record<EventType, string> = {
  [EventType.IBADAH]: 'bg-blue-100 text-blue-700 border-l-4 border-blue-500',
  [EventType.LATIHAN]: 'bg-emerald-100 text-emerald-700 border-l-4 border-emerald-500',
  [EventType.PEMBERKATAN]: 'bg-purple-100 text-purple-700 border-l-4 border-purple-500',
  [EventType.RAPAT]: 'bg-amber-100 text-amber-700 border-l-4 border-amber-500',
  [EventType.LAINNYA]: 'bg-slate-100 text-slate-700 border-l-4 border-slate-500',
};

// Helper function to determine color based on Jenjang first, then Type
export const getEventColorClass = (event: ChurchEvent): string => {
  if (event.isConflict) {
    return 'bg-red-100 text-red-700 border-l-4 border-red-500 ring-1 ring-red-200';
  }

  const text = (event.title + (event.notes || '') + event.organizer).toLowerCase();

  // 1. Check Jenjang Specifics
  
  // TK / Toddler - Pink/Rose
  if (text.includes('tk') || text.includes('toddler') || text.includes('balita') || text.includes('paud')) {
    return 'bg-pink-100 text-pink-700 border-l-4 border-pink-400';
  }

  // SD - Yellow/Orange/Amber
  if (text.includes(' sd ') || text.includes('(sd)') || text.endsWith(' sd') || text.includes('anak') || text.includes('sekolah minggu')) {
    return 'bg-orange-100 text-orange-800 border-l-4 border-orange-400';
  }

  // SMP - Cyan/Sky
  if (text.includes('smp') || text.includes('remaja') || text.includes('junior')) {
    return 'bg-cyan-100 text-cyan-700 border-l-4 border-cyan-500';
  }

  // SMA / Pemuda - Indigo (Optional addition)
  if (text.includes('sma') || text.includes('pemuda') || text.includes('youth')) {
    return 'bg-indigo-100 text-indigo-700 border-l-4 border-indigo-500';
  }

  // 2. Fallback to Event Type
  return EVENT_COLORS[event.type] || EVENT_COLORS[EventType.LAINNYA];
};