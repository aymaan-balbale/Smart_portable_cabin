// Smart Portable Cabin — API Helper
//
// In development (npm run dev):  VITE_API_URL = http://localhost:5000
// In production  (npm run build): VITE_API_URL = https://YOUR-SUBDOMAIN.ngrok-free.app
//
// Vite automatically loads .env.development or .env.production based on mode.

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * Make an API request with auth token and ngrok-compatible headers.
 */
async function fetchWithAuth(url, options = {}) {
  const token = localStorage.getItem('spc_token');
  const headers = {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
    ...options.headers,
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const response = await fetch(`${API_BASE}/api${url}`, {
    ...options,
    headers,
  });
  const data = await response.json();
  if (!response.ok) {
    throw { status: response.status, data };
  }
  return data;
}

// ─── Auth ───
export async function signup(userData) {
  return fetchWithAuth('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
}

export async function login(credentials) {
  return fetchWithAuth('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

// ─── Queries (public) ───
export async function submitQuery(queryData) {
  return fetchWithAuth('/queries', {
    method: 'POST',
    body: JSON.stringify(queryData),
  });
}

// ─── Availability (public) ───
export async function getAvailability(cabinType, month) {
  const params = new URLSearchParams({ cabin_type: cabinType, month });
  return fetchWithAuth(`/availability?${params.toString()}`);
}

// ─── User ───
export async function getProfile() {
  return fetchWithAuth('/user/profile');
}

export async function getUserBookings() {
  return fetchWithAuth('/user/bookings');
}

export async function createBooking(bookingData) {
  return fetchWithAuth('/user/bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData),
  });
}

// ─── Admin ───
export async function getAdminBookings(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') params.append(key, val);
  });
  return fetchWithAuth(`/admin/bookings?${params.toString()}`);
}

export async function updateBookingStatus(bookingId, updates) {
  // Accepts { status, payment_status } or just { status }
  const body = typeof updates === 'string' ? { status: updates } : updates;
  return fetchWithAuth(`/admin/bookings/${bookingId}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function getAdminQueries(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') params.append(key, val);
  });
  return fetchWithAuth(`/admin/queries?${params.toString()}`);
}

export async function updateQueryStatus(queryId, status) {
  return fetchWithAuth(`/admin/queries/${queryId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

// ─── Admin Stats ───
export async function getAdminStatsSummary() {
  return fetchWithAuth('/admin/stats/summary');
}

export async function getAdminStatsByMonth() {
  return fetchWithAuth('/admin/stats/bookings-by-month');
}

export async function getAdminStatsByCabinType() {
  return fetchWithAuth('/admin/stats/bookings-by-cabin-type');
}

export async function getAdminRecentActivity() {
  return fetchWithAuth('/admin/stats/recent-activity');
}
