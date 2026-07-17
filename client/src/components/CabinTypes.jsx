// Smart Portable Cabin — Cabin Types Section
import { useScrollRevealChildren } from '../hooks/useScrollReveal';
import './CabinTypes.css';

const CABIN_TYPES = [
  {
    id: 'office',
    title: 'Office Cabin',
    description: 'Spacious, climate-controlled portable offices ideal for project management, meetings, and administrative work on construction sites.',
    features: ['Air Conditioning', 'Electrical Wiring', 'Workstation Setup'],
    gradient: ['#4A7C9B', '#2D5570'],
    icon: '🏢',
  },
  {
    id: 'security',
    title: 'Security Cabin',
    description: 'Compact guard rooms with panoramic visibility panels, designed for 24/7 security operations at gates and entry points.',
    features: ['360° Visibility', 'Night Lighting', 'Compact Footprint'],
    gradient: ['#3D6B85', '#1A4A65'],
    icon: '🛡️',
  },
  {
    id: 'toilet',
    title: 'Toilet Cabin',
    description: 'Hygienic, self-contained portable sanitation units with water supply provisions. Single, dual, and multi-block configurations.',
    features: ['Water Tank Ready', 'Easy Plumbing', 'Anti-Slip Flooring'],
    gradient: ['#5494B0', '#3D7A95'],
    icon: '🚿',
  },
  {
    id: 'site',
    title: 'Site Cabin',
    description: 'Versatile multi-purpose cabins for storage, worker accommodation, or tool rooms. Available in standard and custom sizes.',
    features: ['Heavy-Duty Build', 'Lockable Storage', 'Modular Design'],
    gradient: ['#2B5F7E', '#1A3550'],
    icon: '🏗️',
  },
];

export default function CabinTypes() {
  const sectionRef = useScrollRevealChildren();

  const scrollToQuery = (cabinType) => {
    const querySection = document.querySelector('#query');
    if (querySection) {
      querySection.scrollIntoView({ behavior: 'smooth' });
      // Pre-fill cabin type dropdown after a brief delay for scroll
      setTimeout(() => {
        const select = document.querySelector('#query-cabin-type');
        if (select) {
          select.value = cabinType;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }, 800);
    }
  };

  return (
    <section id="cabins" className="cabin-types section">
      <div className="container" ref={sectionRef}>
        <div className="section-header reveal">
          <h2>Our Cabin Models</h2>
          <p>Choose from our range of purpose-built portable cabin solutions, each engineered for specific site requirements.</p>
        </div>

        <div className="cabins-grid stagger">
          {CABIN_TYPES.map((cabin) => (
            <div key={cabin.id} className="cabin-card reveal">
              <div
                className="cabin-card-image"
                style={{ background: `linear-gradient(135deg, ${cabin.gradient[0]}, ${cabin.gradient[1]})` }}
              >
                <span className="cabin-card-icon">{cabin.icon}</span>
                <div className="cabin-card-badge">{cabin.title}</div>
              </div>
              <div className="cabin-card-body">
                <h3>{cabin.title}</h3>
                <p>{cabin.description}</p>
                <ul className="cabin-features-list">
                  {cabin.features.map((f, i) => (
                    <li key={i}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  className="btn btn-primary btn-sm cabin-enquire-btn"
                  onClick={() => scrollToQuery(cabin.id)}
                >
                  Enquire Now
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
