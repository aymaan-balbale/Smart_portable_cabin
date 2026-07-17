// Smart Portable Cabin — Scroll Reveal Hook
import { useEffect, useRef } from 'react';

/**
 * Custom hook that adds 'revealed' class when element scrolls into view.
 * @param {Object} options - IntersectionObserver options
 * @returns {React.RefObject}
 */
export function useScrollReveal(options = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            // Also reveal child elements with reveal classes
            entry.target.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale').forEach(child => {
              child.classList.add('revealed');
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px', ...options }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return ref;
}

/**
 * Hook to observe multiple children within a container.
 */
export function useScrollRevealChildren(options = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px', ...options }
    );

    const children = container.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale');
    children.forEach(child => observer.observe(child));

    return () => observer.disconnect();
  }, []);

  return ref;
}
