import React from 'react';
import { ChurchEvent, EventType } from '../types';
import { formatTimeRange, formatDateFull } from '../utils/scheduleUtils';
import { Calendar, Clock, User, FileText, AlertTriangle, X } from 'lucide-react';

interface EventModalProps {
  event: ChurchEvent | null;
  onClose: () => void;
}

export const EventModal: React.FC<EventModalProps> = ({ event, onClose }) => {
  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className={`p-6 ${event.isConflict ? 'bg-red-50' : 'bg-slate-50'} border-b border-slate-100 flex justify-between items-start`}>
          <div>
            <h2 className="text-xl font-bold text-slate-800">{event.title}</h2>
            <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium mt-2 border ${
              event.isConflict ? 'bg-red-100 text-red-700 border-red-200' : 'bg-blue-100 text-blue-700 border-blue-200'
            }`}>
              {event.type}
            </span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {event.isConflict && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-3 text-red-700 text-sm">
              <AlertTriangle className="shrink-0 mt-0.5" size={16} />
              <div>
                <p className="font-semibold">Jadwal Bertabrakan!</p>
                <p>Event ini memiliki waktu yang tumpang tindih dengan event lain.</p>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-slate-600">
              <Calendar size={18} className="text-slate-400" />
              <span>{formatDateFull(event.start)}</span>
            </div>
            
            <div className="flex items-center gap-3 text-slate-600">
              <Clock size={18} className="text-slate-400" />
              <span>{formatTimeRange(event.start, event.end)}</span>
            </div>

            <div className="flex items-center gap-3 text-slate-600">
              <User size={18} className="text-slate-400" />
              <div>
                <span className="text-xs text-slate-400 block uppercase tracking-wider">Penyelenggara</span>
                <span className="font-medium">{event.organizer}</span>
              </div>
            </div>

            {event.notes && (
              <div className="flex items-start gap-3 text-slate-600 pt-2 border-t border-slate-100 mt-2">
                <FileText size={18} className="text-slate-400 mt-1" />
                <div>
                  <span className="text-xs text-slate-400 block uppercase tracking-wider">Catatan</span>
                  <p className="text-sm leading-relaxed">{event.notes}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium text-sm shadow-sm transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};