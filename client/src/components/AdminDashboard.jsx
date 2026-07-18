// Smart Portable Cabin — Admin Dashboard (Analytics)
import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import {
  getAdminStatsSummary,
  getAdminStatsByMonth,
  getAdminStatsByCabinType,
  getAdminRecentActivity,
} from '../utils/api';
import './AdminDashboard.css';

const PIE_COLORS = ['#4A7C9B', '#FF6B35', '#22c55e', '#8b5cf6', '#f59e0b', '#ec4899'];

const ACTIVITY_ICONS = {
  booking_created: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4A7C9B" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  ),
  status_changed: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
      <path d="M23 4v6h-6M1 20v-6h6" /><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
    </svg>
  ),
  query_submitted: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  ),
  user_registered: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2">
      <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="8.5" cy="7" r="4" /><path d="M20 8v6M23 11h-6" />
    </svg>
  ),
};

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [monthData, setMonthData] = useState([]);
  const [cabinTypeData, setCabinTypeData] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAll() {
      setLoading(true);
      try {
        const [sumRes, monthRes, cabinRes, actRes] = await Promise.all([
          getAdminStatsSummary(),
          getAdminStatsByMonth(),
          getAdminStatsByCabinType(),
          getAdminRecentActivity(),
        ]);
        setSummary(sumRes);
        setMonthData(monthRes.months || []);
        setCabinTypeData(cabinRes.cabin_types || []);
        setActivity(actRes.events || []);
      } catch {
        // handle silently
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="dashboard">
        <div className="dashboard-loading">
          <div className="dash-skeleton-grid">
            {[1,2,3,4].map(i => <div key={i} className="dash-skeleton-card" />)}
          </div>
          <div className="dash-skeleton-chart" />
        </div>
      </div>
    );
  }

  const kpis = summary ? [
    { label: 'Total Bookings', value: summary.total_bookings, icon: 'calendar', color: '#4A7C9B' },
    { label: 'Pending', value: summary.pending_bookings, icon: 'clock', color: '#f59e0b' },
    { label: 'Paid', value: summary.payment_paid, icon: 'check', color: '#22c55e' },
    { label: 'New Queries', value: summary.new_queries, icon: 'message', color: '#FF6B35' },
  ] : [];

  // Monthly growth: compare last two months
  const currentMonth = monthData.length > 0 ? monthData[monthData.length - 1] : null;
  const prevMonth = monthData.length > 1 ? monthData[monthData.length - 2] : null;
  const growthPct = currentMonth && prevMonth && prevMonth.count > 0
    ? Math.round(((currentMonth.count - prevMonth.count) / prevMonth.count) * 100)
    : null;

  return (
    <div className="dashboard">
      {/* KPI Cards */}
      <div className="dash-kpi-grid">
        {kpis.map((kpi, i) => (
          <div key={i} className="dash-kpi-card">
            <div className="dash-kpi-icon" style={{ background: `${kpi.color}15`, color: kpi.color }}>
              {kpi.icon === 'calendar' && (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              )}
              {kpi.icon === 'clock' && (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
                </svg>
              )}
              {kpi.icon === 'check' && (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><path d="M22 4L12 14.01l-3-3" />
                </svg>
              )}
              {kpi.icon === 'message' && (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                </svg>
              )}
            </div>
            <div className="dash-kpi-content">
              <span className="dash-kpi-value">{kpi.value}</span>
              <span className="dash-kpi-label">{kpi.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="dash-charts-grid">
        {/* Bookings by Month */}
        <div className="dash-chart-card">
          <div className="dash-chart-header">
            <h4>Bookings by Month</h4>
            {growthPct !== null && (
              <span className={`dash-growth ${growthPct >= 0 ? 'positive' : 'negative'}`}>
                {growthPct >= 0 ? '↑' : '↓'} {Math.abs(growthPct)}% vs last month
              </span>
            )}
          </div>
          {monthData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  tickFormatter={(v) => {
                    const [y, m] = v.split('-');
                    return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(m)-1] || v;
                  }}
                />
                <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13 }}
                  labelFormatter={(v) => `Month: ${v}`}
                />
                <Bar dataKey="count" fill="#4A7C9B" radius={[4,4,0,0]} name="Bookings" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="dash-chart-empty">No booking data yet</div>
          )}
        </div>

        {/* Bookings by Cabin Type */}
        <div className="dash-chart-card">
          <div className="dash-chart-header">
            <h4>By Cabin Type</h4>
          </div>
          {cabinTypeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={cabinTypeData}
                  dataKey="count"
                  nameKey="cabin_type"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                  label={({ percentage }) => `${percentage}%`}
                >
                  {cabinTypeData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13 }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="dash-chart-empty">No booking data yet</div>
          )}
        </div>
      </div>

      {/* Bottom Row: Summary Cards + Activity Feed */}
      <div className="dash-bottom-grid">
        {/* Status Breakdown */}
        {summary && (
          <div className="dash-status-card">
            <h4>Booking Status Breakdown</h4>
            <div className="dash-status-bars">
              {[
                { label: 'Confirmed', value: summary.confirmed_bookings, color: '#22c55e' },
                { label: 'Pending', value: summary.pending_bookings, color: '#f59e0b' },
                { label: 'Completed', value: summary.completed_bookings, color: '#4A7C9B' },
                { label: 'Cancelled', value: summary.cancelled_bookings, color: '#ef4444' },
              ].map((s, i) => {
                const pct = summary.total_bookings > 0 ? Math.round((s.value / summary.total_bookings) * 100) : 0;
                return (
                  <div key={i} className="dash-status-bar-row">
                    <div className="dash-status-bar-label">
                      <span>{s.label}</span>
                      <span className="dash-status-bar-count">{s.value}</span>
                    </div>
                    <div className="dash-status-bar-track">
                      <div
                        className="dash-status-bar-fill"
                        style={{ width: `${pct}%`, background: s.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Extra info */}
            <div className="dash-extra-stats">
              <div className="dash-extra-stat">
                <span className="dash-extra-label">Total Users</span>
                <span className="dash-extra-value">{summary.total_users}</span>
              </div>
              <div className="dash-extra-stat">
                <span className="dash-extra-label">Total Queries</span>
                <span className="dash-extra-value">{summary.total_queries}</span>
              </div>
            </div>

            {/* Revenue note */}
            <div className="dash-revenue-note">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
              </svg>
              <span>{summary.revenue_note}</span>
            </div>
          </div>
        )}

        {/* Recent Activity Feed */}
        <div className="dash-activity-card">
          <h4>Recent Activity</h4>
          {activity.length > 0 ? (
            <div className="dash-activity-feed">
              {activity.map((evt, i) => (
                <div key={i} className="dash-activity-item">
                  <div className="dash-activity-icon">
                    {ACTIVITY_ICONS[evt.type] || ACTIVITY_ICONS.booking_created}
                  </div>
                  <div className="dash-activity-content">
                    <span className="dash-activity-desc">{evt.description}</span>
                    <span className="dash-activity-time">{evt.time_ago}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="dash-chart-empty">No activity yet</div>
          )}
        </div>
      </div>
    </div>
  );
}
