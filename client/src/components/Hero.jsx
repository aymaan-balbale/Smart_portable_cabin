// Smart Portable Cabin — Hero Section
import { useState, useEffect } from 'react';
import './Hero.css';

const HERO_SLIDES = [
  {
    title: 'Premium Portable Cabins',
    subtitle: 'Built for Every Site',
    description: 'Durable, customizable, and delivered fast. The smart choice for construction sites, events, and temporary facilities.',
  },
  {
    title: 'Site Offices & Guard Rooms',
    subtitle: 'Ready in 24 Hours',
    description: 'Professional-grade portable structures engineered for rapid deployment and maximum comfort.',
  },
  {
    title: 'Custom Solutions',
    subtitle: 'Tailored to Your Needs',
    description: 'From compact security cabins to spacious mobile offices — we build exactly what your project demands.',
  },
];

const STATS = [
  { value: '500+', label: 'Units Delivered' },
  { value: '10+', label: 'Years Experience' },
  { value: '200+', label: 'Happy Clients' },
  { value: '15+', label: 'Cities Served' },
];

export default function Hero() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentSlide(prev => (prev + 1) % HERO_SLIDES.length);
        setIsAnimating(false);
      }, 500);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const slide = HERO_SLIDES[currentSlide];

  const scrollTo = (e, id) => {
    e.preventDefault();
    document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="home" className="hero">
      {/* Background with gradient overlay */}
      <div className="hero-bg">
        <div className="hero-gradient" />
        <div className="hero-pattern" />
      </div>

      {/* Floating geometric shapes */}
      <div className="hero-shapes">
        <div className="shape shape-1" />
        <div className="shape shape-2" />
        <div className="shape shape-3" />
      </div>

      <div className="hero-content container">
        <div className="hero-text">
          <div className={`hero-slide ${isAnimating ? 'hero-slide-exit' : 'hero-slide-enter'}`}>
            <span className="hero-badge">🏗️ Trusted by Industry Leaders</span>
            <h1>
              {slide.title}
              <span className="hero-title-accent"> — {slide.subtitle}</span>
            </h1>
            <p className="hero-description">{slide.description}</p>
          </div>

          <div className="hero-ctas">
            <a href="#query" className="btn btn-accent btn-lg" onClick={(e) => scrollTo(e, '#query')}>
              Get a Free Quote
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </a>
            <a href="#gallery" className="btn btn-outline btn-lg" onClick={(e) => scrollTo(e, '#gallery')}>
              View Our Cabins
            </a>
          </div>

          {/* Slide indicators */}
          <div className="hero-indicators">
            {HERO_SLIDES.map((_, i) => (
              <button
                key={i}
                className={`hero-dot ${i === currentSlide ? 'hero-dot-active' : ''}`}
                onClick={() => { setIsAnimating(true); setTimeout(() => { setCurrentSlide(i); setIsAnimating(false); }, 300); }}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Stats bar */}
        <div className="hero-stats">
          {STATS.map((stat, i) => (
            <div key={i} className="hero-stat">
              <span className="hero-stat-value">{stat.value}</span>
              <span className="hero-stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="hero-scroll-indicator">
        <div className="scroll-mouse">
          <div className="scroll-wheel" />
        </div>
        <span>Scroll to explore</span>
      </div>
    </section>
  );
}
