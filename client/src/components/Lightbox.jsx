// Smart Portable Cabin — Lightbox Component
import { useEffect, useCallback } from 'react';
import './Lightbox.css';

export default function Lightbox({ images, currentIndex, onClose, onNavigate, placeholderColors }) {
  const image = images[currentIndex];
  const colors = placeholderColors[image.id % placeholderColors.length];

  const goNext = useCallback(() => {
    onNavigate((currentIndex + 1) % images.length);
  }, [currentIndex, images.length, onNavigate]);

  const goPrev = useCallback(() => {
    onNavigate((currentIndex - 1 + images.length) % images.length);
  }, [currentIndex, images.length, onNavigate]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [onClose, goNext, goPrev]);

  return (
    <div className="lightbox" onClick={onClose}>
      <div className="lightbox-content" onClick={e => e.stopPropagation()}>
        {/* Close button */}
        <button className="lightbox-close" onClick={onClose} aria-label="Close lightbox">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        {/* Navigation */}
        <button className="lightbox-nav lightbox-prev" onClick={goPrev} aria-label="Previous image">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <button className="lightbox-nav lightbox-next" onClick={goNext} aria-label="Next image">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>

        {/* Image */}
        <div
          className="lightbox-image"
          style={{
            background: image.src
              ? `url(${image.src}) center/contain no-repeat`
              : `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`,
          }}
        >
          {!image.src && (
            <div className="lightbox-placeholder">
              <svg width="64" height="64" viewBox="0 0 48 48" fill="none">
                <rect x="6" y="14" width="36" height="24" rx="2" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                <rect x="14" y="10" width="20" height="4" rx="1" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
              </svg>
              <span>{image.label}</span>
              <span className="lightbox-placeholder-note">[Replace with real photo]</span>
            </div>
          )}
        </div>

        {/* Caption & Counter */}
        <div className="lightbox-footer">
          <span className="lightbox-caption">{image.label}</span>
          <span className="lightbox-counter">
            {currentIndex + 1} / {images.length}
          </span>
        </div>
      </div>
    </div>
  );
}
