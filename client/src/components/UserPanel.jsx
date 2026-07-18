// Smart Portable Cabin — User Panel (After Login)
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUserBookings, createBooking } from '../utils/api';
import BookingCalendar from './BookingCalendar';
import './UserPanel.css';

const STATUS_BADGE_CLASS = {
  Pending: 'badge-pending',
  Confirmed: 'badge-confirmed',
  Completed: 'badge-completed',
  Cancelled: 'badge-cancelled',
};

export default function UserPanel() {
  const { user, logout } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Booking form state — now driven by the calendar
  const [calSelection, setCalSelection] = useState(null); // { cabin_type, start_date, end_date }
  const [form, setForm] = useState({ time: '', purpose: '' });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState({ type: '', text: '' });

  const fetchBookings = async () => {
    try {
      const data = await getUserBookings();
      setBookings(data.bookings || []);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (formErrors[name]) setFormErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleCalDateSelect = (selection) => {
    setCalSelection(selection);
    setFormMsg({ type: '', text: '' });
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();

    if (!calSelection) {
      setFormMsg({ type: 'error', text: 'Please select dates on the calendar above.' });
      return;
    }

    setSubmitting(true);
    setFormMsg({ type: '', text: '' });
    try {
      const data = await createBooking({
        cabin_type: calSelection.cabin_type,
        start_date: calSelection.start_date,
        end_date: calSelection.end_date,
        time: form.time || undefined,
        purpose: form.purpose || undefined,
      });
      setFormMsg({
        type: 'success',
        text: `Booking created! Reference: ${data.booking.reference_id}`,
      });
      setCalSelection(null);
      setForm({ time: '', purpose: '' });
      fetchBookings();
    } catch (err) {
      const errorText = err.data?.errors?.join(', ') || 'Failed to create booking.';
      setFormMsg({ type: 'error', text: errorText });

      // If it's a 409 conflict, the calendar will refresh availability
      // on next render since the cabin type hasn't changed
    } finally {
      setSubmitting(false);
    }
  };

  // Format date range for display
  const formatDateRange = (b) => {
    if (!b.start_date) return b.date || '—';
    if (b.end_date && b.end_date !== b.start_date) {
      return `${b.start_date} → ${b.end_date}`;
    }
    return b.start_date;
  };

  return (
    <div className="user-panel">
      <div className="user-panel-header">
        <div>
          <h2>Welcome, {user?.name?.split(' ')[0]}!</h2>
          <p className="text-muted">Manage your bookings and appointments</p>
        </div>
        <div className="user-panel-actions">
          <button className="btn btn-accent btn-sm" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Close' : '+ New Booking'}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Logout</button>
        </div>
      </div>

      {/* Profile Card */}
      <div className="user-profile-card">
        <div className="user-avatar">{user?.name?.charAt(0).toUpperCase()}</div>
        <div className="user-profile-info">
          <h4>{user?.name}</h4>
          <p>{user?.email} • {user?.phone}</p>
        </div>
      </div>

      {/* New Booking Flow */}
      {showForm && (
        <div className="booking-form-card">
          <h3>Request New Booking</h3>
          <p className="text-muted" style={{ marginBottom: 'var(--space-4)' }}>
            Select a cabin type and choose available dates on the calendar below.
          </p>

          {/* Calendar with availability */}
          <BookingCalendar onDateSelect={handleCalDateSelect} />

          {/* Additional fields + submit */}
          {calSelection && (
            <form onSubmit={handleBookingSubmit} className="cal-booking-form">
              <div className="cal-booking-summary">
                <div className="cal-booking-detail">
                  <span className="booking-detail-label">Cabin</span>
                  <strong>{calSelection.cabin_type}</strong>
                </div>
                <div className="cal-booking-detail">
                  <span className="booking-detail-label">Dates</span>
                  <strong>
                    {calSelection.start_date}
                    {calSelection.end_date !== calSelection.start_date && ` → ${calSelection.end_date}`}
                  </strong>
                </div>
              </div>

              <div className="booking-form-grid">
                <div className="form-group">
                  <label htmlFor="booking-time">Preferred Time (optional)</label>
                  <input id="booking-time" name="time" type="time"
                    className="form-control"
                    value={form.time} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label htmlFor="booking-purpose">Purpose (optional)</label>
                  <input id="booking-purpose" name="purpose" type="text"
                    className="form-control" placeholder="e.g., Site inspection"
                    value={form.purpose} onChange={handleChange} />
                </div>
              </div>

              {formMsg.text && (
                <div className={`booking-form-msg ${formMsg.type}`}>{formMsg.text}</div>
              )}

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Confirm Booking'}
              </button>
            </form>
          )}

          {/* Error message when no dates selected */}
          {!calSelection && formMsg.text && (
            <div className={`booking-form-msg ${formMsg.type}`}>{formMsg.text}</div>
          )}
        </div>
      )}

      {/* Bookings List */}
      <div className="user-bookings">
        <h3>Your Bookings</h3>
        {loading ? (
          <div className="flex-center" style={{ padding: '2rem' }}>
            <span className="spinner" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="bookings-empty">
            <p>No bookings yet. Click "+ New Booking" to get started.</p>
          </div>
        ) : (
          <div className="bookings-list">
            {bookings.map(b => (
              <div key={b.id} className="booking-card">
                <div className="booking-card-header">
                  <span className="booking-ref">{b.reference_id}</span>
                  <span className={`badge ${STATUS_BADGE_CLASS[b.status] || ''}`}>{b.status}</span>
                </div>
                <div className="booking-card-body">
                  <div className="booking-detail">
                    <span className="booking-detail-label">Cabin Type</span>
                    <span>{b.cabin_type}</span>
                  </div>
                  <div className="booking-detail">
                    <span className="booking-detail-label">Dates</span>
                    <span>{formatDateRange(b)}</span>
                  </div>
                  {b.time && (
                    <div className="booking-detail">
                      <span className="booking-detail-label">Time</span>
                      <span>{b.time}</span>
                    </div>
                  )}
                  {b.purpose && (
                    <div className="booking-detail">
                      <span className="booking-detail-label">Purpose</span>
                      <span>{b.purpose}</span>
                    </div>
                  )}
                  <div className="booking-detail">
                    <span className="booking-detail-label">Payment</span>
                    <span className={`badge badge-${b.payment_status === 'Paid' ? 'confirmed' : 'pending'}`} style={{fontSize:'var(--fs-xs)'}}>
                      {b.payment_status || 'Pending'}
                    </span>
                  </div>
                </div>
                <div className="booking-card-footer">
                  <span className="text-muted" style={{ fontSize: 'var(--fs-xs)' }}>
                    Booked on {new Date(b.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
