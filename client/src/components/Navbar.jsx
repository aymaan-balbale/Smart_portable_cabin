// Smart Portable Cabin — Navbar Component
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Cabins', href: '#cabins' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#query' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const { isAuthenticated, isAdmin, user, logout } = useAuth();

  // Handle scroll to change navbar background
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Observe sections for active link highlighting
  useEffect(() => {
    const sections = document.querySelectorAll('section[id]');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { threshold: 0.3, rootMargin: '-72px 0px -50% 0px' }
    );
    sections.forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const handleNavClick = (e, href) => {
    e.preventDefault();
    setMobileOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className={`navbar ${scrolled ? 'navbar-scrolled' : ''}`}>
      <div className="navbar-inner container">
        {/* Logo */}
        <a href="#home" className="navbar-logo" onClick={(e) => handleNavClick(e, '#home')}>
          <span className="logo-icon">⬡</span>
          <span className="logo-text">
            Smart<span className="logo-accent">Portable</span>Cabin
          </span>
        </a>

        {/* Desktop Nav */}
        <ul className="navbar-links">
          {NAV_LINKS.map(link => (
            <li key={link.href}>
              <a
                href={link.href}
                className={activeSection === link.href.slice(1) ? 'active' : ''}
                onClick={(e) => handleNavClick(e, link.href)}
              >
                {link.label}
              </a>
            </li>
          ))}
          {isAuthenticated && (
            <li>
              <a
                href="#account"
                className={activeSection === 'account' ? 'active' : ''}
                onClick={(e) => handleNavClick(e, '#account')}
              >
                {isAdmin ? 'Admin' : 'My Account'}
              </a>
            </li>
          )}
        </ul>

        {/* Right side: CTA + Auth */}
        <div className="navbar-actions">
          {isAuthenticated ? (
            <div className="navbar-user">
              <span className="navbar-user-name">{user?.name?.split(' ')[0]}</span>
              <button className="btn btn-sm btn-ghost" onClick={logout}>Logout</button>
            </div>
          ) : (
            <a
              href="#account"
              className="btn btn-sm btn-ghost navbar-login-btn"
              onClick={(e) => handleNavClick(e, '#account')}
            >
              Login
            </a>
          )}
          <a
            href="#query"
            className="btn btn-accent btn-sm navbar-cta"
            onClick={(e) => handleNavClick(e, '#query')}
          >
            Book Now
          </a>
        </div>

        {/* Mobile Hamburger */}
        <button
          className={`hamburger ${mobileOpen ? 'hamburger-open' : ''}`}
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        {/* Mobile Drawer */}
        <div className={`mobile-drawer ${mobileOpen ? 'mobile-drawer-open' : ''}`}>
          <ul className="mobile-links">
            {NAV_LINKS.map(link => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={activeSection === link.href.slice(1) ? 'active' : ''}
                  onClick={(e) => handleNavClick(e, link.href)}
                >
                  {link.label}
                </a>
              </li>
            ))}
            {isAuthenticated ? (
              <>
                <li>
                  <a href="#account" onClick={(e) => handleNavClick(e, '#account')}>
                    {isAdmin ? 'Admin Panel' : 'My Account'}
                  </a>
                </li>
                <li>
                  <button className="mobile-logout" onClick={() => { logout(); setMobileOpen(false); }}>
                    Logout
                  </button>
                </li>
              </>
            ) : (
              <li>
                <a href="#account" onClick={(e) => handleNavClick(e, '#account')}>Login / Sign Up</a>
              </li>
            )}
          </ul>
          <a
            href="#query"
            className="btn btn-accent btn-lg mobile-cta"
            onClick={(e) => handleNavClick(e, '#query')}
          >
            Book Now
          </a>
        </div>

        {/* Mobile Overlay */}
        {mobileOpen && <div className="mobile-overlay" onClick={() => setMobileOpen(false)} />}
      </div>
    </nav>
  );
}
