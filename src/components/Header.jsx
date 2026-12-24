import { useEffect, useState } from 'react';
import { SITE_INFO } from '../config';

const NAV_ITEMS = [
  { href: '#demos', label: 'Demos' },
  { href: '#ramas', label: 'Qué hacemos' },
  { href: '#equipo', label: 'Equipo' },
  { href: '#contacto', label: 'Contacto' },
];

export function Header({ theme, onToggleTheme }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="container header-inner">
        <a className="brand-mark" href="#inicio" onClick={() => setMenuOpen(false)}>
          <svg
            width="28"
            height="28"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="brand-icon"
          >
            <rect width="64" height="64" rx="14" fill="currentColor" fillOpacity="0.08" />
            <rect
              className="brand-frame"
              x="4"
              y="4"
              width="56"
              height="56"
              rx="11"
              stroke="#38BDF8"
              strokeOpacity="0.55"
              strokeWidth="2.5"
            />
            <path d="M18 22H46M32 22V44" stroke="currentColor" strokeWidth="6" strokeLinecap="square" />
            <circle className="brand-dot" cx="46" cy="42" r="5" fill="#2EE59D" />
          </svg>
          <span>{SITE_INFO.nombre}</span>
        </a>

        <nav className={`main-nav${menuOpen ? ' is-open' : ''}`} aria-label="Navegación principal">
          {NAV_ITEMS.map((item, i) => (
            <a
              key={item.href}
              href={item.href}
              style={{ '--mi': i }}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}

          <button
            type="button"
            className="theme-toggle"
            style={{ '--mi': NAV_ITEMS.length }}
            onClick={(e) => onToggleTheme(e)}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            <span className="theme-dot" aria-hidden="true" />
            <span>{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>
          </button>
        </nav>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
