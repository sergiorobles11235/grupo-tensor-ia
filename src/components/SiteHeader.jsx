import { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';

const NAV_LINKS = [
  { href: '#trabajo', id: 'trabajo', label: 'Trabajo' },
  { href: '#que-hacemos', id: 'que-hacemos', label: 'Qué hacemos' },
  { href: '#equipo', id: 'equipo', label: 'Equipo' },
  { href: '#contacto', id: 'contacto', label: 'Contacto' },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [surface, setSurface] = useState('dark');
  const [activeId, setActiveId] = useState('inicio');

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let raf = 0;

    const updateBand = () => {
      raf = 0;
      const bands = document.querySelectorAll('[data-band]');
      const probeY = 76;
      let nextSurface = 'dark';
      let nextActive = 'inicio';

      for (const el of bands) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          nextSurface = el.getAttribute('data-band') || 'dark';
          nextActive = el.getAttribute('data-nav-id') || el.id || 'inicio';
          break;
        }
      }

      setSurface(nextSurface);
      setActiveId(nextActive);
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(updateBand);
    };

    updateBand();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <header className={`site-header is-${surface}-surface`}>
      <div className="frame header-inner">
        <a className="brand-link" href="#inicio" onClick={() => setMenuOpen(false)}>
          <BrandMark />
          <span>
            Grupo Tensor<span className="brand-ia">IA</span>
          </span>
        </a>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="navegacion-principal"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? 'Cerrar' : 'Menú'}
        </button>

        <nav
          id="navegacion-principal"
          className={`site-nav${menuOpen ? ' is-open' : ''}`}
          aria-label="Navegación principal"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={activeId === item.id ? 'is-active' : undefined}
              aria-current={activeId === item.id ? 'location' : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
