// Smart Portable Cabin — About Section
import { useState, useEffect, useRef } from 'react';
import { useScrollRevealChildren } from '../hooks/useScrollReveal';
import './About.css';

const STATS = [
  { value: 500, suffix: '+', label: 'Units Installed', note: '[TO BE PROVIDED BY CLIENT]' },
  { value: 10, suffix: '+', label: 'Years Experience', note: '[TO BE PROVIDED BY CLIENT]' },
  { value: 200, suffix: '+', label: 'Happy Clients', note: '[TO BE PROVIDED BY CLIENT]' },
  { value: 15, suffix: '+', label: 'Cities Served', note: '[TO BE PROVIDED BY CLIENT]' },
];

function AnimatedCounter({ target, suffix, duration = 2000 }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const startTime = performance.now();
          const animate = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease-out curve
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * target));
            if (progress < 1) requestAnimationFrame(animate);
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [target, duration]);

  return <span ref={ref}>{count}{suffix}</span>;
}

export default function About() {
  const sectionRef = useScrollRevealChildren();

  return (
    <section id="about" className="about section">
      <div className="container" ref={sectionRef}>
        <div className="about-layout">
          {/* Left — Visual */}
          <div className="about-visual reveal-left">
            <div className="about-image-main" />
            <div className="about-image-accent" />
            <div className="about-experience-badge">
              <span className="about-exp-number">10+</span>
              <span className="about-exp-text">Years of<br />Excellence</span>
            </div>
          </div>

          {/* Right — Content */}
          <div className="about-content reveal-right">
            <span className="about-label">About Us</span>
            <h2>Building Trust,<br />One Cabin at a Time</h2>
            <p className="about-description">
              {/* [TO BE PROVIDED BY CLIENT] — Replace this entire paragraph with real business copy */}
              Smart Portable Cabin is a leading manufacturer and supplier of premium portable cabin 
              solutions. Founded by <strong>Sameeruddun Khan</strong>, our company has been serving 
              the construction, industrial, and commercial sectors with reliable, high-quality modular 
              structures for over a decade.
            </p>
            <p className="about-description">
              {/* [TO BE PROVIDED BY CLIENT] */}
              From compact security guard rooms to spacious mobile offices, we design and deliver 
              cabins tailored to your exact specifications. Our commitment to quality materials, 
              rapid deployment, and competitive pricing has earned us the trust of hundreds of 
              satisfied clients across the country.
            </p>

            <div className="about-highlights">
              <div className="about-highlight">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>ISO Certified Quality</span>
              </div>
              <div className="about-highlight">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <path d="M22 4L12 14.01l-3-3" />
                </svg>
                <span>On-Time Delivery Guarantee</span>
              </div>
              <div className="about-highlight">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                <span>5-Star Customer Reviews</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Counter Bar */}
        <div className="about-stats reveal">
          {STATS.map((stat, i) => (
            <div key={i} className="about-stat">
              <span className="about-stat-value">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </span>
              <span className="about-stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
