import { ChurchEvent, EventType } from '../types';
import { parse, isValid, addHours } from 'date-fns';

declare const Papa: any;

const DEFAULT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1qqbJdXZR0fVxJ7u-MsFIIldev7yPElMn9vXbDBH_CdY/edit?usp=sharing';

export const getExportUrl = (url: string) => {
  try {
    const match = url.match(/\/d\/(.*?)(\/|$)/);
    if (match && match[1]) {
      return `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv`;
    }
    return url;
  } catch (e) {
    return url;
  }
};

const parseTime = (timeStr: string): { start: string, end: string | null } => {
  if (!timeStr) return { start: '00:00', end: null };

  // Normalize separators: replace . with : and remove whitespace
  const clean = timeStr.replace(/\./g, ':').trim();
  
  // Check for range (e.g., "17:00 - 19:00" or "17:00-19:00")
  const rangeMatch = clean.split('-');
  if (rangeMatch.length > 1) {
    return { 
      start: rangeMatch[0].trim(), 
      end: rangeMatch[1].trim() 
    };
  }

  return { start: clean, end: null };
};

const parseDateString = (dateStr: string, timeStr: string): Date | null => {
  try {
    const now = new Date();
    // Clean date string
    const cleanDate = dateStr.trim();
    
    // Support formats: dd/MM/yy (e.g. 25/12/24), dd/MM/yyyy, yyyy-MM-dd
    let date = parse(cleanDate, 'dd/MM/yy', now);
    if (!isValid(date)) date = parse(cleanDate, 'd/M/yy', now);
    if (!isValid(date)) date = parse(cleanDate, 'dd/MM/yyyy', now);
    if (!isValid(date)) date = parse(cleanDate, 'd/M/yyyy', now);
    if (!isValid(date)) date = parse(cleanDate, 'yyyy-MM-dd', now);
    
    // Parse time HH:mm
    if (isValid(date) && timeStr) {
      const timeParts = timeStr.split(':');
      if (timeParts.length >= 2) {
        let hours = parseInt(timeParts[0]);
        const minutes = parseInt(timeParts[1]);
        if (!isNaN(hours) && !isNaN(minutes)) {
          date.setHours(hours, minutes, 0, 0);
        }
      }
    }
    
    return isValid(date) ? date : null;
  } catch (e) {
    return null;
  }
};

const guessEventType = (text: string): EventType => {
  const lower = text.toLowerCase();
  if (lower.includes('ibadah') || lower.includes('kebaktian') || lower.includes('misa')) return EventType.IBADAH;
  if (lower.includes('latihan') || lower.includes('gladi') || lower.includes('music')) return EventType.LATIHAN;
  if (lower.includes('nikah') || lower.includes('pemberkatan') || lower.includes('wedding')) return EventType.PEMBERKATAN;
  if (lower.includes('rapat') || lower.includes('meeting') || lower.includes('sidang')) return EventType.RAPAT;
  return EventType.LAINNYA;
};

export const fetchSheetData = async (sheetUrl: string = DEFAULT_SHEET_URL): Promise<ChurchEvent[]> => {
  const csvUrl = getExportUrl(sheetUrl);
  
  return new Promise((resolve, reject) => {
    Papa.parse(csvUrl, {
      download: true,
      header: true,
      skipEmptyLines: true,
      transformHeader: (h: string) => h.trim(), // Remove whitespace from headers
      complete: (results: any) => {
        const events: ChurchEvent[] = [];
        
        results.data.forEach((row: any) => {
          // Column Mapping:
          // B: Tanggal (DD/MM/YY) -> 'Tanggal'
          // C: Jam -> 'Jam'
          // D: Penanggung Jawab -> 'Penanggung Jawab'
          // E: Keterangan -> 'Keterangan' (used as Title)
          // F: Jenjang -> 'Jenjang' (used to categorize)

          const dateStr = row['Tanggal'] || row['Date'] || '';
          const timeRaw = row['Jam'] || row['Time'] || row['Waktu'] || '';
          const organizer = row['Penanggung Jawab'] || row['PIC'] || 'SKL';
          
          // Use 'Keterangan' as the main title
          let title = row['Keterangan'] || row['Activity'] || row['Kegiatan'] || 'Kegiatan Gereja';
          
          const jenjang = row['Jenjang'] || '';
          const category = jenjang ? `(${jenjang})` : '';
          
          // Append Jenjang to title for context if not already present
          if (jenjang && !title.toLowerCase().includes(jenjang.toLowerCase())) {
             title = `${title} ${category}`;
          }

          if (dateStr) {
            const { start: startStr, end: endStr } = parseTime(timeRaw);
            
            const start = parseDateString(dateStr, startStr);
            let end;
            
            if (start) {
              if (endStr) {
                 // Try to parse end time specifically on the same date
                 const endTemp = parseDateString(dateStr, endStr);
                 if (endTemp) {
                    // Handle case where end time is past midnight (next day)
                    // Simple check: if end < start, add 1 day
                    if (endTemp < start) {
                      end = addHours(endTemp, 24);
                    } else {
                      end = endTemp;
                    }
                 }
              } 
              
              // If no valid end time found, default to 2 hours
              if (!end) {
                end = addHours(start, 2);
              }

              events.push({
                id: Math.random().toString(36).substr(2, 9),
                title,
                organizer,
                start,
                end,
                type: guessEventType(title + " " + jenjang),
                notes: jenjang ? `Jenjang: ${jenjang}` : '',
                isConflict: false
              });
            }
          }
        });
        
        resolve(events);
      },
      error: (error: any) => {
        reject(error);
      }
    });
  });
};