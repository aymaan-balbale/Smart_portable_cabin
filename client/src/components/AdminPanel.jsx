// Smart Portable Cabin — Admin Panel
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getAdminBookings, updateBookingStatus,
  getAdminQueries, updateQueryStatus,
} from '../utils/api';
import './AdminPanel.css';

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
const QUERY_STATUSES = ['New', 'Contacted', 'Closed'];

export default function AdminPanel() {
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', date_from: '', date_to: '', search: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'bookings') {
        const data = await getAdminBookings(filters);
        setBookings(data.bookings || []);
      } else {
        const data = await getAdminQueries(filters);
        setQueries(data.queries || []);
      }
    } catch {
      // handle silently
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [activeTab, filters]);

  const handleStatusChange = async (id, newStatus, type) => {
    try {
      if (type === 'booking') {
        await updateBookingStatus(id, newStatus);
      } else {
        await updateQueryStatus(id, newStatus);
      }
      fetchData();
    } catch (err) {
      alert('Failed to update status: ' + (err.data?.error || 'Unknown error'));
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <div>
          <h2>Admin Dashboard</h2>
          <p className="text-muted">Manage bookings and customer queries</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={logout}>Logout</button>
      </div>

      {/* Tabs */}
      <div className="admin-tabs">
        <button
          className={`admin-tab ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => { setActiveTab('bookings'); setFilters({ status: '', date_from: '', date_to: '', search: '' }); }}
        >
          Bookings
          <span className="admin-tab-count">{bookings.length}</span>
        </button>
        <button
          className={`admin-tab ${activeTab === 'queries' ? 'active' : ''}`}
          onClick={() => { setActiveTab('queries'); setFilters({ status: '', date_from: '', date_to: '', search: '' }); }}
        >
          Queries
          <span className="admin-tab-count">{queries.length}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="admin-filters">
        <input
          type="text"
          name="search"
          className="form-control"
          placeholder="Search name, email, phone..."
          value={filters.search}
          onChange={handleFilterChange}
        />
        <select name="status" className="form-control" value={filters.status} onChange={handleFilterChange}>
          <option value="">All Statuses</option>
          {(activeTab === 'bookings' ? BOOKING_STATUSES : QUERY_STATUSES).map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input type="date" name="date_from" className="form-control" value={filters.date_from} onChange={handleFilterChange} />
        <input type="date" name="date_to" className="form-control" value={filters.date_to} onChange={handleFilterChange} />
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex-center" style={{ padding: '3rem' }}>
          <span className="spinner" />
        </div>
      ) : activeTab === 'bookings' ? (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Customer</th>
                <th>Cabin Type</th>
                <th>Date</th>
                <th>Time</th>
                <th>Purpose</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr><td colSpan="8" className="admin-empty">No bookings found</td></tr>
              ) : bookings.map(b => (
                <tr key={b.id}>
                  <td><span className="booking-ref">{b.reference_id}</span></td>
                  <td>
                    <div className="admin-customer">
                      <strong>{b.user_name}</strong>
                      <span>{b.user_email}</span>
                      <span>{b.user_phone}</span>
                    </div>
                  </td>
                  <td>{b.cabin_type}</td>
                  <td>{b.date}</td>
                  <td>{b.time}</td>
                  <td>{b.purpose || '—'}</td>
                  <td>
                    <select
                      className="admin-status-select"
                      value={b.status}
                      onChange={(e) => handleStatusChange(b.id, e.target.value, 'booking')}
                    >
                      {BOOKING_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>{new Date(b.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>City</th>
                <th>Cabin Type</th>
                <th>Message</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {queries.length === 0 ? (
                <tr><td colSpan="9" className="admin-empty">No queries found</td></tr>
              ) : queries.map(q => (
                <tr key={q.id}>
                  <td>{q.id}</td>
                  <td><strong>{q.name}</strong></td>
                  <td>{q.phone}</td>
                  <td>{q.email}</td>
                  <td>{q.city || '—'}</td>
                  <td>{q.cabin_type || '—'}</td>
                  <td className="admin-msg-cell">{q.message || '—'}</td>
                  <td>
                    <select
                      className="admin-status-select"
                      value={q.status}
                      onChange={(e) => handleStatusChange(q.id, e.target.value, 'query')}
                    >
                      {QUERY_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>{new Date(q.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
