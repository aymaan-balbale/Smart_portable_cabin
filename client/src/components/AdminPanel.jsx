// Smart Portable Cabin — Admin Panel
import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getAdminBookings, updateBookingStatus,
  getAdminQueries, updateQueryStatus,
} from '../utils/api';
import AdminDashboard from './AdminDashboard';
import BookingDetailModal from './BookingDetailModal';
import './AdminPanel.css';

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
const QUERY_STATUSES = ['New', 'Contacted', 'Closed'];
const CABIN_TYPES = ['Office Cabin', 'Security Cabin', 'Toilet Cabin', 'Site Cabin'];
const PAYMENT_STATUSES = ['Pending', 'Paid'];

// Debounce helper
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

// Parse URL search params into filters object
function getFiltersFromURL() {
  const params = new URLSearchParams(window.location.search);
  return {
    search: params.get('search') || '',
    status: params.get('status') || '',
    cabin_type: params.get('cabin_type') || '',
    payment_status: params.get('payment_status') || '',
    date_from: params.get('date_from') || '',
    date_to: params.get('date_to') || '',
    sort_by: params.get('sort_by') || 'created_at',
    sort_order: params.get('sort_order') || 'desc',
    page: parseInt(params.get('page') || '1', 10),
  };
}

export default function AdminPanel() {
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [bookings, setBookings] = useState([]);
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState(getFiltersFromURL());
  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput, 350);
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalType, setModalType] = useState(null);
  const didMountRef = useRef(false);

  // Sync debounced search into filters
  useEffect(() => {
    if (didMountRef.current) {
      setFilters(prev => ({ ...prev, search: debouncedSearch, page: 1 }));
    } else {
      didMountRef.current = true;
    }
  }, [debouncedSearch]);

  // Sync filters to URL
  useEffect(() => {
    if (activeTab === 'dashboard') return;
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v && v !== 'created_at' && v !== 'desc' && v !== 1) {
        params.set(k, v);
      }
    });
    // Only non-default values
    if (filters.sort_by !== 'created_at') params.set('sort_by', filters.sort_by);
    if (filters.sort_order !== 'desc') params.set('sort_order', filters.sort_order);
    if (filters.page > 1) params.set('page', filters.page);

    const search = params.toString();
    const newUrl = search ? `${window.location.pathname}?${search}` : window.location.pathname;
    window.history.replaceState(null, '', newUrl);
  }, [filters, activeTab]);

  // Fetch data
  const fetchData = useCallback(async () => {
    if (activeTab === 'dashboard') return;
    setLoading(true);
    try {
      if (activeTab === 'bookings') {
        const data = await getAdminBookings(filters);
        setBookings(data.bookings || []);
        setPagination({ total: data.total, page: data.page, pages: data.pages });
      } else {
        const data = await getAdminQueries(filters);
        setQueries(data.queries || []);
        setPagination({ total: data.total, page: data.page, pages: data.pages });
      }
    } catch {
      // handle silently
    } finally {
      setLoading(false);
    }
  }, [activeTab, filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Filter handlers
  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const toggleStatusFilter = (statusValue) => {
    setFilters(prev => {
      const current = prev.status ? prev.status.split(',') : [];
      const updated = current.includes(statusValue)
        ? current.filter(s => s !== statusValue)
        : [...current, statusValue];
      return { ...prev, status: updated.join(','), page: 1 };
    });
  };

  const toggleCabinFilter = (cabinValue) => {
    setFilters(prev => {
      const current = prev.cabin_type ? prev.cabin_type.split(',') : [];
      const updated = current.includes(cabinValue)
        ? current.filter(s => s !== cabinValue)
        : [...current, cabinValue];
      return { ...prev, cabin_type: updated.join(','), page: 1 };
    });
  };

  const togglePaymentFilter = (payValue) => {
    setFilters(prev => {
      const current = prev.payment_status ? prev.payment_status.split(',') : [];
      const updated = current.includes(payValue)
        ? current.filter(s => s !== payValue)
        : [...current, payValue];
      return { ...prev, payment_status: updated.join(','), page: 1 };
    });
  };

  // Sort handler
  const toggleSort = (column) => {
    setFilters(prev => ({
      ...prev,
      sort_by: column,
      sort_order: prev.sort_by === column && prev.sort_order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const SortIcon = ({ column }) => {
    if (filters.sort_by !== column) {
      return <span className="sort-icon inactive">↕</span>;
    }
    return <span className="sort-icon active">{filters.sort_order === 'asc' ? '↑' : '↓'}</span>;
  };

  // Modal handlers
  const openDetail = (item, type) => {
    setSelectedItem(item);
    setModalType(type);
  };

  const handleModalUpdate = async (id, updates) => {
    if (modalType === 'booking') {
      await updateBookingStatus(id, updates);
    } else {
      await updateQueryStatus(id, updates);
    }
    fetchData();
  };

  // Tab switch
  const switchTab = (tab) => {
    setActiveTab(tab);
    if (tab !== 'dashboard') {
      setFilters({ search: '', status: '', cabin_type: '', payment_status: '', date_from: '', date_to: '', sort_by: 'created_at', sort_order: 'desc', page: 1 });
      setSearchInput('');
    }
  };

  const activeStatuses = filters.status ? filters.status.split(',') : [];
  const activeCabins = filters.cabin_type ? filters.cabin_type.split(',') : [];
  const activePayment = filters.payment_status ? filters.payment_status.split(',') : [];

  return (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <div>
          <h2>Admin Dashboard</h2>
          <p className="text-muted">Manage bookings, queries, and analytics</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={logout}>Logout</button>
      </div>

      {/* Tabs */}
      <div className="admin-tabs">
        <button
          className={`admin-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => switchTab('dashboard')}
        >
          📊 Dashboard
        </button>
        <button
          className={`admin-tab ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => switchTab('bookings')}
        >
          Bookings
          {activeTab === 'bookings' && <span className="admin-tab-count">{pagination.total}</span>}
        </button>
        <button
          className={`admin-tab ${activeTab === 'queries' ? 'active' : ''}`}
          onClick={() => switchTab('queries')}
        >
          Queries
          {activeTab === 'queries' && <span className="admin-tab-count">{pagination.total}</span>}
        </button>
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && <AdminDashboard />}

      {/* Table Tabs */}
      {activeTab !== 'dashboard' && (
        <>
          {/* Search + Filters */}
          <div className="admin-search-bar">
            <div className="admin-search-input-wrap">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--neutral-400)" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                type="text"
                className="admin-search-input"
                placeholder="Search name, email, phone, reference ID..."
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
              />
              {searchInput && (
                <button className="admin-search-clear" onClick={() => { setSearchInput(''); }}>✕</button>
              )}
            </div>
          </div>

          {/* Filter Chips */}
          <div className="admin-filter-bar">
            {/* Status checkboxes */}
            <div className="admin-filter-group">
              <span className="admin-filter-label">Status:</span>
              {(activeTab === 'bookings' ? BOOKING_STATUSES : QUERY_STATUSES).map(s => (
                <label key={s} className={`admin-filter-chip ${activeStatuses.includes(s) ? 'active' : ''}`}>
                  <input
                    type="checkbox"
                    checked={activeStatuses.includes(s)}
                    onChange={() => toggleStatusFilter(s)}
                  />
                  {s}
                </label>
              ))}
            </div>

            {activeTab === 'bookings' && (
              <>
                {/* Cabin type */}
                <div className="admin-filter-group">
                  <span className="admin-filter-label">Cabin:</span>
                  {CABIN_TYPES.map(c => (
                    <label key={c} className={`admin-filter-chip ${activeCabins.includes(c) ? 'active' : ''}`}>
                      <input
                        type="checkbox"
                        checked={activeCabins.includes(c)}
                        onChange={() => toggleCabinFilter(c)}
                      />
                      {c.replace(' Cabin', '')}
                    </label>
                  ))}
                </div>

                {/* Payment */}
                <div className="admin-filter-group">
                  <span className="admin-filter-label">Payment:</span>
                  {PAYMENT_STATUSES.map(p => (
                    <label key={p} className={`admin-filter-chip ${activePayment.includes(p) ? 'active' : ''}`}>
                      <input
                        type="checkbox"
                        checked={activePayment.includes(p)}
                        onChange={() => togglePaymentFilter(p)}
                      />
                      {p}
                    </label>
                  ))}
                </div>
              </>
            )}

            {/* Date range */}
            <div className="admin-filter-group">
              <span className="admin-filter-label">Date:</span>
              <input type="date" className="admin-filter-date" value={filters.date_from}
                onChange={e => updateFilter('date_from', e.target.value)} />
              <span className="admin-filter-separator">→</span>
              <input type="date" className="admin-filter-date" value={filters.date_to}
                onChange={e => updateFilter('date_to', e.target.value)} />
            </div>

            {/* Clear all */}
            {(filters.status || filters.cabin_type || filters.payment_status || filters.date_from || filters.date_to) && (
              <button className="admin-filter-clear" onClick={() => {
                setFilters(prev => ({ ...prev, status: '', cabin_type: '', payment_status: '', date_from: '', date_to: '', page: 1 }));
              }}>
                ✕ Clear Filters
              </button>
            )}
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
                    <th className="sortable" onClick={() => toggleSort('reference_id')}>
                      Ref <SortIcon column="reference_id" />
                    </th>
                    <th>Customer</th>
                    <th className="sortable" onClick={() => toggleSort('cabin_type')}>
                      Cabin <SortIcon column="cabin_type" />
                    </th>
                    <th className="sortable" onClick={() => toggleSort('start_date')}>
                      Dates <SortIcon column="start_date" />
                    </th>
                    <th className="sortable" onClick={() => toggleSort('status')}>
                      Status <SortIcon column="status" />
                    </th>
                    <th>Payment</th>
                    <th className="sortable" onClick={() => toggleSort('created_at')}>
                      Created <SortIcon column="created_at" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.length === 0 ? (
                    <tr><td colSpan="7" className="admin-empty">No bookings found</td></tr>
                  ) : bookings.map(b => (
                    <tr key={b.id} className="admin-row-clickable" onClick={() => openDetail(b, 'booking')}>
                      <td><span className="booking-ref">{b.reference_id}</span></td>
                      <td>
                        <div className="admin-customer">
                          <strong>{b.user_name}</strong>
                          <span>{b.user_email}</span>
                        </div>
                      </td>
                      <td>{b.cabin_type}</td>
                      <td>
                        <span className="admin-date-range">
                          {b.start_date || b.date}
                          {b.end_date && b.end_date !== b.start_date && ` → ${b.end_date}`}
                        </span>
                      </td>
                      <td><span className={`badge badge-${b.status?.toLowerCase()}`}>{b.status}</span></td>
                      <td><span className={`badge badge-sm badge-${b.payment_status === 'Paid' ? 'confirmed' : 'pending'}`}>{b.payment_status || 'Pending'}</span></td>
                      <td className="text-muted">{new Date(b.created_at).toLocaleDateString()}</td>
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
                    <th className="sortable" onClick={() => toggleSort('name')}>
                      Name <SortIcon column="name" />
                    </th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>City</th>
                    <th>Cabin Type</th>
                    <th className="sortable" onClick={() => toggleSort('status')}>
                      Status <SortIcon column="status" />
                    </th>
                    <th className="sortable" onClick={() => toggleSort('created_at')}>
                      Date <SortIcon column="created_at" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {queries.length === 0 ? (
                    <tr><td colSpan="8" className="admin-empty">No queries found</td></tr>
                  ) : queries.map(q => (
                    <tr key={q.id} className="admin-row-clickable" onClick={() => openDetail(q, 'query')}>
                      <td>{q.id}</td>
                      <td><strong>{q.name}</strong></td>
                      <td>{q.phone}</td>
                      <td>{q.email}</td>
                      <td>{q.city || '—'}</td>
                      <td>{q.cabin_type || '—'}</td>
                      <td><span className={`badge badge-${q.status?.toLowerCase()}`}>{q.status}</span></td>
                      <td className="text-muted">{new Date(q.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="admin-pagination">
              <button
                className="btn btn-ghost btn-sm"
                disabled={filters.page <= 1}
                onClick={() => updateFilter('page', filters.page - 1)}
              >
                ← Previous
              </button>
              <span className="admin-pagination-info">
                Page {filters.page} of {pagination.pages} ({pagination.total} total)
              </span>
              <button
                className="btn btn-ghost btn-sm"
                disabled={filters.page >= pagination.pages}
                onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      {selectedItem && (
        <BookingDetailModal
          item={selectedItem}
          type={modalType}
          onClose={() => { setSelectedItem(null); setModalType(null); }}
          onUpdate={handleModalUpdate}
        />
      )}
    </div>
  );
}
