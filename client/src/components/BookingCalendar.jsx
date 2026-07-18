// Smart Portable Cabin — Booking Calendar Component
//
// Uses react-big-calendar for month-view with color-coded availability.
// Fetches per-month availability from GET /api/availability.

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import { getAvailability } from '../utils/api';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import './BookingCalendar.css';

const localizer = momentLocalizer(moment);

const CABIN_OPTIONS = [
  { value: 'Office Cabin', label: 'Office Cabin' },
  { value: 'Security Cabin', label: 'Security Cabin' },
  { value: 'Toilet Cabin', label: 'Toilet Cabin' },
  { value: 'Site Cabin', label: 'Site Cabin' },
];

const STATUS_COLORS = {
  available: { bg: 'rgba(34,197,94,0.12)', border: '#22c55e', text: '#16a34a' },
  pending:   { bg: 'rgba(245,158,11,0.15)', border: '#f59e0b', text: '#d97706' },
  booked:    { bg: 'rgba(239,68,68,0.12)',   border: '#ef4444', text: '#dc2626' },
};

export default function BookingCalendar({ onDateSelect }) {
  const [cabinType, setCabinType] = useState(CABIN_OPTIONS[0].value);
  const [currentMonth, setCurrentMonth] = useState(moment().format('YYYY-MM'));
  const [availability, setAvailability] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedRange, setSelectedRange] = useState({ start: null, end: null });

  // Fetch availability when cabin type or month changes
  const fetchAvailability = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAvailability(cabinType, currentMonth);
      setAvailability(data.days || {});
    } catch {
      setAvailability({});
    } finally {
      setLoading(false);
    }
  }, [cabinType, currentMonth]);

  useEffect(() => { fetchAvailability(); }, [fetchAvailability]);

  // Convert availability data to calendar events for visual display
  const events = useMemo(() => {
    const evts = [];
    Object.entries(availability).forEach(([dateStr, status]) => {
      if (status !== 'available') {
        evts.push({
          title: status === 'booked' ? 'Booked' : 'Pending',
          start: new Date(dateStr),
          end: new Date(dateStr),
          allDay: true,
          status,
        });
      }
    });
    return evts;
  }, [availability]);

  // Color-code calendar days based on availability
  const dayPropGetter = useCallback((date) => {
    const dateStr = moment(date).format('YYYY-MM-DD');
    const status = availability[dateStr];
    const isPast = moment(date).isBefore(moment(), 'day');

    if (isPast) {
      return { className: 'cal-day-past' };
    }

    // Highlight selected range
    if (selectedRange.start && selectedRange.end) {
      const d = moment(date);
      if (d.isBetween(moment(selectedRange.start), moment(selectedRange.end), 'day', '[]')) {
        return { className: 'cal-day-selected' };
      }
    }

    if (status === 'booked') return { className: 'cal-day-booked' };
    if (status === 'pending') return { className: 'cal-day-pending' };
    if (status === 'available') return { className: 'cal-day-available' };

    return {};
  }, [availability, selectedRange]);

  // Event styling
  const eventPropGetter = useCallback((event) => {
    const colors = STATUS_COLORS[event.status] || STATUS_COLORS.available;
    return {
      style: {
        backgroundColor: colors.bg,
        color: colors.text,
        border: `1px solid ${colors.border}`,
        borderRadius: '4px',
        fontSize: '0.7rem',
        padding: '1px 4px',
      },
    };
  }, []);

  // Handle date selection (click or range select)
  const handleSelectSlot = useCallback(({ start, end }) => {
    const startStr = moment(start).format('YYYY-MM-DD');
    const endStr = moment(end).subtract(1, 'day').format('YYYY-MM-DD'); // RBC end is exclusive
    const actualEnd = endStr < startStr ? startStr : endStr;

    // Check if any day in the range is booked
    let hasConflict = false;
    const d = moment(start);
    const endMoment = moment(actualEnd);
    while (d.isSameOrBefore(endMoment, 'day')) {
      const dayStatus = availability[d.format('YYYY-MM-DD')];
      if (dayStatus === 'booked' || dayStatus === 'pending') {
        hasConflict = true;
        break;
      }
      d.add(1, 'day');
    }

    if (hasConflict) {
      return; // Don't allow selecting booked/pending dates
    }

    // Check for past dates
    if (moment(start).isBefore(moment(), 'day')) {
      return;
    }

    setSelectedRange({ start: startStr, end: actualEnd });
    if (onDateSelect) {
      onDateSelect({
        cabin_type: cabinType,
        start_date: startStr,
        end_date: actualEnd,
      });
    }
  }, [availability, cabinType, onDateSelect]);

  // Handle month navigation
  const handleNavigate = useCallback((newDate) => {
    setCurrentMonth(moment(newDate).format('YYYY-MM'));
    setSelectedRange({ start: null, end: null });
  }, []);

  return (
    <div className="booking-calendar">
      {/* Cabin Type Selector */}
      <div className="cal-controls">
        <div className="cal-cabin-select">
          <label>Select Cabin Type:</label>
          <div className="cal-cabin-chips">
            {CABIN_OPTIONS.map(opt => (
              <button
                key={opt.value}
                className={`cal-chip ${cabinType === opt.value ? 'active' : ''}`}
                onClick={() => {
                  setCabinType(opt.value);
                  setSelectedRange({ start: null, end: null });
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="cal-legend">
        <div className="cal-legend-item">
          <span className="cal-legend-dot available" />
          <span>Available</span>
        </div>
        <div className="cal-legend-item">
          <span className="cal-legend-dot pending" />
          <span>Pending</span>
        </div>
        <div className="cal-legend-item">
          <span className="cal-legend-dot booked" />
          <span>Booked</span>
        </div>
        <div className="cal-legend-item">
          <span className="cal-legend-dot selected" />
          <span>Selected</span>
        </div>
      </div>

      {/* Calendar */}
      <div className={`cal-wrapper ${loading ? 'cal-loading' : ''}`}>
        {loading && (
          <div className="cal-spinner-overlay">
            <span className="spinner" />
          </div>
        )}
        <Calendar
          localizer={localizer}
          events={events}
          views={['month']}
          defaultView="month"
          selectable
          onSelectSlot={handleSelectSlot}
          onNavigate={handleNavigate}
          dayPropGetter={dayPropGetter}
          eventPropGetter={eventPropGetter}
          popup
          style={{ minHeight: 420 }}
        />
      </div>

      {/* Selected Range Display */}
      {selectedRange.start && (
        <div className="cal-selected-info">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <span>
            Selected: <strong>{moment(selectedRange.start).format('MMM D, YYYY')}</strong>
            {selectedRange.end !== selectedRange.start && (
              <> → <strong>{moment(selectedRange.end).format('MMM D, YYYY')}</strong>
              {' '}({moment(selectedRange.end).diff(moment(selectedRange.start), 'days') + 1} days)</>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
