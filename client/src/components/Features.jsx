// Smart Portable Cabin — Features Section
import { useScrollRevealChildren } from '../hooks/useScrollReveal';
import './Features.css';

const FEATURES = [
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="4" y="18" width="40" height="26" rx="3" stroke="currentColor" strokeWidth="2.5" />
        <path d="M4 24h40M14 18V8l10-4 10 4v10" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="18" y="30" width="12" height="14" rx="1" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
    title: 'Durable Material',
    description: 'Built with high-grade galvanized steel frames and insulated sandwich panels for maximum structural integrity and longevity.',
  },
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="2.5" />
        <path d="M24 12v12l8 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M36 8l4-4M12 8L8 4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
    title: 'Quick Installation',
    description: 'Factory-assembled modular units delivered and installed at your site within 24–48 hours. Minimal on-site work required.',
  },
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M6 42h36M10 42V20l14-14 14 14v22" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M18 42V30h12v12" stroke="currentColor" strokeWidth="2.5" />
        <path d="M2 22l22-18 22 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: 'Customizable Size',
    description: 'Tailored dimensions from 6x6 ft guard rooms to 40x12 ft mobile offices. Every unit is built to your exact specifications.',
  },
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M24 4C14 4 6 14 6 20c0 8 18 24 18 24s18-16 18-24c0-6-8-16-18-16z" stroke="currentColor" strokeWidth="2.5" />
        <path d="M16 18c0-2 2-6 8-6s8 4 8 6-2 6-8 10c-6-4-8-8-8-10z" stroke="currentColor" strokeWidth="2" />
        <path d="M12 10l-4-2M36 10l4-2M24 4V2M14 30l-6 4M34 30l6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    title: 'Weatherproof',
    description: 'Engineered to withstand extreme heat, heavy rain, and strong winds. Water-sealed joints and anti-corrosion coating included.',
  },
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="24" cy="24" r="16" stroke="currentColor" strokeWidth="2.5" />
        <path d="M24 16v16M18 28l6 4 6-4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 12l-4-6M32 12l4-6M8 24H4M44 24h-4M16 36l-4 6M32 36l4 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    title: 'Affordable Pricing',
    description: 'Cost-effective alternative to permanent construction. Flexible rental and purchase plans to suit every project budget.',
  },
  {
    icon: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M24 44c-8 0-16-6-16-18C8 14 24 4 24 4s16 10 16 22c0 12-8 18-16 18z" stroke="currentColor" strokeWidth="2.5" />
        <path d="M24 44V22" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M24 28c-6-4-8-10-8-10M24 22c6-4 8-10 8-10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
    title: 'Eco-Friendly',
    description: 'Reusable, recyclable materials with minimal construction waste. Reduced carbon footprint compared to traditional building.',
  },
];

export default function Features() {
  const sectionRef = useScrollRevealChildren();

  return (
    <section id="features" className="features section">
      <div className="container" ref={sectionRef}>
        <div className="section-header reveal">
          <h2>Why Choose Us</h2>
          <p>Industry-leading portable cabin solutions built with quality, speed, and reliability at every step.</p>
        </div>

        <div className="features-grid stagger">
          {FEATURES.map((feature, index) => (
            <div key={index} className="feature-card reveal">
              <div className="feature-icon">
                {feature.icon}
              </div>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-description">{feature.description}</p>
              <div className="feature-number">{String(index + 1).padStart(2, '0')}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
