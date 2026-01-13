import React, { useState, useMemo, useEffect } from 'react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  isToday,
  startOfDay,
  endOfDay
} from 'date-fns';
import { id } from 'date-fns/locale';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Settings, 
  Search, 
  AlertCircle,
  Menu,
  RefreshCw,
  CheckCircle,
  Link as LinkIcon,
  ArrowRight,
  LayoutGrid,
  Rows,
  Square,
  Clock,
  User
} from 'lucide-react';

import { INITIAL_EVENTS, getEventColorClass } from './constants';
import { ChurchEvent, DayCellData } from './types';
import { detectConflicts, formatTimeRange } from './utils/scheduleUtils';
import { EventModal } from './components/EventModal';
import { Assistant } from './components/Assistant';
import { fetchSheetData } from './services/sheetService';

const DEFAULT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1qqbJdXZR0fVxJ7u-MsFIIldev7yPElMn9vXbDBH_CdY/edit?usp=sharing';

type ViewMode = 'month' | 'week' | 'day';

const App: React.FC = () => {
  // State
  // Set default view to January 2026 as requested
  const [currentDate, setCurrentDate] = useState(new Date('2026-01-01'));
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [events, setEvents] = useState<ChurchEvent[]>([]); // Start empty, load from sheet
  const [selectedEvent, setSelectedEvent] = useState<ChurchEvent | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  
  // Sheet Sync State
  const [sheetUrl, setSheetUrl] = useState(DEFAULT_SHEET_URL);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [lastSynced, setLastSynced] = useState<Date | null>(null);

  const [searchTerm, setSearchTerm] = useState('');

  // Initial Sync
  useEffect(() => {
    handleSync();
    // Auto-close sidebar on mobile devices
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, []);

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncStatus('idle');
    try {
      const fetchedEvents = await fetchSheetData(sheetUrl);
      if (fetchedEvents.length > 0) {
        setEvents(fetchedEvents);
        setSyncStatus('success');
        setLastSynced(new Date());
      } else {
        // Fallback if empty or error, maybe keep initial mock data or just show empty
        if (events.length === 0) setEvents(INITIAL_EVENTS);
        setSyncStatus('error');
      }
    } catch (error) {
      console.error("Sync failed", error);
      setSyncStatus('error');
      if (events.length === 0) setEvents(INITIAL_EVENTS);
    } finally {
      setIsSyncing(false);
    }
  };

  // Process Events
  const processedEvents = useMemo(() => detectConflicts(events), [events]);
  
  const conflicts = useMemo(() => 
    processedEvents.filter(e => e.isConflict), 
  [processedEvents]);

  // Calendar Grid Logic
  const calendarDays = useMemo(() => {
    let startDate: Date;
    let endDate: Date;

    if (viewMode === 'month') {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(monthStart);
      startDate = startOfWeek(monthStart);
      endDate = endOfWeek(monthEnd);
    } else if (viewMode === 'week') {
      startDate = startOfWeek(currentDate);
      endDate = endOfWeek(currentDate);
    } else {
      // Day view
      startDate = startOfDay(currentDate);
      endDate = endOfDay(currentDate);
    }

    const days = eachDayOfInterval({ start: startDate, end: endDate });

    return days.map(date => {
      const dayEvents = processedEvents.filter(e => isSameDay(e.start, date))
        .sort((a, b) => a.start.getTime() - b.start.getTime());
      
      return {
        date,
        events: dayEvents,
        isCurrentMonth: isSameMonth(date, currentDate),
        isToday: isToday(date)
      } as DayCellData;
    });
  }, [currentDate, processedEvents, viewMode]);

  // Handlers
  const handlePrev = () => {
    if (viewMode === 'month') setCurrentDate(subMonths(currentDate, 1));
    else if (viewMode === 'week') setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(subDays(currentDate, 1));
  };

  const handleNext = () => {
    if (viewMode === 'month') setCurrentDate(addMonths(currentDate, 1));
    else if (viewMode === 'week') setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 1));
  };

  const jumpToToday = () => setCurrentDate(new Date());

  // Filtered list for sidebar
  const filteredEvents = useMemo(() => {
    if (!searchTerm) return processedEvents.sort((a,b) => a.start.getTime() - b.start.getTime());
    const lower = searchTerm.toLowerCase();
    return processedEvents.filter(e => 
      e.title.toLowerCase().includes(lower) || 
      e.organizer.toLowerCase().includes(lower)
    ).sort((a,b) => a.start.getTime() - b.start.getTime());
  }, [processedEvents, searchTerm]);

  // Header Title Logic
  const headerDateLabel = useMemo(() => {
    if (viewMode === 'month') return format(currentDate, 'MMMM yyyy', { locale: id });
    if (viewMode === 'week') {
      const start = startOfWeek(currentDate);
      const end = endOfWeek(currentDate);
      if (isSameMonth(start, end)) {
        return `${format(start, 'd')} - ${format(end, 'd MMMM yyyy', { locale: id })}`;
      }
      return `${format(start, 'd MMM')} - ${format(end, 'd MMM yyyy', { locale: id })}`;
    }
    return format(currentDate, 'EEEE, d MMMM yyyy', { locale: id });
  }, [currentDate, viewMode]);

  return (
    <div className="flex h-screen bg-slate-50 relative overflow-hidden">
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden transition-all duration-300">
        
        {/* Top Navigation Bar */}
        <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-4 flex flex-col md:flex-row items-center justify-between shadow-sm z-10 gap-4 md:gap-0">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 lg:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 text-white p-2 rounded-lg">
                <CalendarIcon size={24} />
              </div>
              <div>
                <h1 className="text-base md:text-xl font-bold text-slate-800 leading-tight hidden md:block">Jadwal Penggunaan Gedung Gereja</h1>
                <h1 className="text-base font-bold text-slate-800 leading-tight md:hidden">Jadwal Gereja</h1>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse md:flex-row items-center gap-3 w-full md:w-auto">
             {/* View Switcher */}
            <div className="flex bg-slate-100 p-1 rounded-lg">
              <button 
                onClick={() => setViewMode('month')}
                className={`p-1.5 md:px-3 md:py-1.5 rounded-md text-xs font-medium transition flex items-center gap-1 ${viewMode === 'month' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                title="Tampilan Bulan"
              >
                <LayoutGrid size={14} />
                <span className="hidden sm:inline">Bulan</span>
              </button>
              <button 
                onClick={() => {
                  setViewMode('week');
                  setCurrentDate(new Date());
                }}
                className={`p-1.5 md:px-3 md:py-1.5 rounded-md text-xs font-medium transition flex items-center gap-1 ${viewMode === 'week' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                title="Tampilan Minggu"
              >
                <Rows size={14} />
                <span className="hidden sm:inline">Minggu</span>
              </button>
              <button 
                onClick={() => {
                  setViewMode('day');
                  setCurrentDate(new Date());
                }}
                className={`p-1.5 md:px-3 md:py-1.5 rounded-md text-xs font-medium transition flex items-center gap-1 ${viewMode === 'day' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                title="Tampilan Hari"
              >
                <Square size={14} />
                <span className="hidden sm:inline">Hari</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-100 rounded-lg p-1">
                <button onClick={handlePrev} className="p-1.5 md:p-2 hover:bg-white hover:shadow-sm rounded-md transition text-slate-600">
                  <ChevronLeft size={18} />
                </button>
                <span className="px-2 md:px-4 font-semibold text-slate-700 text-sm md:text-base min-w-[140px] md:min-w-[180px] text-center truncate">
                  {headerDateLabel}
                </span>
                <button onClick={handleNext} className="p-1.5 md:p-2 hover:bg-white hover:shadow-sm rounded-md transition text-slate-600">
                  <ChevronRight size={18} />
                </button>
              </div>
              
              <button 
                onClick={jumpToToday}
                className="hidden md:block px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition whitespace-nowrap"
              >
                Hari Ini
              </button>

              <button 
                onClick={() => setShowSettings(true)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition relative group"
              >
                <Settings size={20} className={`${isSyncing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </header>

        {/* Calendar Content Area */}
        <main className="flex-1 overflow-y-auto p-2 md:p-4 lg:p-6 bg-slate-50/50">
          
          {/* Weekday Headers - Only for Month View */}
          {viewMode === 'month' && (
            <div className="grid grid-cols-7 mb-0 bg-slate-200 border border-slate-300 rounded-t-xl overflow-hidden">
              {['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(day => (
                <div key={day} className="text-center py-3 text-xs md:text-sm font-bold text-slate-600 uppercase tracking-wider border-r border-slate-300 last:border-r-0">
                  {window.innerWidth < 640 ? day.substring(0, 3) : day}
                </div>
              ))}
            </div>
          )}

          {/* Dynamic Content: Grid for Month, List for Week/Day */}
          <div className={`
            ${viewMode === 'month' 
              ? 'grid grid-cols-7 gap-px bg-slate-300 border border-slate-300 rounded-b-xl overflow-hidden shadow-sm auto-rows-[minmax(80px,1fr)] md:auto-rows-[minmax(120px,1fr)]' 
              : 'flex flex-col gap-4' // Vertical stack for Week/Day
            }
          `}>
            {calendarDays.map((day, idx) => (
              viewMode === 'month' ? (
                // --- MONTH VIEW CELL ---
                <div 
                  key={idx} 
                  className={`
                    p-1 md:p-2 transition-colors flex flex-col gap-1 min-h-[80px] md:min-h-[120px]
                    ${!day.isCurrentMonth ? 'bg-slate-100 text-slate-400' : 'bg-white hover:bg-slate-50'}
                    ${day.isToday && day.isCurrentMonth ? 'bg-blue-50/50 ring-inset ring-2 ring-blue-100' : ''}
                  `}
                >
                  <div className="flex justify-between items-start">
                    <span className={`text-xs md:text-sm font-medium w-6 h-6 md:w-7 md:h-7 flex items-center justify-center rounded-full ${
                      day.isToday 
                        ? 'bg-blue-600 text-white shadow-md' 
                        : (!day.isCurrentMonth ? 'text-slate-400' : 'text-slate-700')
                    }`}>
                      {format(day.date, 'd')}
                    </span>
                    {day.events.some(e => e.isConflict) && (
                      <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-red-500 animate-pulse" title="Ada jadwal bentrok"></span>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col gap-1 overflow-y-auto mt-1 custom-scrollbar">
                    {day.events.map(event => (
                      <button
                        key={event.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEvent(event);
                        }}
                        className={`text-left px-1.5 py-0.5 md:px-2 md:py-1 rounded text-[10px] md:text-xs font-medium truncate w-full shadow-sm transition-all hover:brightness-95 ${getEventColorClass(event)}`}
                      >
                        <span className="hidden md:inline opacity-75 text-[10px] mr-1">{format(event.start, 'HH:mm')}</span>
                        {event.title}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                // --- LIST VIEW ROW (WEEK / DAY) ---
                <div 
                  key={idx}
                  className={`
                    bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col
                    ${day.isToday ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
                  `}
                >
                  {/* Date Header for the Row */}
                  <div className={`
                    px-4 py-3 border-b flex justify-between items-center
                    ${day.isToday ? 'bg-blue-50 border-blue-100' : 'bg-slate-50 border-slate-100'}
                  `}>
                    <div className="flex items-center gap-3">
                      <div className={`
                        w-10 h-10 rounded-lg flex flex-col items-center justify-center font-bold shadow-sm
                        ${day.isToday ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 border border-slate-200'}
                      `}>
                        <span className="text-xs uppercase">{format(day.date, 'EEE', {locale: id})}</span>
                        <span className="text-lg leading-none">{format(day.date, 'd')}</span>
                      </div>
                      <span className={`font-semibold ${day.isToday ? 'text-blue-700' : 'text-slate-700'}`}>
                        {format(day.date, 'MMMM yyyy', {locale: id})}
                      </span>
                    </div>
                    
                    {day.events.length > 0 && (
                       <span className="text-xs font-medium bg-white px-2 py-1 rounded border border-slate-200 text-slate-500">
                         {day.events.length} Kegiatan
                       </span>
                    )}
                  </div>

                  {/* Events List for this Day */}
                  <div className="p-2 md:p-4 space-y-2">
                    {day.events.length === 0 ? (
                      <div className="py-6 text-center text-slate-400 italic bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                        Tidak ada kegiatan terjadwal
                      </div>
                    ) : (
                      day.events.map(event => (
                        <div 
                          key={event.id}
                          onClick={() => setSelectedEvent(event)}
                          className={`
                             group cursor-pointer rounded-lg border p-3 transition-all hover:shadow-md
                             ${getEventColorClass(event).replace('border-l-4', 'border-l-4 border-t border-r border-b')}
                          `}
                        >
                           <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                              {/* Time Column */}
                              <div className="flex items-center gap-2 min-w-[120px] text-sm font-bold opacity-80">
                                <Clock size={16} />
                                {formatTimeRange(event.start, event.end)}
                              </div>

                              {/* Details Column */}
                              <div className="flex-1">
                                <div className="flex justify-between items-start">
                                  <h4 className="font-bold text-base mb-1">{event.title}</h4>
                                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 bg-black/5 px-1.5 py-0.5 rounded">
                                    {event.type}
                                  </span>
                                </div>
                                
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm opacity-75 mt-1">
                                  <div className="flex items-center gap-1">
                                    <User size={14} />
                                    <span>{event.organizer}</span>
                                  </div>
                                  {event.notes && (
                                    <span className="italic text-xs border-l border-current pl-2">
                                      {event.notes}
                                    </span>
                                  )}
                                </div>
                                
                                {event.isConflict && (
                                  <div className="mt-2 inline-flex items-center gap-1 text-xs font-bold bg-white/50 px-2 py-1 rounded text-red-700">
                                    <AlertCircle size={12} />
                                    KONFLIK JADWAL
                                  </div>
                                )}
                              </div>
                           </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )
            ))}
          </div>
        </main>
      </div>

      {/* Right Sidebar - Details & Conflicts */}
      <aside className={`
        fixed inset-y-0 right-0 z-20 w-80 bg-white border-l border-slate-200 shadow-xl transform transition-transform duration-300 flex flex-col
        ${sidebarOpen ? 'translate-x-0' : 'translate-x-full'}
        lg:relative lg:translate-x-0 lg:shadow-none lg:w-96
      `}>
        <div className="p-4 border-b border-slate-100 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Cari kegiatan..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Conflicts Alert Section */}
        {conflicts.length > 0 && (
          <div className="p-4 bg-red-50 border-b border-red-100">
            <h3 className="text-red-800 font-semibold text-sm flex items-center gap-2 mb-3">
              <AlertCircle size={16} />
              Perhatian: {conflicts.length} Konflik Jadwal
            </h3>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {conflicts.map(event => (
                <div key={event.id} 
                  className="bg-white p-2 rounded border border-red-200 text-xs shadow-sm flex items-start gap-2 group transition hover:bg-red-50"
                >
                  <div 
                    className="flex-1 cursor-pointer"
                    onClick={() => {
                      setSelectedEvent(event);
                      if (window.innerWidth < 1024) setSidebarOpen(false);
                    }}
                  >
                    <div className="font-bold text-red-700">{format(event.start, 'dd MMM')} - {event.title}</div>
                    <div className="text-red-500">{formatTimeRange(event.start, event.end)}</div>
                  </div>
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentDate(event.start);
                      setSidebarOpen(false); // Close sidebar on mobile to show calendar
                    }}
                    className="p-1.5 text-red-400 hover:text-red-700 hover:bg-red-100 rounded-md transition"
                    title="Lihat Tanggal"
                  >
                    <ArrowRight size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Event List */}
        <div className="flex-1 overflow-y-auto p-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex justify-between items-center">
            <span>{searchTerm ? 'Hasil Pencarian' : 'Agenda Bulan Ini'}</span>
            {isSyncing && <RefreshCw size={12} className="animate-spin text-blue-600" />}
          </h3>
          
          <div className="space-y-3">
            {filteredEvents
              .filter(e => isSameMonth(e.start, currentDate) || searchTerm) // Only show current month unless searching
              .map(event => (
              <div 
                key={event.id}
                onClick={() => {
                  setSelectedEvent(event);
                  if (window.innerWidth < 1024) setSidebarOpen(false);
                }}
                className={`
                  p-3 rounded-lg border cursor-pointer transition-all hover:shadow-md group relative
                  ${getEventColorClass(event).replace('border-l-4', 'border-l-4 border-t border-r border-b')}
                `}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold uppercase tracking-wide bg-white/50 text-slate-600`}>
                    {event.type}
                  </span>
                  <span className={`text-xs font-medium text-slate-500`}>
                    {format(event.start, 'd MMM')}
                  </span>
                </div>
                <h4 className={`font-semibold text-sm mb-1 text-slate-800`}>
                  {event.title}
                </h4>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="bg-white/50 px-1.5 py-0.5 rounded">{formatTimeRange(event.start, event.end)}</span>
                  <span className="truncate max-w-[120px]">{event.organizer}</span>
                </div>
              </div>
            ))}
            
            {filteredEvents.length === 0 && (
              <div className="text-center py-10 text-slate-400">
                <p className="text-sm">
                  {isSyncing ? 'Sedang memuat data...' : 'Tidak ada kegiatan ditemukan.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Modals & Overlays */}
      <EventModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      
      {/* Settings Modal - Redesigned for Sheet Sync */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-gray-900 p-4 flex justify-between items-center text-white">
               <div className="flex items-center gap-2">
                 <div className="p-1.5 bg-white/10 rounded-lg">
                   <LinkIcon size={18} />
                 </div>
                 <h2 className="font-semibold text-lg">Koneksi Database</h2>
               </div>
               <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase flex items-center gap-1 ${
                 syncStatus === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'
               }`}>
                 <span className={`w-1.5 h-1.5 rounded-full ${syncStatus === 'success' ? 'bg-green-400' : 'bg-blue-400'}`}></span>
                 Auto-Sync
               </div>
            </div>

            <div className="p-8">
              <div className="bg-white border border-slate-100 rounded-xl shadow-sm p-8 text-center mb-6 relative overflow-hidden group">
                 <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-emerald-500 transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
                 
                 <div className="inline-flex items-center justify-center w-16 h-16 bg-green-50 text-green-600 rounded-full mb-4">
                   {isSyncing ? <RefreshCw className="animate-spin" size={32} /> : <LinkIcon size={32} />}
                 </div>
                 
                 <h3 className="text-xl font-bold text-slate-800 mb-2">Sinkronisasi Otomatis</h3>
                 <p className="text-slate-500 mb-6 max-w-md mx-auto">
                   Aplikasi otomatis mengambil data terbaru dari Google Spreadsheet saat dibuka.
                 </p>

                 <div className="max-w-xl mx-auto space-y-4">
                   <div className="text-left">
                     <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5 ml-1">
                       Link Google Spreadsheet
                     </label>
                     <input 
                        type="text" 
                        value={sheetUrl}
                        onChange={(e) => setSheetUrl(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                        placeholder="https://docs.google.com/spreadsheets/d/..."
                     />
                   </div>

                   <button 
                     onClick={handleSync}
                     disabled={isSyncing}
                     className={`w-full py-3 rounded-lg font-bold text-white shadow-lg shadow-green-200 transition-all active:scale-95 flex items-center justify-center gap-2
                       ${isSyncing ? 'bg-slate-400 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600'}
                     `}
                   >
                     {isSyncing ? (
                       <>
                         <RefreshCw className="animate-spin" size={20} />
                         Menyinkronkan...
                       </>
                     ) : (
                       <>
                         <RefreshCw size={20} />
                         Paksa Sinkronisasi Ulang
                       </>
                     )}
                   </button>
                 </div>
              </div>

              {lastSynced && (
                <div className="text-center text-xs text-slate-400 flex items-center justify-center gap-1.5">
                   <CheckCircle size={12} className="text-green-500" />
                   Terakhir diperbarui: {format(lastSynced, "d MMMM yyyy, HH:mm:ss")}
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-center">
              <button onClick={() => setShowSettings(false)} className="text-sm font-medium text-slate-500 hover:text-slate-800 transition">
                Tutup Pengaturan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Assistant Floating Button - Using Env Var or hardcoded empty if not present, no manual input */}
      <Assistant events={processedEvents} apiKey={process.env.API_KEY || ''} />

    </div>
  );
};

export default App;