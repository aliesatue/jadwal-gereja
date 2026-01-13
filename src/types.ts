export enum EventType {
  IBADAH = 'IBADAH',
  LATIHAN = 'LATIHAN',
  PEMBERKATAN = 'PEMBERKATAN',
  RAPAT = 'RAPAT',
  LAINNYA = 'LAINNYA'
}

export interface ChurchEvent {
  id: string;
  title: string;
  organizer: string; // Who booked it (e.g., Youth, Choir, Fam. Santoso)
  start: Date;
  end: Date;
  type: EventType;
  notes?: string;
  isConflict?: boolean;
}

export interface ConflictGroup {
  id: string;
  eventIds: string[];
  timeRange: string;
}

export interface DayCellData {
  date: Date;
  events: ChurchEvent[];
  isCurrentMonth: boolean;
  isToday: boolean;
}