import { ChurchEvent } from '../types';
import { areIntervalsOverlapping, format, isBefore } from 'date-fns';

// Define cutoff date for conflict detection (January 1, 2026)
const CONFLICT_CHECK_START_DATE = new Date('2026-01-01T00:00:00');

export const detectConflicts = (events: ChurchEvent[]): ChurchEvent[] => {
  // Reset conflicts first
  const resetEvents = events.map(e => ({ ...e, isConflict: false }));
  const conflictIds = new Set<string>();

  for (let i = 0; i < resetEvents.length; i++) {
    for (let j = i + 1; j < resetEvents.length; j++) {
      const eventA = resetEvents[i];
      const eventB = resetEvents[j];

      // IGNORE conflicts if the event starts before January 1, 2026
      if (isBefore(eventA.start, CONFLICT_CHECK_START_DATE)) continue;

      if (areIntervalsOverlapping(
        { start: eventA.start, end: eventA.end },
        { start: eventB.start, end: eventB.end }
      )) {
        conflictIds.add(eventA.id);
        conflictIds.add(eventB.id);
      }
    }
  }

  return resetEvents.map(e => ({
    ...e,
    isConflict: conflictIds.has(e.id)
  }));
};

export const formatTimeRange = (start: Date, end: Date): string => {
  return `${format(start, 'HH:mm')} - ${format(end, 'HH:mm')}`;
};

export const formatDateFull = (date: Date): string => {
  return format(date, 'EEEE, d MMMM yyyy');
};