// Smart Portable Cabin — Gallery Section
import { useState } from 'react';
import { useScrollRevealChildren } from '../hooks/useScrollReveal';
import Lightbox from './Lightbox';
import './Gallery.css';

// Placeholder cabin images using generated gradient placeholders
// Replace these with real photos later
const GALLERY_IMAGES = [
  { id: 1, src: '', category: 'office', alt: 'Modern office cabin on construction site', label: 'Office Cabin — Standard 20ft' },
  { id: 2, src: '', category: 'security', alt: 'Security guard cabin', label: 'Security Cabin — Compact' },
  { id: 3, src: '', category: 'toilet', alt: 'Portable toilet cabin unit', label: 'Toilet Unit — Dual Block' },
  { id: 4, src: '', category: 'site', alt: 'Large site cabin', label: 'Site Cabin — 40ft Deluxe' },
  { id: 5, src: '', category: 'office', alt: 'Mobile office interior', label: 'Office Cabin — Premium Interior' },
  { id: 6, src: '', category: 'security', alt: 'Guard room with window panels', label: 'Guard Room — Panoramic' },
  { id: 7, src: '', category: 'site', alt: 'Multi-unit portable complex', label: 'Multi-Unit Complex' },
  { id: 8, src: '', category: 'office', alt: 'Executive portable office', label: 'Executive Office — 30ft' },
];

// Generate placeholder gradient for images that don't have src yet
const PLACEHOLDER_COLORS = [
  ['#4A7C9B', '#3A6A87'],
  ['#2D4A6B', '#1A3550'],
  ['#5B8FA8', '#4A7C9B'],
  ['#3D6B85', '#2D5570'],
  ['#4A7C9B', '#6BA3C7'],
  ['#2B5F7E', '#1A4A65'],
  ['#5494B0', '#3D7A95'],
  ['#3A6A87', '#2D5A74'],
];

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'office', label: 'Office Cabins' },
  { key: 'security', label: 'Security Cabins' },
  { key: 'toilet', label: 'Toilet Units' },
  { key: 'site', label: 'Site Cabins' },
];

export default function Gallery() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const sectionRef = useScrollRevealChildren();

  const filtered = activeCategory === 'all'
    ? GALLERY_IMAGES
    : GALLERY_IMAGES.filter(img => img.category === activeCategory);

  const openLightbox = (index) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  return (
    <section id="gallery" className="gallery section">
      <div className="container" ref={sectionRef}>
        <div className="section-header reveal">
          <h2>Our Gallery</h2>
          <p>Explore our range of premium portable cabins designed and delivered across multiple cities.</p>
        </div>

        {/* Category Filter */}
        <div className="gallery-filters reveal">
          {CATEGORIES.map(cat => (
            <button
              key={cat.key}
              className={`gallery-filter-btn ${activeCategory === cat.key ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.key)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Image Grid */}
        <div className="gallery-grid stagger">
          {filtered.map((image, index) => {
            const colors = PLACEHOLDER_COLORS[image.id % PLACEHOLDER_COLORS.length];
            return (
              <div
                key={image.id}
                className={`gallery-item reveal-scale ${index % 5 === 0 ? 'gallery-item-large' : ''}`}
                onClick={() => openLightbox(index)}
              >
                <div
                  className="gallery-image"
                  style={{
                    background: image.src
                      ? `url(${image.src}) center/cover`
                      : `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`,
                  }}
                >
                  {/* Placeholder content when no real image */}
                  {!image.src && (
                    <div className="gallery-placeholder">
                      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                        <rect x="6" y="14" width="36" height="24" rx="2" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
                        <path d="M6 14l18 12 18-12" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
                        <rect x="14" y="10" width="20" height="4" rx="1" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                      </svg>
                      <span>[Photo Placeholder]</span>
                    </div>
                  )}
                </div>
                <div className="gallery-overlay">
                  <span className="gallery-label">{image.label}</span>
                  <span className="gallery-zoom">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8" />
                      <path d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
                    </svg>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Lightbox */}
      {lightboxOpen && (
        <Lightbox
          images={filtered}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxOpen(false)}
          onNavigate={setLightboxIndex}
          placeholderColors={PLACEHOLDER_COLORS}
        />
      )}
    </section>
  );
}
