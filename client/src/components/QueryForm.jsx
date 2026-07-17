// Smart Portable Cabin — Query/Contact Form Section
import { useState } from 'react';
import { useScrollRevealChildren } from '../hooks/useScrollReveal';
import { submitQuery } from '../utils/api';
import './QueryForm.css';

const CABIN_OPTIONS = [
  { value: '', label: 'Select Cabin Type' },
  { value: 'office', label: 'Office Cabin' },
  { value: 'security', label: 'Security Cabin' },
  { value: 'toilet', label: 'Toilet Cabin' },
  { value: 'site', label: 'Site Cabin' },
  { value: 'other', label: 'Other / Custom' },
];

export default function QueryForm() {
  const [form, setForm] = useState({
    name: '', phone: '', email: '', city: '', cabin_type: '', message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverMsg, setServerMsg] = useState('');
  const sectionRef = useScrollRevealChildren();

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.phone.trim()) errs.phone = 'Phone is required';
    else if (!/^\+?\d{10,15}$/.test(form.phone.replace(/[\s-]/g, '')))
      errs.phone = 'Enter a valid phone number';
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!/^[^@]+@[^@]+\.[^@]+$/.test(form.email))
      errs.email = 'Enter a valid email address';
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    setServerMsg('');
    try {
      const data = await submitQuery({
        ...form,
        phone: form.phone.replace(/[\s-]/g, ''),
      });
      setSubmitted(true);
      setServerMsg(data.message);
      setForm({ name: '', phone: '', email: '', city: '', cabin_type: '', message: '' });
    } catch (err) {
      setServerMsg(err.data?.errors?.join(', ') || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="query" className="query-section section">
      <div className="container" ref={sectionRef}>
        <div className="section-header reveal">
          <h2>Get In Touch</h2>
          <p>Have a question or ready to order? Fill out the form below and we'll get back to you within 24 hours.</p>
        </div>

        <div className="query-layout">
          {/* Form */}
          <div className="query-form-wrapper reveal-left">
            {submitted ? (
              <div className="query-success">
                <div className="query-success-icon">
                  <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                    <path d="M22 4L12 14.01l-3-3" />
                  </svg>
                </div>
                <h3>Thank You!</h3>
                <p>{serverMsg}</p>
                <button className="btn btn-primary" onClick={() => setSubmitted(false)}>
                  Send Another Enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="query-form" noValidate>
                <div className="query-form-grid">
                  <div className="form-group">
                    <label htmlFor="query-name">Full Name *</label>
                    <input
                      id="query-name"
                      name="name"
                      type="text"
                      className={`form-control ${errors.name ? 'error' : ''}`}
                      placeholder="Your full name"
                      value={form.name}
                      onChange={handleChange}
                    />
                    {errors.name && <span className="form-error">{errors.name}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="query-phone">Phone Number *</label>
                    <input
                      id="query-phone"
                      name="phone"
                      type="tel"
                      className={`form-control ${errors.phone ? 'error' : ''}`}
                      placeholder="+91 XXXXX XXXXX"
                      value={form.phone}
                      onChange={handleChange}
                    />
                    {errors.phone && <span className="form-error">{errors.phone}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="query-email">Email Address *</label>
                    <input
                      id="query-email"
                      name="email"
                      type="email"
                      className={`form-control ${errors.email ? 'error' : ''}`}
                      placeholder="your@email.com"
                      value={form.email}
                      onChange={handleChange}
                    />
                    {errors.email && <span className="form-error">{errors.email}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="query-city">City / Location</label>
                    <input
                      id="query-city"
                      name="city"
                      type="text"
                      className="form-control"
                      placeholder="Your city"
                      value={form.city}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="query-cabin-type">Cabin Type</label>
                  <select
                    id="query-cabin-type"
                    name="cabin_type"
                    className="form-control"
                    value={form.cabin_type}
                    onChange={handleChange}
                  >
                    {CABIN_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="query-message">Message</label>
                  <textarea
                    id="query-message"
                    name="message"
                    className="form-control"
                    placeholder="Tell us about your requirements..."
                    rows="4"
                    value={form.message}
                    onChange={handleChange}
                  />
                </div>

                {serverMsg && !submitted && (
                  <p className="form-error" style={{ marginBottom: 'var(--space-4)' }}>{serverMsg}</p>
                )}

                <button type="submit" className="btn btn-accent btn-lg query-submit-btn" disabled={submitting}>
                  {submitting ? (
                    <>
                      <span className="spinner" style={{ width: 20, height: 20, borderTopColor: '#fff' }} />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit Enquiry
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                      </svg>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Contact Info Sidebar */}
          <div className="query-sidebar reveal-right">
            <div className="query-contact-card">
              <h3>Contact Information</h3>
              <p>Reach out to us directly — we're always happy to help.</p>

              <div className="contact-items">
                <div className="contact-item">
                  <div className="contact-icon">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
                    </svg>
                  </div>
                  <div>
                    <span className="contact-label">Phone</span>
                    <a href="tel:+91XXXXXXXXXX" className="contact-value">
                      +91 XXXXX XXXXX {/* [TO BE PROVIDED BY CLIENT] */}
                    </a>
                  </div>
                </div>

                <div className="contact-item">
                  <div className="contact-icon">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <path d="M22 6l-10 7L2 6" />
                    </svg>
                  </div>
                  <div>
                    <span className="contact-label">Email</span>
                    <a href="mailto:info@smartportablecabin.com" className="contact-value">
                      info@smartportablecabin.com {/* [TO BE PROVIDED BY CLIENT] */}
                    </a>
                  </div>
                </div>

                <div className="contact-item">
                  <div className="contact-icon contact-icon-whatsapp">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                    </svg>
                  </div>
                  <div>
                    <span className="contact-label">WhatsApp</span>
                    <a
                      href="https://wa.me/91XXXXXXXXXX?text=Hi%2C%20I%27m%20interested%20in%20your%20portable%20cabins."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="contact-value contact-whatsapp-link"
                    >
                      Chat with us on WhatsApp {/* [UPDATE PHONE NUMBER] */}
                    </a>
                  </div>
                </div>

                <div className="contact-item">
                  <div className="contact-icon">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <div>
                    <span className="contact-label">Location</span>
                    <span className="contact-value">
                      [TO BE PROVIDED BY CLIENT]
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
