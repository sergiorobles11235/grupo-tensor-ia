import { useEffect, useState } from 'react';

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
            width="30"
            height="30"
            viewBox="0 0 120 120"
            fill="none"
            aria-hidden="true"
            className="brand-icon"
          >
            <polygon points="14,28 28,14 60,14 46,28" fill="var(--accent)" />
            <polygon points="14,35 36,35 36,49 14,49" fill="var(--signal)" />
            <polygon points="42,42 70,14 106,14 106,28 76,28 56,48 56,92 42,106" fill="var(--accent)" />
            <polygon points="63,51 79,35 106,35 92,49 85,49 77,57 77,92 63,106" fill="var(--signal)" />
          </svg>
          <span className="brand-name">Grupo Tensor<span className="brand-ia">IA</span></span>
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
