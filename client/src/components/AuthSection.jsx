// Smart Portable Cabin — Auth Section (Login / Sign Up)
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import UserPanel from './UserPanel';
import AdminPanel from './AdminPanel';
import './AuthSection.css';

export default function AuthSection() {
  const { isAuthenticated, isAdmin } = useAuth();

  // If logged in, show the appropriate panel
  if (isAuthenticated) {
    return (
      <section id="account" className="auth-section section">
        <div className="container">
          {isAdmin ? <AdminPanel /> : <UserPanel />}
        </div>
      </section>
    );
  }

  return (
    <section id="account" className="auth-section section">
      <div className="container">
        <AuthForms />
      </div>
    </section>
  );
}

function AuthForms() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, signup } = useAuth();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    setServerError('');
  };

  const validate = () => {
    const errs = {};
    if (mode === 'signup') {
      if (!form.name.trim()) errs.name = 'Name is required';
      if (!form.phone.trim()) errs.phone = 'Phone is required';
      if (form.password !== form.confirmPassword)
        errs.confirmPassword = 'Passwords do not match';
    }
    if (!form.email.trim()) errs.email = 'Email is required';
    if (form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setLoading(true);
    setServerError('');
    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
      } else {
        await signup({
          name: form.name,
          email: form.email,
          phone: form.phone.replace(/[\s-]/g, ''),
          password: form.password,
        });
      }
    } catch (err) {
      setServerError(err.data?.errors?.join(', ') || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        {/* Left panel — branding */}
        <div className="auth-brand">
          <div className="auth-brand-content">
            <span className="auth-brand-icon">⬡</span>
            <h2>Smart<span className="text-accent">Portable</span>Cabin</h2>
            <p>Sign in to manage your bookings, track appointment status, and get instant updates.</p>
            <div className="auth-brand-features">
              <div className="auth-brand-feature">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><path d="M22 4L12 14.01l-3-3" />
                </svg>
                <span>Track booking status in real-time</span>
              </div>
              <div className="auth-brand-feature">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><path d="M22 4L12 14.01l-3-3" />
                </svg>
                <span>Get a unique reference ID for each booking</span>
              </div>
              <div className="auth-brand-feature">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><path d="M22 4L12 14.01l-3-3" />
                </svg>
                <span>Email notifications on updates</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right panel — form */}
        <div className="auth-form-panel">
          {/* Mode toggle */}
          <div className="auth-toggle">
            <button
              className={`auth-toggle-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => { setMode('login'); setErrors({}); setServerError(''); }}
            >
              Login
            </button>
            <button
              className={`auth-toggle-btn ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => { setMode('signup'); setErrors({}); setServerError(''); }}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <h3>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</h3>
            <p className="auth-subtitle">
              {mode === 'login'
                ? 'Enter your credentials to access your account'
                : 'Fill in your details to get started'}
            </p>

            {mode === 'signup' && (
              <div className="form-group">
                <label htmlFor="auth-name">Full Name</label>
                <input id="auth-name" name="name" type="text" className={`form-control ${errors.name ? 'error' : ''}`}
                  placeholder="Your full name" value={form.name} onChange={handleChange} />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="auth-email">Email Address</label>
              <input id="auth-email" name="email" type="email" className={`form-control ${errors.email ? 'error' : ''}`}
                placeholder="your@email.com" value={form.email} onChange={handleChange} />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            {mode === 'signup' && (
              <div className="form-group">
                <label htmlFor="auth-phone">Phone Number</label>
                <input id="auth-phone" name="phone" type="tel" className={`form-control ${errors.phone ? 'error' : ''}`}
                  placeholder="+91 XXXXX XXXXX" value={form.phone} onChange={handleChange} />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="auth-password">Password</label>
              <input id="auth-password" name="password" type="password" className={`form-control ${errors.password ? 'error' : ''}`}
                placeholder="Min. 6 characters" value={form.password} onChange={handleChange} />
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            {mode === 'signup' && (
              <div className="form-group">
                <label htmlFor="auth-confirm">Confirm Password</label>
                <input id="auth-confirm" name="confirmPassword" type="password" className={`form-control ${errors.confirmPassword ? 'error' : ''}`}
                  placeholder="Re-enter password" value={form.confirmPassword} onChange={handleChange} />
                {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
              </div>
            )}

            {serverError && (
              <div className="auth-server-error">{serverError}</div>
            )}

            <button type="submit" className="btn btn-accent btn-lg auth-submit-btn" disabled={loading}>
              {loading ? (
                <><span className="spinner" style={{ width: 20, height: 20, borderTopColor: '#fff' }} /> Processing...</>
              ) : (
                mode === 'login' ? 'Sign In' : 'Create Account'
              )}
            </button>

            <p className="auth-switch">
              {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
              <button type="button" className="auth-switch-btn" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setErrors({}); setServerError(''); }}>
                {mode === 'login' ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
