// Smart Portable Cabin — User Panel (After Login)
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUserBookings, createBooking } from '../utils/api';
import './UserPanel.css';

const CABIN_OPTIONS = [
  { value: '', label: 'Select Cabin Type' },
  { value: 'Office Cabin', label: 'Office Cabin' },
  { value: 'Security Cabin', label: 'Security Cabin' },
  { value: 'Toilet Cabin', label: 'Toilet Cabin' },
  { value: 'Site Cabin', label: 'Site Cabin' },
];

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
  const [form, setForm] = useState({ cabin_type: '', date: '', time: '', purpose: '' });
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

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.cabin_type) errs.cabin_type = 'Required';
    if (!form.date) errs.date = 'Required';
    if (!form.time) errs.time = 'Required';
    if (Object.keys(errs).length) {
      setFormErrors(errs);
      return;
    }

    setSubmitting(true);
    setFormMsg({ type: '', text: '' });
    try {
      const data = await createBooking(form);
      setFormMsg({
        type: 'success',
        text: `Booking created! Reference: ${data.booking.reference_id}${data.warning ? ' — ' + data.warning : ''}`,
      });
      setForm({ cabin_type: '', date: '', time: '', purpose: '' });
      fetchBookings();
    } catch (err) {
      setFormMsg({
        type: 'error',
        text: err.data?.errors?.join(', ') || 'Failed to create booking.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Get tomorrow's date as min for date picker
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  return (
    <div className="user-panel">
      <div className="user-panel-header">
        <div>
          <h2>Welcome, {user?.name?.split(' ')[0]}!</h2>
          <p className="text-muted">Manage your bookings and appointments</p>
        </div>
        <div className="user-panel-actions">
          <button className="btn btn-accent btn-sm" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Close Form' : '+ New Booking'}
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

      {/* New Booking Form */}
      {showForm && (
        <div className="booking-form-card">
          <h3>Request New Booking</h3>
          <form onSubmit={handleBookingSubmit}>
            <div className="booking-form-grid">
              <div className="form-group">
                <label htmlFor="booking-cabin">Cabin Type *</label>
                <select id="booking-cabin" name="cabin_type" className={`form-control ${formErrors.cabin_type ? 'error' : ''}`}
                  value={form.cabin_type} onChange={handleChange}>
                  {CABIN_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="booking-date">Preferred Date *</label>
                <input id="booking-date" name="date" type="date" min={minDate}
                  className={`form-control ${formErrors.date ? 'error' : ''}`}
                  value={form.date} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label htmlFor="booking-time">Preferred Time *</label>
                <input id="booking-time" name="time" type="time"
                  className={`form-control ${formErrors.time ? 'error' : ''}`}
                  value={form.time} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label htmlFor="booking-purpose">Purpose</label>
                <input id="booking-purpose" name="purpose" type="text"
                  className="form-control" placeholder="e.g., Site inspection"
                  value={form.purpose} onChange={handleChange} />
              </div>
            </div>
            {formMsg.text && (
              <div className={`booking-form-msg ${formMsg.type}`}>{formMsg.text}</div>
            )}
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Request Booking'}
            </button>
          </form>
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
            <p>No bookings yet. Click "New Booking" to get started.</p>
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
                    <span className="booking-detail-label">Date</span>
                    <span>{b.date}</span>
                  </div>
                  <div className="booking-detail">
                    <span className="booking-detail-label">Time</span>
                    <span>{b.time}</span>
                  </div>
                  {b.purpose && (
                    <div className="booking-detail">
                      <span className="booking-detail-label">Purpose</span>
                      <span>{b.purpose}</span>
                    </div>
                  )}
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
