// Smart Portable Cabin — Booking/Query Detail Modal
import { useState } from 'react';
import './BookingDetailModal.css';

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
const PAYMENT_STATUSES = ['Pending', 'Paid'];
const QUERY_STATUSES = ['New', 'Contacted', 'Closed'];

const STATUS_BADGE = {
  Pending: 'badge-pending',
  Confirmed: 'badge-confirmed',
  Completed: 'badge-completed',
  Cancelled: 'badge-cancelled',
  New: 'badge-pending',
  Contacted: 'badge-confirmed',
  Closed: 'badge-completed',
};

export default function BookingDetailModal({ item, type, onClose, onUpdate }) {
  const [updating, setUpdating] = useState(false);
  const [status, setStatus] = useState(item?.status || '');
  const [paymentStatus, setPaymentStatus] = useState(item?.payment_status || 'Pending');

  if (!item) return null;

  const handleStatusUpdate = async () => {
    setUpdating(true);
    try {
      if (type === 'booking') {
        await onUpdate(item.id, { status, payment_status: paymentStatus });
      } else {
        await onUpdate(item.id, status);
      }
      onClose();
    } catch {
      alert('Failed to update. Please try again.');
    } finally {
      setUpdating(false);
    }
  };

  const isBooking = type === 'booking';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h3>{isBooking ? item.reference_id : `Query #${item.id}`}</h3>
            <span className={`badge ${STATUS_BADGE[item.status] || ''}`}>{item.status}</span>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          {isBooking ? (
            <>
              {/* Customer Info */}
              <div className="modal-section">
                <h5 className="modal-section-title">Customer</h5>
                <div className="modal-detail-grid">
                  <div className="modal-detail">
                    <span className="modal-detail-label">Name</span>
                    <span>{item.user_name}</span>
                  </div>
                  <div className="modal-detail">
                    <span className="modal-detail-label">Email</span>
                    <span>{item.user_email}</span>
                  </div>
                  <div className="modal-detail">
                    <span className="modal-detail-label">Phone</span>
                    <span>{item.user_phone}</span>
                  </div>
                </div>
              </div>

              {/* Booking Details */}
              <div className="modal-section">
                <h5 className="modal-section-title">Booking Details</h5>
                <div className="modal-detail-grid">
                  <div className="modal-detail">
                    <span className="modal-detail-label">Cabin Type</span>
                    <span>{item.cabin_type}</span>
                  </div>
                  <div className="modal-detail">
                    <span className="modal-detail-label">Start Date</span>
                    <span>{item.start_date || item.date}</span>
                  </div>
                  <div className="modal-detail">
                    <span className="modal-detail-label">End Date</span>
                    <span>{item.end_date || item.date}</span>
                  </div>
                  {item.time && (
                    <div className="modal-detail">
                      <span className="modal-detail-label">Time</span>
                      <span>{item.time}</span>
                    </div>
                  )}
                  {item.purpose && (
                    <div className="modal-detail modal-detail-full">
                      <span className="modal-detail-label">Purpose</span>
                      <span>{item.purpose}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Timeline */}
              <div className="modal-section">
                <h5 className="modal-section-title">Timeline</h5>
                <div className="modal-timeline">
                  <div className="modal-timeline-item">
                    <div className="modal-timeline-dot created" />
                    <div className="modal-timeline-content">
                      <span>Booking created</span>
                      <span className="modal-timeline-date">
                        {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
                      </span>
                    </div>
                  </div>
                  {item.status_updated_at && item.status_updated_at !== item.created_at && (
                    <div className="modal-timeline-item">
                      <div className={`modal-timeline-dot ${item.status.toLowerCase()}`} />
                      <div className="modal-timeline-content">
                        <span>Status changed to <strong>{item.status}</strong></span>
                        <span className="modal-timeline-date">
                          {new Date(item.status_updated_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Update */}
              <div className="modal-section modal-actions-section">
                <h5 className="modal-section-title">Update</h5>
                <div className="modal-update-row">
                  <div className="modal-update-field">
                    <label>Status</label>
                    <select value={status} onChange={e => setStatus(e.target.value)} className="form-control">
                      {BOOKING_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="modal-update-field">
                    <label>Payment</label>
                    <select value={paymentStatus} onChange={e => setPaymentStatus(e.target.value)} className="form-control">
                      {PAYMENT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={handleStatusUpdate}
                    disabled={updating}
                  >
                    {updating ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Query Details */}
              <div className="modal-section">
                <h5 className="modal-section-title">Contact Info</h5>
                <div className="modal-detail-grid">
                  <div className="modal-detail">
                    <span className="modal-detail-label">Name</span>
                    <span>{item.name}</span>
                  </div>
                  <div className="modal-detail">
                    <span className="modal-detail-label">Email</span>
                    <span>{item.email}</span>
                  </div>
                  <div className="modal-detail">
                    <span className="modal-detail-label">Phone</span>
                    <span>{item.phone}</span>
                  </div>
                  <div className="modal-detail">
                    <span className="modal-detail-label">City</span>
                    <span>{item.city || '—'}</span>
                  </div>
                  <div className="modal-detail">
                    <span className="modal-detail-label">Cabin Type</span>
                    <span>{item.cabin_type || '—'}</span>
                  </div>
                </div>
              </div>

              {item.message && (
                <div className="modal-section">
                  <h5 className="modal-section-title">Message</h5>
                  <div className="modal-message">{item.message}</div>
                </div>
              )}

              <div className="modal-section">
                <h5 className="modal-section-title">Submitted</h5>
                <span className="text-muted" style={{ fontSize: 'var(--fs-sm)' }}>
                  {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
                </span>
              </div>

              {/* Status Update */}
              <div className="modal-section modal-actions-section">
                <h5 className="modal-section-title">Update Status</h5>
                <div className="modal-update-row">
                  <div className="modal-update-field">
                    <label>Status</label>
                    <select value={status} onChange={e => setStatus(e.target.value)} className="form-control">
                      {QUERY_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={handleStatusUpdate}
                    disabled={updating}
                  >
                    {updating ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
